# Phase 1 evidence

Reviewed November 25, 2026. **Phase 1 remains open.** The implementation has passed desktop checks and produced an iOS JavaScript bundle. Native registration, asset packaging, and offline operation still require a signed iPhone build.

## Matchroom and future interface styles

Matchroom is the MVP interface. The design and implementation plan keep game state, engine access, scoring, career progression, and persistence outside screen components. Career Circuit and Analysis Studio are documented as post-MVP Settings options. The proof of concept contains a single benchmark screen.

## Arkadium dataset

- The [publisher's dataset card](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon/blob/main/README.md) and [Hub metadata](https://huggingface.co/api/datasets/ArkadiumInc/ArkadiumBackgammon) identify the public license as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) at observed revision `36e4fa908f3f149bbf85733ab0d20f2de6025a92`.
- The [logs-only archive](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon/tree/main) is gated. An anonymous download request returned HTTP 401. The account-gated conditions, archive checksum, data coverage, and applicability of any extra terms to commercial profile development are pending.
- The proof of concept uses synthetic board fixtures, which enabled the engine and benchmark work while dataset access is pending.

## Open Sage

- Pinned candidate. Open Sage `2.1.20261122`, PyPI publishing commit `3cf670978b08f7caff3422865d47429a761523f5`. Verified the source distribution SHA-256 against the publisher's release metadata and pinned it in the preparation script. [Release and source files](https://pypi.org/project/bgsage/2.1.20261122/) · [Publishing source](https://github.com/markbgsage/bgsage/tree/3cf670978b08f7caff3422865d47429a761523f5)
- The publisher lists MPL 2.0 for the code, pretrained weights, and bearoff data. The resource bundle includes the upstream license and the project README points to the exact corresponding source. Verify the same notices and source availability in the App Store package. [Open Sage license](https://pypi.org/project/bgsage/2.1.20261122/#license) · [Mozilla MPL guidance](https://www.mozilla.org/en-US/MPL/2.0/FAQ/)
- The release provides a C interface for native checker and cube decisions without Python or network dependencies. It accepts 1- and 2-ply requests with a maximum native evaluation budget of one second. The benchmark retains budget failures and marks censored percentiles. A censored p95 cannot establish whether the device meets the two-second target.

## Verified locally

- Built Open Sage's mobile C library and the Python reference on arm64 macOS 15.7.3. The upstream parity suite matched 40 checker and cube evaluations with zero observed numerical difference. In that run, model initialization took 79.2 ms and the slowest of the 40 native calls was 20.4 ms.
- The app's Objective-C++ wrapper passed smoke checks for a deterministic opening 3–1 play, match-score and Crawford cube handling, absent assets, malformed input, and out-of-range or wrongly typed requests.
- React Native Codegen produced the iOS module contract and provider entry. The Release-mode JavaScript bundle, Jest suite, TypeScript type check, and ESLint passed. Corrected x86_64 flags compiled the upstream checker evaluator into a Mach-O object.
- The native macOS harness ran 20 samples per fixture and ply through the app wrapper. These warm, repeated synthetic samples are a development baseline. A device benchmark still needs cold start and sustained testing.

| Fixture | 1-ply p50 / p95 | 2-ply p50 / p95 |
|---|---:|---:|
| Opening 3–1 | 0.285 / 0.331 ms | 0.216 / 0.255 ms |
| Contact 6–6 | 0.104 / 0.126 ms | 0.083 / 0.166 ms |
| Race cube | 0.014 / 0.025 ms | 0.498 / 0.555 ms |
| Bearoff 4–2 | 0.031 / 0.036 ms | 0.031 / 0.033 ms |

## Phase 1 exit still required

1. Inspect the gated terms with an authorized Hugging Face account. Record the terms and, if they support the intended use, download and checksum the pinned logs-only archive.
2. Build with full Xcode and run the Release configuration on a paired iPhone. The current Mac has Apple Command Line Tools and the macOS SDK. Both iOS SDK queries and `xcodebuild -version` failed. [Apple device deployment instructions](https://developer.apple.com/documentation/Xcode/running-your-app-on-simulated-or-physical-devices)
3. Confirm a cold launch and all four benchmark positions in Airplane Mode with Wi-Fi off. Record the iPhone model, OS, app size, first response, per-row p50 and p95, timeouts, and sustained behavior.
4. Use those results to decide whether to proceed with Open Sage for the playable game.

## Execution decisions

- Used the official React Native 0.88.1 template archive to seed an isolated local source repository when the initialization CLI tried to create its cache outside the writable workspace.
- Used macOS-native smoke coverage for the production wrapper while the host lacks Xcode. The planned iOS-native smoke test and the device benchmark remain pending.
- Kept the upstream mobile API unchanged and used its native timeout semantics in the benchmark.
