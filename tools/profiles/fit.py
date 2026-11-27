#!/usr/bin/env python3
"""Fit five offline checker-play profiles from anonymized, replayed MAT decisions."""
import argparse
import ctypes as c
from collections import defaultdict
from hashlib import blake2b
from itertools import permutations
import json
from pathlib import Path
import random

import numpy as np


FEATURES = ("hits", "blot_reduction", "home_points", "back_checker_escape", "anchors")
PERSONAS = (
    ("flint-v1", "Flint", "Looks for chances to hit an exposed checker."),
    ("mica-v1", "Mica", "Favors moves that leave fewer blots in contact."),
    ("mortar-v1", "Mortar", "Favors making points in the home board."),
    ("swift-v1", "Swift", "Looks for chances to bring back checkers forward."),
    ("keel-v1", "Keel", "Prioritizes anchors in your home board."),
)
PILOT_STRENGTH = 0.55


def style_features(before, after):
    player = max((i for i in range(1, 25) if before[i] > 0), default=0)
    opponent = next((i for i in range(1, 25) if before[i] < 0), 25)
    contact = bool(before[0] or before[25] or player > opponent)
    return (
        after[0] - before[0],
        sum((before[i] == 1) - (after[i] == 1) for i in range(1, 25)) if contact else 0,
        sum((after[i] >= 2) - (before[i] >= 2) for i in range(1, 7)),
        sum(max(before[i], 0) - max(after[i], 0) for i in range(19, 25)),
        sum((after[i] >= 2) - (before[i] >= 2) for i in range(19, 25)),
    )


class Request(c.Structure):
    _fields_ = [("board", c.c_int * 26)] + [(name, c.c_int) for name in (
        "die1", "die2", "ply", "cube_value", "cube_owner", "away1", "away2",
        "is_crawford", "jacoby", "beaver", "budget_ms",
    )]


class Sage:
    def __init__(self, library, assets):
        self.lib = c.CDLL(str(library.resolve()))
        self.lib.bgsage_mobile_create.argtypes = [
            c.c_char_p, c.POINTER(c.c_char_p), c.POINTER(c.c_int), c.c_int, c.c_char_p,
        ]
        self.lib.bgsage_mobile_create.restype = c.c_void_p
        self.lib.bgsage_mobile_analyze.argtypes = [c.c_void_p, c.c_int, c.POINTER(Request)]
        self.lib.bgsage_mobile_analyze.restype = c.c_void_p
        self.lib.bgsage_mobile_free.argtypes = [c.c_void_p]
        self.lib.bgsage_mobile_destroy.argtypes = [c.c_void_p]
        self.lib.bgsage_mobile_last_error.restype = c.c_char_p
        manifest = json.loads((assets / "manifest.json").read_text())
        models = manifest["models"]
        paths = (c.c_char_p * len(models))(
            *(str(assets / model["file"]).encode() for model in models)
        )
        sizes = (c.c_int * len(models))(*(model["hiddenSize"] for model in models))
        self.engine = self.lib.bgsage_mobile_create(
            manifest["strategy"].encode(), paths, sizes, len(models),
            str(assets / manifest["bearoff"]).encode(),
        )
        if not self.engine:
            raise RuntimeError(self.lib.bgsage_mobile_last_error())

    def moves(self, row):
        req = Request(
            (c.c_int * 26)(*row["board"]), *row["dice"], 1,
            row["cube"], row["owner"], *row["away"], int(row["crawford"]), 0, 0, 1000,
        )
        result = self.lib.bgsage_mobile_analyze(self.engine, 0, c.byref(req))
        if not result:
            return ()
        try:
            return json.loads(c.string_at(result))["moves"]
        finally:
            self.lib.bgsage_mobile_free(result)

    def close(self):
        self.lib.bgsage_mobile_destroy(self.engine)


def sample_rows(path, sample_fraction, turns_per_side):
    rng = random.Random(3826)
    reservoirs = defaultdict(list)
    seen = defaultdict(int)
    with path.open() as stream:
        for line in stream:
            row = json.loads(line)
            match = row["group"]
            shard = int.from_bytes(blake2b(match.encode(), digest_size=4).digest())
            if shard >= sample_fraction * 2**32:
                continue
            side = (match, row["side"])
            seen[side] += 1
            sample = reservoirs[side]
            index = rng.randrange(seen[side])
            if len(sample) < turns_per_side:
                sample.append(row)
            elif index < turns_per_side:
                sample[index] = row
    return [row for side in sorted(reservoirs) for row in reservoirs[side]]


