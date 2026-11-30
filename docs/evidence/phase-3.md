# Phase 3 pilot evidence

## Archive audit

The publisher describes the Arkadium logs as human gameplay and marks the dataset CC BY 4.0. The logs-only archive supplied for the original audit has SHA-256 `99e2237d4e8afce519d07c57a6c3a7cd087a756be54a3812ed3970c94e49cd41`. Public release evidence shows an automatic Hugging Face account-information gate. Historical prompts shown to the downloading account remain unverified. [Arkadium dataset card](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Release licensing evidence](../release/third-party-notices.md)

| Audit item | Result |
| --- | ---: |
| Match logs | 8,472 |
| Verified complete matches | 2,634 |
| Verified games | 3,394 |
| Nonforced checker decisions | 142,317 |
| Match-grouped training pool | 2,115 matches, 113,689 decisions |
| Match-grouped holdout pool | 519 matches, 28,628 decisions |
| Canonical duplicates | 0 |
| Cube holds / offers / takes / drops | 38,320 / 1,268 / 1,042 / 226 |

The replay excludes entire matches if any game fails validation. Exclusions were 1,914 illegal endpoints, 20 turns with an unused legal die, 318 illegal doubles, 679 incomplete or inconsistent final scores, 1,567 unverifiable results or resignations, and 1,340 void or missing results. Exclusions make the fitted pilot representative of the validated subset. Recorded labels and gate metadata come from Arkadium. The app ships aggregate coefficients and fictional names, with a dataset credit on the opponent picker.

## Fit and held-out checks

Open Sage ranks legal checker endpoints at 1-ply. The desktop fitter estimates a common equity coefficient, clusters anonymized match sides by choice residuals, and fits five regularized checker policies. Match sides are short-lived grouping keys during training. Grouped evaluation keeps both sides of each match together. Each shipped bot uses the same strength parameter and equity band. A deterministic per-turn draw weights the remaining legal endpoints by the fitted preferences and is independent of the dice. Open Sage handles cube play for all opponents.

The fitter sampled 16,031 turns from the audited pool, with 13,009 training decisions from 543 matches in the grouped fit. All sampled positions returned a matching native engine endpoint. The date check uses a separate fit trained before June 15, 2025 and evaluated from that date onward.

| Holdout | Matched decisions | Equity-only log loss | Profile mixture log loss | Improvement and 95% match-bootstrap interval |
| --- | ---: | ---: | ---: | --- |
| Match-grouped | 3,022 across 126 matches | 1.503 | 1.362 | 0.141 [0.121, 0.163] |
| Date-blocked | 4,103 across 171 matches | 1.502 | 1.362 | 0.139 [0.121, 0.159] |

Across the grouped holdout positions with the deployed strength setting, the profiles' expected engine equity loss ranged from 0.01409 to 0.01462 per decision. Flint led expected hits, Swift led back-checker escapes, and Keel had the lowest net loss of anchors. Mica favored fewer blots relative to the roster average, and Mortar favored making home points. These are computed policy tendencies across the same positions. Match win-rate calibration is a later roadmap item.

## Reproduce locally

Use the desktop environment from Phase 1 with the pinned Open Sage Python library and NumPy. Set the archive path and the local mobile-library path to the existing files. Keep work data out of the app tree.

```sh
python tools/data/replay.py "$archive" --decisions /tmp/backgammon-decisions.jsonl --audit /tmp/backgammon-audit.json
python tools/profiles/fit.py --input /tmp/backgammon-decisions.jsonl --library "$sage_library" --assets ios/Engine/assets --output src/opponents/profiles-data.json --report /tmp/backgammon-fit.json
python tools/profiles/fit.py --input /tmp/backgammon-decisions.jsonl --library "$sage_library" --assets ios/Engine/assets --date-cutoff 2025.06.15 --output /tmp/backgammon-date-profiles.json --report /tmp/backgammon-date-fit.json
python -m unittest discover -s tools/data/tests
python -m unittest discover -s tools/profiles
```

## Review checkpoint

All five profiles are selectable on the match setup screen alongside the original Open Sage opponent. Review the layout and sequential AI moves in the user-run offline iPhone build. A human blinded style check remains open. Use two anonymous move samples at the same strength, a two-choice scouting prompt, and the roadmap's provisional 70% recognition target with uncertainty above chance. Automated prediction and expected move tendencies cover separate checks.
