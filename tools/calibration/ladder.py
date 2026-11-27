#!/usr/bin/env python3
"""Export the fictional roster and calibrate it with seeded desktop matches."""
import argparse
from concurrent.futures import ProcessPoolExecutor
from itertools import combinations
import json
import math
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "profiles"))
from fit import FEATURES, sample_rows  # noqa: E402
from simulation import MatchEngine, NO_STYLE, Player, move_probabilities, paired_result  # noqa: E402


# Independent strength presets. The five established pilot policies retain 55%.
STRENGTHS = (0.0, 0.28, 0.55, 0.78, 1.0)
PANEL = (Player(NO_STYLE, .25), Player(NO_STYLE, .65), Player(NO_STYLE, 1., True))
NAMES = (
    "Alder Vale|Amber Wick|Anvil Finch|Ash Brindle|Aster Moss|Atlas Wren|Bay Oriel|Birch Sol|"
    "Bramble Firth|Briar Knot|Bronze Quill|Canvas Pike|Cedar Glint|Chalk Rue|Cinder Fell|"
    "Clove Tarn|Cobalt Linn|Comet Ford|Copper Thorne|Coral Aven|Cove Reed|Crag Flintwood|"
    "Dart Foxglove|Dew Kestrel|Drift Loam|Dune Sorrel|Echo Strand|Elm Junco|Ember Rook|"
    "Fern Plover|Ferro Beck|Field Roan|Firth Nacre|Flare Dell|Flax Fen|Floe Crest|"
    "Forge Pipit|Frost Gorse|Garnet Kite|Gilt Run|Glass Orris|Glen Teal|Glow Rind|"
    "Grain Arbor|Granite Skiff|Grove Lark|Hearth Bunting|Helix Wold|Hemlock Spring|"
    "Hollow Peak|Ibis Grain|Indigo Loom|Iris Flintwood|Islet Tern|Ivory Dusk|Jade Way|"
    "Kite Ripple|Knoll Brass|Lace Fernwood|Lake Hush|Ledge Starling|Linen Bell|"
    "Lumen Crick|Lunar Clay|Maple Dent|Marsh Morrow|Mirth Low|Mist Robin|Moth Pumice|"
    "Myrtle Wharf|Nettle Span|Nimbus Lake|North Vellum|Oak Pebble|Ocher Jet|Onyx Gale|"
    "Opal Scout|Orchard Plume|Parch Moss|Pewter Drift|Pine Kepler|Plume Flintwood|"
    "Quartz Furze|Quill Shale|Reef Linden|Ridge Cormorant|Rime Nook|River Yarrow|"
    "Rose Cinder|Sable Kite|Sedge Shore|Shell Ash|Slate Bloom|Spruce Dapple|Willow Rail"
).split("|")
ROLES = (
    "Cartographer", "Glassblower", "Wayfinder", "Watchmaker", "Naturalist",
    "Kite maker", "Bookbinder", "Tile setter", "Story collector", "Gardener",
    "Hill walker", "Woodcarver", "Harbor pilot", "Potter", "Clock repairer",
    "Sailmaker", "Mosaic artist", "Map conservator", "Bridge builder",
)
HABITS = (
    "spots a gap before anyone else",
    "keeps a meticulous notebook",
    "works one corner at a time",
    "leaves by the first open route",
    "always remembers the way back",
)
SCOUT = (
    ("takes more hitting chances", "passes on more hitting chances"),
    ("leaves fewer blots in contact", "accepts more blots in contact"),
    ("makes more points at home", "gives up more points at home to play elsewhere"),
    ("brings back checkers forward sooner", "keeps more checkers back"),
    ("preserves more deep anchors", "releases deep anchors sooner"),
)