class Dataset:
    def __init__(self, rows):
        self.rows = rows
        self.sizes = np.array([len(x) for x, *_ in rows])
        self.starts = np.r_[0, np.cumsum(self.sizes)[:-1]]
        self.chosen = self.starts + np.array([choice for _, choice, *_ in rows])
        self.x = np.concatenate([x for x, *_ in rows])
        self.groups = [group for _, _, group, _ in rows]
        self.sides = np.array(list(dict.fromkeys((group, side) for _, _, group, side in rows)))
        side_ids = {tuple(pair): index for index, pair in enumerate(self.sides)}
        self.side_index = np.array([side_ids[(group, str(side))] for _, _, group, side in rows])
        self.members = np.bincount(self.side_index)

    def probabilities(self, weights, band=None):
        logits = np.einsum("ij,j->i", self.x, weights)
        if band is not None:
            logits[self.x[:, 0] < -band - 1e-9] = -np.inf
        logits -= np.repeat(np.maximum.reduceat(logits, self.starts), self.sizes)
        exp = np.exp(logits)
        return exp / np.repeat(np.add.reduceat(exp, self.starts), self.sizes)

    def mean(self, probabilities):
        return np.add.reduceat(self.x * probabilities[:, None], self.starts)


def fit(data, initial, iterations, regularization, keep_equity=False, center=None):
    weights = np.array(initial, dtype=float)
    prior = np.zeros(6) if center is None else center
    mean = np.zeros(6)
    variance = np.zeros(6)
    observed = data.x[data.chosen].mean(axis=0)
    for step in range(1, iterations + 1):
        probabilities = data.probabilities(weights)
        expected = np.einsum("ij,i->j", data.x, probabilities) / len(data.rows)
        gradient = observed - expected - regularization * (weights - prior)
        if keep_equity:
            gradient[0] = 0
        mean = 0.9 * mean + 0.1 * gradient
        variance = 0.999 * variance + 0.001 * gradient**2
        weights += 0.07 * (mean / (1 - 0.9**step)) / (np.sqrt(variance / (1 - 0.999**step)) + 1e-8)
    return weights


def cluster_groups(train, pooled):
    expected = train.mean(train.probabilities(pooled))
    residual = train.x[train.chosen, 1:] - expected[:, 1:]
    signatures = np.zeros((len(train.sides), len(FEATURES)))
    np.add.at(signatures, train.side_index, residual)
    signatures /= (train.members[:, None] + 4)
    signatures /= np.maximum(signatures.std(axis=0), 1e-4)
    # Deterministic farthest-point initialization and ordinary k-means.
    centers = [signatures[np.argmin((signatures**2).sum(axis=1))]]
    for _ in range(len(PERSONAS) - 1):
        distance = ((signatures[:, None, :] - np.array(centers))**2).sum(axis=2)
        centers.append(signatures[np.argmax(distance.min(axis=1))])
    centers = np.array(centers)
    for _ in range(45):
        labels = ((signatures[:, None, :] - centers)**2).sum(axis=2).argmin(axis=1)
        updated = np.array([
            signatures[labels == i].mean(axis=0) if np.any(labels == i) else center
            for i, center in enumerate(centers)
        ])
        if np.allclose(centers, updated):
            break
        centers = updated
    return labels


def report_difference(data, base, mixture):
    baseline_loss = -np.log(np.maximum(base, 1e-15))
    profile_loss = -np.log(np.maximum(mixture, 1e-15))
    per_match = defaultdict(lambda: [0.0, 0])
    for group, improvement in zip(data.groups, baseline_loss - profile_loss):
        per_match[group][0] += improvement
        per_match[group][1] += 1
    totals = np.array(list(per_match.values()))
    rng = np.random.default_rng(527)
    draws = rng.integers(0, len(totals), size=(1000, len(totals)))
    sums = totals[draws].sum(axis=1)
    return {
        "matches": len(totals), "decisions": len(data.rows),
        "equity_only_log_loss": float(baseline_loss.mean()),
        "profile_mixture_log_loss": float(profile_loss.mean()),
        "improvement": float((baseline_loss - profile_loss).mean()),
        "match_bootstrap_95": np.quantile(sums[:, 0] / sums[:, 1], [0.025, 0.975]).tolist(),
    }


def runtime_means(data, weights):
    band = 0.17 - 0.135 * PILOT_STRENGTH
    decisions = []
    for weight in weights:
        playback = weight.copy()
        playback[0] *= 0.6 + 0.8 * PILOT_STRENGTH
        probabilities = data.probabilities(playback, band)
        decisions.append(data.mean(probabilities).mean(axis=0))
    return np.array(decisions)


