"""Small unit checks for the offline profile fitting and reporting semantics."""
import unittest

import numpy as np

from fit import Dataset, report_difference, style_features


class ProfileFitTests(unittest.TestCase):
    def test_style_vector_matches_app_fixture(self):
        before = [0] * 26
        before[1] = -2
        before[19] = before[24] = 1
        after = before.copy()
        after[0], after[6], after[19], after[24] = 1, 2, 2, 0
        self.assertEqual(style_features(before, after), (1, 2, 1, 0, 1))

    def test_runtime_band_removes_lower_equity_endpoint(self):
        choices = np.array([[0, 0, 0, 0, 0, 0], [-0.2, 1, 0, 0, 0, 0]])
        data = Dataset([(choices, 0, "match", 1)])
        weights = np.array([9.0, 8.0, 0.0, 0.0, 0.0, 0.0])
        self.assertGreater(data.probabilities(weights)[1], 0.9)
        np.testing.assert_array_equal(data.probabilities(weights, 0.1), [1, 0])

    def test_bootstrap_units_are_matches_even_with_two_sides(self):
        choices = np.array([[0, 0, 0, 0, 0, 0], [-0.2, 1, 0, 0, 0, 0]])
        data = Dataset([(choices, 0, "a", 1), (choices, 0, "a", 2), (choices, 1, "b", 1)])
        result = report_difference(data, np.array([0.5] * 3), np.array([0.6] * 3))
        self.assertEqual(result["matches"], 2)
        self.assertGreater(result["match_bootstrap_95"][0], 0)


if __name__ == "__main__":
    unittest.main()
