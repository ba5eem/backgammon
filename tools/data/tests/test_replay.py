import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from replay import InvalidMatch, START, checker_turn, cube_available, match_id, parse_mat, replay


class MatReplayTest(unittest.TestCase):
    def test_parses_right_opening_and_inline_win(self):
        document = '''; [RE "pl2+1"]
; [CubeLimit "64"]
 5 point match
 Game 1
 pl1 : 0                 pl2 : 0
  1)                             31: 8/5 6/5
  2)  Doubles => 2               Takes
  3) 45: 13/8 13/9                Doubles => 4
  4)  Drops                       Wins 2 points
'''
        parsed = parse_mat(document)
        self.assertEqual(parsed.games[0].events[0].side, 2)
        self.assertEqual(parsed.games[0].events[-1].side, 2)
        self.assertEqual(parsed.games[0].events[-1].kind, 'win')

    def test_bad_checker_moves_and_false_hit_are_rejected(self):
        with self.assertRaises(InvalidMatch):
            checker_turn(START, (3, 1), ((8, 5, True), (6, 5, False)))
        with self.assertRaises(InvalidMatch):
            checker_turn(START, (3, 1), ((8, 5, False),))
        endpoint, legal_count = checker_turn(START, (3, 1), ((8, 5, False), (6, 5, False)))
        self.assertEqual(endpoint[5], 2)
        self.assertGreater(legal_count, 1)

    def test_same_bearoff_endpoint_does_not_allow_skipping_usable_die(self):
        board = [0] * 26
        board[2] = 1
        board[24] = -1
        with self.assertRaises(InvalidMatch):
            checker_turn(tuple(board), (3, 1), ((2, 0, False),))
        endpoint, _ = checker_turn(tuple(board), (3, 1), ((2, 1, False), (1, 0, False)))
        self.assertEqual(endpoint[2], 0)

    def test_no_cube_label_outside_eligible_turn(self):
        self.assertFalse(cube_available(1, 1, 5, (0, 0), 1, None, 64, False, True))
        self.assertFalse(cube_available(1, 1, 5, (0, 0), 2, 2, 64, False, False))
        self.assertFalse(cube_available(1, 1, 5, (4, 0), 1, None, 64, False, False))
        self.assertFalse(cube_available(1, 1, 5, (0, 0), 1, None, 64, True, False))
        self.assertTrue(cube_available(1, 1, 5, (0, 0), 1, None, 64, False, False))

    def test_partial_trajectory_is_not_accepted(self):
        text = '''; [RE "pl1+1"]
; [CubeLimit "64"]
 1 point match
 Game 1
 pl1 : 0                 pl2 : 0
  1) 31: 8/5 6/5
      Wins 1 point and the match
'''
        with self.assertRaises(InvalidMatch):
            replay(parse_mat(text))

    def test_group_ignores_headers_and_collapses_side_swaps(self):
        left = '''; [RE "pl1+1"]
; [CubeLimit "64"]
 1 point match
 Game 1
 pl1 : 0                 pl2 : 0
  1) 31: 8/5 6/5
      Wins 1 point and the match
'''
        right = '''; [RE "pl2+1"]
; [CubeLimit "64"]
 1 point match
 Game 1
 pl1 : 0                 pl2 : 0
  1)                             31: 8/5 6/5
                                  Wins 1 point and the match
'''
        self.assertEqual(match_id(parse_mat(left)), match_id(parse_mat(right)))


if __name__ == '__main__':
    unittest.main()
