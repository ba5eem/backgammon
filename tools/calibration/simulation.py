"""Seeded backgammon match simulation using the shipped Open Sage mobile API."""

import ctypes as c
from functools import lru_cache
import json
import math
from random import Random
from typing import NamedTuple

import bgbot_cpp

from fit import Request, Sage, style_features

START = (0, -2, 0, 0, 0, 0, 5, 0, 3, 0, 0, 0, -5,
         5, 0, 0, 0, -3, 0, -5, 0, 0, 0, 0, 2, 0)
NO_STYLE = (0.,) * 5


class Player(NamedTuple):
    weights: tuple[float, ...]
    strength: float
    greedy: bool = False


def flip(board):
    return (board[25], *(-count for count in reversed(board[1:25])), board[0])


def move_probabilities(board, equity, candidates, player):
    """Use the same features, equity band and softmax as the app."""
    if player.greedy:
        return candidates[:1], [1.]
    best = candidates[0][1]
    band = 0.17 - 0.135 * player.strength
    beta = equity * (0.6 + 0.8 * player.strength)
    eligible = [candidate for candidate in candidates if best - candidate[1] <= band + 1e-9]
    scores = [
        beta * (value - best) + sum(
            feature * weight for feature, weight in zip(features, player.weights)
        )
        for _, value, features in eligible
    ]
    peak = max(scores)
    totals = [math.exp(value - peak) for value in scores]
    denominator = sum(totals)
    return eligible, [value / denominator for value in totals]


def pick_board(board, equity, candidates, player, draw):
    if player.greedy or len(candidates) == 1:
        return candidates[0][0]
    eligible, probabilities = move_probabilities(board, equity, candidates, player)
    for (candidate, _, _), probability in zip(eligible, probabilities):
        draw -= probability
        if draw < 0:
            return candidate
    return eligible[-1][0]


class MatchEngine(Sage):
    @lru_cache(maxsize=1400)
    def candidates(self, board, dice, cube, owner, away, crawford):
        moves = self.evaluate(0, board, dice, cube, owner, away, crawford)["moves"]
        return tuple(
            (tuple(move["board"]), move["equity"], style_features(board, move["board"]))
            for move in moves
        )

    @lru_cache(maxsize=1000)
    def cube_action(self, board, cube, owner, away, crawford):
        result = self.evaluate(1, board, (0, 0), cube, owner, away, crawford)
        return result["should_double"], result["should_take"]

    def evaluate(self, operation, board, dice, cube, owner, away, crawford):
        request = Request(
            (c.c_int * 26)(*board), *dice, 1, cube, owner, *away,
            int(crawford), 0, 0, 1000,
        )
        pointer = self.lib.bgsage_mobile_analyze(self.engine, operation, c.byref(request))
        if not pointer:
            raise RuntimeError(self.lib.bgsage_mobile_last_error())
        try:
            return json.loads(c.string_at(pointer))
        finally:
            self.lib.bgsage_mobile_free(pointer)

    def close(self):
        self.candidates.cache_clear()
        self.cube_action.cache_clear()
        super().close()


def simulate_match(engine, equity, players, seed, target=5):
    """Apply centered cube, drops, gammons, backgammons and the Crawford rule."""
    dice_rng = Random(seed)
    choice_rng = Random(seed ^ 0x23CB8A91)
    score = [0, 0]
    played_crawford = False
    roll = lambda: (dice_rng.randint(1, 6), dice_rng.randint(1, 6))
    while max(score) < target:
        board = START
        cube = 1
        owner = None
        crawford = target > 1 and max(score) == target - 1 and not played_crawford
        played_crawford |= crawford
        first, second = roll()
        while first == second:
            first, second = roll()
        who = int(first < second)
        dice = (max(first, second), min(first, second))
        opening = True
        for _ in range(10000):
            other = 1 - who
            away = (target - score[who], target - score[other])
            owner_relative = 0 if owner is None else 1 if owner == who else 2
            if not opening:
                if not crawford and away[0] > cube and owner_relative != 2:
                    double, take = engine.cube_action(board, cube, owner_relative, away, crawford)
                    if double and not take:
                        score[who] += cube
                        break
                    if double:
                        cube *= 2
                        owner = other
                        owner_relative = 2
                dice = tuple(sorted(roll(), reverse=True))
            opening = False
            # Forced movements are identical for every policy. Skip the equity call.
            legal = bgbot_cpp.possible_moves(board, *dice)
            if len(legal) > 1:
                candidates = engine.candidates(board, dice, cube, owner_relative, away, crawford)
                if len(candidates) != len(legal):
                    raise RuntimeError("Native Sage and replay legality disagree.")
                endpoint = pick_board(board, equity, candidates, players[who], choice_rng.random())
            else:
                endpoint = tuple(legal[0]) if len(legal) == 1 else board
            result = bgbot_cpp.check_game_over(endpoint)
            if result > 0:
                score[who] += result * cube
                break
            if result < 0:
                raise RuntimeError("Illegal simulated endpoint.")
            board = flip(endpoint)
            who = other
        else:
            raise RuntimeError(f"Simulation exceeded turn safeguard at seed {seed}.")
    return score[0] >= target


def paired_result(engine, equity, player, reference, seed):
    return (int(simulate_match(engine, equity, (player, reference), seed)) +
            int(not simulate_match(engine, equity, (reference, player), seed)))
