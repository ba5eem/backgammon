# Backgammon

Matchroom is an offline iOS backgammon app. Play standard matches against 100 fictional opponents or the original Open Sage engine. Career, adjustable Practice, tournaments, local multiplayer, history, replay, and estimated match analysis use on-device storage and the bundled engine.

## Screenshots

<p align="center">
  <a href="web/public/marketing/matchroom-board.webp"><img src="web/public/marketing/matchroom-board-320.webp" alt="An active match on the wood board, with the score, dice, and turn controls visible" width="200"></a>
  <a href="web/public/marketing/matchroom-career.webp"><img src="web/public/marketing/matchroom-career-320.webp" alt="The Career dashboard showing rating history, win-loss record, and opponents defeated" width="200"></a>
  <a href="web/public/marketing/matchroom-training.webp"><img src="web/public/marketing/matchroom-training-320.webp" alt="An interactive opening lesson with a suggested move for a 3–1 roll" width="200"></a>
</p>

[More iOS screenshots](docs/evidence/release/README.md)

## Project status and roadmap

The full release brief and current evidence are in [Requirements](REQUIREMENTS.md), [Progress](PROGRESS.md), and [Validation](VALIDATION.md).

- [Phase 1 evidence](docs/evidence/phase-1.md) records the offline benchmark on iPhone 15 Pro.
- [Architecture](docs/architecture.md) describes the boundaries for the playable game and later phases.
- [Phase 2 implementation plan](docs/superpowers/plans/2026-11-26-phase-2.md) records device feedback and the Increment 2.3 review checkpoint.
- [Approved functionality and decisions](docs/approved-functionality.md) records behaviors to preserve in later phases.
- [Phase 3 evidence](docs/evidence/phase-3.md) records the archive audit, fitting workflow, and pilot validation.
- [Career evidence](docs/evidence/phase-4.md) records the progression and migration behavior.
- [Roster calibration](docs/evidence/phase-5.md) records the 100 profiles and strength estimates.
- [App Store draft](docs/release/app-store.md) contains listing copy and submission follow-up.
- [Feature backlog](docs/backlog.md) tracks later roadmap work and ideas awaiting approval.

## Set up the app

Use full Xcode, Node 24, Python 3.12 or later and Homebrew CocoaPods. A paired iPhone is needed for hardware validation. The commands below are for a fresh checkout on Apple Silicon.

```sh
npm ci
python3 scripts/prepare_sage.py
cd ios
/opt/homebrew/bin/pod install
open Backgammon.xcworkspace
```

The preparation script downloads the pinned, hash-checked Open Sage source and creates the offline asset bundle. It also accepts an existing source archive with `--archive`. The baseline opponent uses the bundled engine assets.

## One-pass iPhone review

1. Open `ios/Backgammon.xcworkspace`, select your physical iPhone, confirm **Release**, and press **⌘R**. Unplug, enable Airplane Mode with Wi-Fi off, then reopen Backgammon.
2. Start a five-point Career match with any opponent. Return Home and start a short Practice match at a different difficulty. Force-quit during a draft and confirm each mode restores its own board, roll, and opponent.
3. Check that the board, scores, and turn controls fit together. Watch sequential AI animation. Try a hit, bar reentry, Undo, and the cube when available. Repeat with Reduce Motion or VoiceOver enabled.
4. Complete a Career match and check rating, first wins, achievements and collection progress. Complete Practice and confirm it adds history while leaving the rating unchanged. Check checker and cube decisions and replay in **History**, and the rating trend and dice totals under **Stats**.
5. Confirm the installed app name and icon. Capture App Store screenshots from the approved Release build.

The Phase 1 benchmark remains in `src/ui/benchmark/BenchmarkScreen.tsx` with its fixture tests. The current entry screen is Matchroom.

## Verify locally

```sh
npm test -- --runInBand
npm run typecheck
npm run lint
scripts/test_sage_macos.sh
```

The macOS smoke script also needs CMake and Apple Command Line Tools. If CMake is outside PATH, set CMAKE to its executable path. The script compiles the pinned mobile engine and exercises the app's actual native wrapper with the same synthetic positions as the benchmark. The host test and iOS device run are distinct checks.

## Dataset and engine credits

Matchroom adapts aggregate checker-play patterns from **Arkadium Backgammon Dataset: Human Gameplay with Board Screenshots** by **Arkadium Inc.**, published on Hugging Face in 2026. We replayed and validated the logs, fitted five aggregate checker-play policies, and blended them to add 95 fictional opponents. The roster ships fitted weights and fictional identities. The source logs, player identifiers, and dataset screenshots stay outside the app and website. Matchroom is independent of Arkadium Inc. [Original dataset and citation](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Open Sage by Mark Higgins is used under the Mozilla Public License 2.0. The exact corresponding upstream source, model weights, and bearoff data are available in the [Open Sage 2.1.20261122 source distribution](https://pypi.org/project/bgsage/2.1.20261122/#files). The preparation script bundles the license with the model assets.

[Third-party acknowledgments and provenance](docs/release/third-party-notices.md)

## Website and browser game

The Next.js product site, playable web app, PWA, and Linux deployment instructions are in [web/README.md](web/README.md).
