import json
from pathlib import Path
import unittest
from unittest.mock import call, patch

from ladder import build_profiles, overlapping_groups, rating
from simulation import NO_STYLE, Player, flip, paired_result, pick_board


class CalibrationTests(unittest.TestCase):
    def test_side_swap_preserves_board_and_pairs_use_the_same_seed(self):
        board = (2, -2, *([0] * 22), 2, 1)
        self.assertEqual(flip(flip(board)), board)
        player, reference = Player(NO_STYLE, .33), Player(NO_STYLE, .55)
        with patch("simulation.simulate_match", side_effect=(True, False)) as simulate:
            self.assertEqual(paired_result("sage", 9, player, reference, 26), 2)
            self.assertEqual(simulate.call_args_list, [
                call("sage", 9, (player, reference), 26),
                call("sage", 9, (reference, player), 26),
            ])

    def test_equity_band_matches_runtime_ordering(self):
        initial = (0,) * 26
        hit = (1, *initial[1:])
        options = [(initial, .1, NO_STYLE), (hit, .02, (1, 0, 0, 0, 0))]
        profile = (.5, 0, 0, 0, 0)
        self.assertEqual(pick_board(initial, 1, options, Player(profile, 0), .99), hit)
        self.assertEqual(pick_board(initial, 1, options, Player(profile, 1), .99), initial)

    def test_overlapping_intervals_merge_and_rating_increases(self):
        results = [(.0, [0, 1] * 10), (.28, [0, 1] * 10), (.55, [1, 2] * 10)]
        self.assertEqual([levels for levels, _ in overlapping_groups(results)], [[.0, .28], [.55]])
        self.assertEqual(rating(.5), 1200)
        self.assertLess(rating(.25), rating(.75))

    def test_generated_identities_are_stable_and_distinct(self):
        path = Path(__file__).resolve().parents[2] / "src" / "opponents" / "profiles-data.json"
        pilots = json.loads(path.read_text())["profiles"]
        profiles = build_profiles(pilots)
        self.assertEqual([profile["id"] for profile in profiles[:5]], [profile["id"] for profile in pilots])
        self.assertEqual(len({profile["personality"] for profile in profiles}), 100)
        self.assertEqual(len({profile["avatar"] for profile in profiles}), 100)
        self.assertEqual(len({tuple(profile["weights"]) for profile in profiles}), 100)
        self.assertEqual(profiles, build_profiles(pilots))


if __name__ == "__main__":
    unittest.main()