def run(args):
    rows = sample_rows(args.input, args.fraction, args.turns_per_side)
    if args.date_cutoff:
        rows = [
            {**row, "split": "holdout" if row["date"] >= args.date_cutoff else "train"}
            for row in rows if row.get("date")
        ]
    sage = Sage(args.library, args.assets)
    records = {"train": [], "holdout": []}
    skipped = 0
    try:
        for row in rows:
            moves = sage.moves(row)
            index = next((i for i, move in enumerate(moves) if move["board"] == row["chosen"]), None)
            if index is None or len(moves) < 2:
                skipped += 1
                continue
            top = moves[0]["equity"]
            x = np.array([
                (move["equity"] - top, *style_features(row["board"], move["board"]))
                for move in moves
            ], dtype=float)
            records[row["split"]].append((x, index, row["group"], row["side"]))
    finally:
        sage.close()
    print(f"Evaluated {len(rows)} sampled turns. Training in progress.", flush=True)
    if not all(records.values()):
        raise RuntimeError("Train and holdout must both have valid engine-matched positions.")
    train, holdout = (Dataset(records[key]) for key in ("train", "holdout"))
    if set(train.groups).intersection(holdout.groups):
        raise RuntimeError("Match groups must be disjoint.")
    baseline = np.array([9., 0, 0, 0, 0, 0])
    for _ in range(15):
        p = train.probabilities(baseline)
        observed = train.x[train.chosen, 0]
        mean = train.mean(p)[:, 0]
        second = np.add.reduceat(p * train.x[:, 0]**2, train.starts)
        grad = (observed - mean).mean() - 0.0001 * baseline[0]
        curvature = np.maximum(0, second - mean**2).mean() + 0.0001
        baseline[0] = np.clip(baseline[0] + grad / curvature, 0.5, 40)
    pooled = fit(train, baseline, 90, 0.01, keep_equity=True)
    labels = cluster_groups(train, pooled)
    if len(set(labels)) != 5:
        raise RuntimeError("Could not fit five populated pilot profiles.")
    assignment = labels[train.side_index]
    weights = np.array([
        fit(Dataset([row for i, row in enumerate(train.rows) if assignment[i] == profile]),
            pooled, 70, 0.08, keep_equity=True, center=pooled)
        for profile in range(len(PERSONAS))
    ])
    priors = np.bincount(labels) / len(labels)
    predicted = sum(
        priors[i] * holdout.probabilities(weight)[holdout.chosen]
        for i, weight in enumerate(weights)
    )
    result = report_difference(holdout, holdout.probabilities(baseline)[holdout.chosen], predicted)
    decisions = runtime_means(holdout, weights)
    training_behavior = runtime_means(train, weights)[:, 1:]
    standardized = (training_behavior - training_behavior.mean(axis=0)) / np.maximum(training_behavior.std(axis=0), 1e-8)
    order = max(permutations(range(5)), key=lambda order: sum(standardized[profile, axis] for axis, profile in enumerate(order)))
    profiles, behavior = [], {}
    for axis, (persona, index) in enumerate(zip(PERSONAS, order)):
        key, name, description = persona
        # Descriptions reflect the measured relative preference in the deployed policy.
        if standardized[index, axis] <= 0 or decisions[index, axis + 1] <= decisions[:, axis + 1].mean():
            description = "Balances several checker-play priorities."
        profiles.append({"id": key, "name": name, "description": description,
                         "weights": weights[index, 1:].round(6).tolist()})
        behavior[name] = {"expected_equity_loss": float(-decisions[index, 0]),
                          **dict(zip(FEATURES, decisions[index, 1:].round(6).tolist()))}
    args.output.write_text(json.dumps({
        "equityWeight": round(float(baseline[0]), 6),
        "profiles": profiles,
    }, indent=2) + "\n")
    args.report.write_text(json.dumps({
        "sampled": len(rows), "skipped_by_engine": skipped,
        "train_decisions": len(train.rows), "train_matches": len(set(train.groups)),
        "heldout": result, "pilot_strength": PILOT_STRENGTH, "runtime_behavior": behavior,
        "choice_sets": "All engine-ranked legal endpoints",
        "date_holdout_from": args.date_cutoff,
    }, indent=2) + "\n")
    print(json.dumps(result), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("input", "library", "assets", "output", "report"):
        parser.add_argument(f"--{name}", required=True, type=Path)
    parser.add_argument("--fraction", type=float, default=0.25)
    parser.add_argument("--turns-per-side", type=int, default=12)
    parser.add_argument("--date-cutoff", help="Optional YYYY.MM.DD start date for a separate time-blocked validation fit.")
    args = parser.parse_args()
    if not 0 < args.fraction <= 1 or args.turns_per_side < 1:
        parser.error("fraction must be in (0,1] and turns-per-side must be positive")
    run(args)
