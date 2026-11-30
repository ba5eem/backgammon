# Phase 5 roster and calibration

## Offline roster

The app packages 100 fictional opponents and keeps Open Sage available as the original engine-only opponent. The five Phase 3 IDs, checker weights, and 55% settings are stable. The other 95 use distinct mixes within the five fitted weight vectors. Every roster entry has a fictional name, an initials avatar, a personality line, and scouting text. The package contains aggregate coefficients, not match logs or player identities.

The new scouting lines describe expected moves across 220 held-out Arkadium positions. Each profile is compared with an equity-only policy at the same strength, using the same geometric features, legal endpoints, and equity band as the app. Distinct fitted mixtures can produce similar behavior, especially at the strongest settings where fewer candidates fit the equity band. Human recognition testing remains open. [Phase 3 fitting and data evidence](phase-3.md)

## Desktop calibration

The pinned Open Sage mobile API scored legal boards and cube decisions in **3,000 seeded five-point matches**. The 100 roster opponents played 18 matches each, with each seed played in both seat assignments. Each profile played an even mix against three fixed references. The references were equity-only policies at 25% and 65%, plus greedy 1-ply Open Sage. Matches used a standard cube, drop scoring, gammons, backgammons, and Crawford.

| Tier | Presets pooled | Roster matches | Win rate vs panel | 95% paired bootstrap interval | In-app reference rating |
| --- | --- | ---: | ---: | ---: | ---: |
| Beginner | 0%, 28% | 684 | 36.4% | 32.9–40.2% | 1105 |
| Intermediate | 55%, 78% | 774 | 52.3% | 48.6–55.8% | 1215 |
| Expert | 100% | 342 | 64.0% | 59.1–69.3% | 1300 |

Adjacent preset intervals that overlap are pooled to avoid giving individual opponents a spurious rank. Ratings are tier estimates on a scale centered at 1200 for the reference panel. The tier labels describe relative difficulty within the app.

The other 1,200 matches tested the adjustable practice setting, comparing the same equity-only policy at five settings with the same reference panel and seeds.

| Practice strength | Matches | Win rate vs panel | 95% paired bootstrap interval |
| --- | ---: | ---: | ---: |
| 0% | 240 | 33.8% | 27.5–39.6% |
| 28% | 240 | 42.1% | 36.2–47.9% |
| 55% | 240 | 45.4% | 38.8–51.7% |
| 78% | 240 | 51.3% | 45.0–57.9% |
| 100% | 240 | 55.0% | 48.8–60.8% |

The point estimates increased across the five settings. Their intervals overlap, so the sample does not establish that every neighboring setting produces a perceptible difficulty difference. Both calibrations use one engine and a common reference panel. An independent strong-engine comparison remains open. The highest tier is **Expert**.

## Reproduce

Use the pinned desktop Open Sage library and the audited checker decisions from Phase 3.

```sh
python tools/calibration/ladder.py \
  --input "$decisions" \
  --library "$sage_library" \
  --assets ios/Engine/assets \
  --pilot src/opponents/profiles-data.json \
  --output src/opponents/roster-data.json \
  --report /tmp/backgammon-phase5-calibration.json
python -m unittest discover -s tools/calibration
npm test -- --runInBand __tests__/roster.test.ts
```

The full report includes per-preset statistics and measured scouting feature lifts. The current public access gate and its historical limits are documented in the [release licensing evidence](../release/third-party-notices.md). Physical Release performance, accessibility, install size, and the user's offline iPhone review remain release checks.