def build_profiles(pilots):
    pairs = list(combinations(range(len(pilots)), 2))
    profiles = []
    for index, original in enumerate(pilots):
        profiles.append({
            **original, "avatar": original["name"][0], "strength": 0.55,
            "personality": f"{ROLES[index]} who {HABITS[index]}.",
        })
    for index, name in enumerate(NAMES):
        a, b = pairs[index % len(pairs)]
        fraction = (index // len(pairs) + 1) / 11
        c = (b + index // len(pairs) + 1) % len(pilots)
        blended = [
            round(.92 * ((1 - fraction) * x + fraction * y) + .08 * z, 6)
            for x, y, z in zip(pilots[a]["weights"], pilots[b]["weights"], pilots[c]["weights"])
        ]
        profiles.append({
            "id": f"{name.lower().replace(' ', '-')}-v1", "name": name,
            "weights": blended, "strength": STRENGTHS[index % len(STRENGTHS)],
            "avatar": "".join(part[0] for part in name.split()),
            "personality": f"{ROLES[index % len(ROLES)]} who {HABITS[(index // len(ROLES) + 1) % len(HABITS)]}.",
        })
    # A stable identity-specific line avoids collisions with the original five.
    for index in range(len(pilots)):
        profiles[index]["personality"] = (
            "Keeps a tally of improbable hits.", "Records hazards in a small field journal.",
            "Notices how small structures fit together.", "Packs light for the long way home.",
            "Checks the wind before leaving harbor.",
        )[index]
    # Distinguish monograms when two fictional names share initials.
    used_avatars = set()
    for profile in profiles:
        initials = profile["avatar"]
        if initials in used_avatars:
            suffixes = profile["name"].replace(" ", "").upper() + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
            profile["avatar"] = next(initials + letter for letter in suffixes if initials + letter not in used_avatars)
        used_avatars.add(profile["avatar"])
    if len(profiles) != 100 or len({p["id"] for p in profiles}) != 100:
        raise RuntimeError("Expected exactly 100 distinct opponents.")
    return profiles


def scout_profiles(engine, equity, profiles, input_path, positions):
    sampled = sample_rows(input_path, .3, 5)
    held_out = [row for row in sampled if row["split"] == "holdout"]
    rng = np.random.default_rng(131744)
    order = rng.permutation(len(held_out))
    rows = [held_out[int(index)] for index in order[:positions]]
    if not rows:
        raise RuntimeError("Scouting requires held-out decisions.")
    references, deltas = {}, np.zeros((len(profiles), len(FEATURES)))
    scale = np.zeros(len(FEATURES))
    for row in rows:
        candidates = engine.candidates(
            tuple(row["board"]), tuple(row["dice"]), row["cube"], row["owner"],
            tuple(row["away"]), row["crawford"],
        )
        board = row["board"]
        for strength in STRENGTHS:
            eligible, probabilities = move_probabilities(board, equity, candidates, Player(NO_STYLE, strength))
            references[strength] = sum(
                (np.asarray(move[2]) * p for move, p in zip(eligible, probabilities)),
                start=np.zeros(len(FEATURES)),
            )
        for i, profile in enumerate(profiles):
            strength = profile["strength"]
            eligible, probabilities = move_probabilities(
                board, equity, candidates, Player(tuple(profile["weights"]), strength),
            )
            expected = sum(
                (np.asarray(move[2]) * p for move, p in zip(eligible, probabilities)),
                start=np.zeros(len(FEATURES)),
            )
            deltas[i] += expected - references[strength]
        scale += np.max(np.abs(np.array([move[2] for move in candidates])), axis=0)
    deltas /= len(rows)
    scale /= len(rows)
    evidence = {}
    for profile, measured in zip(profiles, deltas):
        ranked = sorted(range(len(FEATURES)), key=lambda i: -abs(measured[i]) / max(scale[i], .05))
        first, second = ranked[:2]
        traits = [SCOUT[first][int(measured[first] < 0)]]
        if abs(measured[second]) >= .003:
            traits.append(SCOUT[second][int(measured[second] < 0)])
        if "description" not in profile:
            profile["description"] = f"{profile['name']} " + " and ".join(traits) + "."
        evidence[profile["id"]] = dict(zip(FEATURES, measured.round(6).tolist()))
    return len(rows), evidence


_ENGINE = None


def initialize_worker(library, assets):
    global _ENGINE
    _ENGINE = MatchEngine(library, assets)


def evaluate_job(job):
    key, weights, strength, pairs, seed_base, equity = job
    player = Player(weights, strength)
    results = [
        paired_result(_ENGINE, equity, player, PANEL[pair % len(PANEL)], seed_base + pair)
        for pair in range(pairs)
    ]
    return key, results


def summary(pairs, seed):
    values = np.asarray(pairs, dtype=float) / 2
    rng = np.random.default_rng(seed)
    simulated = rng.choice(values, size=(1200, len(values))).mean(axis=1)
    return {
        "matches": len(pairs) * 2,
        "wins": int(sum(pairs)),
        "winRate": round(float(values.mean()), 6),
        "interval95": np.quantile(simulated, [.025, .975]).round(6).tolist(),
    }


def overlapping_groups(presets):
    groups = []
    for strength, pairs in presets:
        groups.append(([strength], list(pairs)))
        while len(groups) > 1:
            low, high = groups[-2:]
            left = summary(low[1], 891)
            right = summary(high[1], 997)
            if left["interval95"][1] < right["interval95"][0]:
                break
            groups[-2:] = [(low[0] + high[0], low[1] + high[1])]
    return groups


def rating(p):
    bounded = min(.95, max(.05, p))
    return round((1200 + 400 * math.log10(bounded / (1 - bounded))) / 5) * 5


def run(args):
    fitted = json.loads(args.pilot.read_text())
    equity, pilots = fitted["equityWeight"], fitted["profiles"]
    profiles = build_profiles(pilots)
    jobs = [
        (profile["id"], tuple(profile["weights"]), profile["strength"], args.pairs,
         102000 + i * 97, equity)
        for i, profile in enumerate(profiles)
    ]
    jobs.extend(
        (f"slider-{strength}", NO_STYLE, strength, args.slider_pairs, 58000, equity)
        for strength in STRENGTHS
    )
    results = {}
    with ProcessPoolExecutor(max_workers=args.workers, initializer=initialize_worker,
                             initargs=(args.library.resolve(), args.assets.resolve())) as executor:
        for i, (key, pairs) in enumerate(executor.map(evaluate_job, jobs, chunksize=1)):
            results[key] = pairs
            if (i + 1) % 10 == 0 or i + 1 == len(jobs):
                print(f"Simulated {i + 1}/{len(jobs)} policy schedules.", flush=True)
    presets = [
        (strength, [score for profile in profiles if profile["strength"] == strength for score in results[profile["id"]]])
        for strength in STRENGTHS
    ]
    brackets = overlapping_groups(presets)
    tier_catalog = {
        1: ("Open",),
        2: ("Beginner", "Expert"),
        3: ("Beginner", "Intermediate", "Expert"),
        4: ("Beginner", "Club", "Advanced", "Expert"),
        5: ("Beginner", "Club", "Intermediate", "Advanced", "Expert"),
    }
    tier_names = tier_catalog[len(brackets)]
    tiers = []
    for tier, (strengths, pairs) in enumerate(brackets):
        estimate = summary(pairs, 8234 + tier)
        for profile in profiles:
            if profile["strength"] in strengths:
                profile["tier"] = tier
                profile["rating"] = rating(estimate["winRate"])
        tiers.append({"tier": tier_names[tier], "strengths": strengths, "rating": rating(estimate["winRate"]), **estimate})
    engine = MatchEngine(args.library.resolve(), args.assets.resolve())
    try:
        examined, behavior = scout_profiles(engine, equity, profiles, args.input, args.scout_positions)
    finally:
        engine.close()
    ordered = sorted(profiles, key=lambda profile: (profile["tier"], profile["strength"], profile["name"]))
    args.output.write_text(json.dumps({"tierNames": tier_names, "opponents": ordered}, indent=2) + "\n")
    report = {
        "rosterSize": len(profiles),
        "targetPoints": 5,
        "pairsPerOpponent": args.pairs,
        "referencePanel": ["equity-only at 25%", "equity-only at 65%", "greedy Sage 1-ply"],
        "referenceRating": 1200,
        "scoutedPositions": examined,
        "presetCalibration": {str(value): summary(pairs, 8118) for value, pairs in presets},
        "sliderCalibration": {str(value): summary(results[f"slider-{value}"], 8119) for value in STRENGTHS},
        "tiers": tiers,
        "scoutingFeatureLifts": behavior,
    }
    args.report.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({key: value for key, value in report.items() if key != "scoutingFeatureLifts"}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("input", "library", "assets", "pilot", "output", "report"):
        parser.add_argument(f"--{name}", required=True, type=Path)
    parser.add_argument("--pairs", type=int, default=9)
    parser.add_argument("--slider-pairs", type=int, default=120)
    parser.add_argument("--scout-positions", type=int, default=220)
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()
    if min(args.pairs, args.slider_pairs, args.scout_positions, args.workers) < 1:
        parser.error("sample and worker counts must be positive")
    if args.pairs % len(PANEL) or args.slider_pairs % len(PANEL):
        parser.error("pair counts must be multiples of the reference panel size")
    run(args)
