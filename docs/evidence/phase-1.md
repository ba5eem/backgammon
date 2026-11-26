# Phase 1 evidence

Updated November 26, 2026. **Phase 1 remains open.** The attached Arkadium archive passed integrity checks. Xcode 27.2 and the iOS 27.2 SDK are active. The functional run now targets iOS Simulator, with physical-device offline and performance validation deferred.

## Matchroom and future interface styles

Matchroom is the MVP interface. The design and implementation plan keep game state, engine access, scoring, career progression, and persistence outside screen components. Career Circuit and Analysis Studio are documented as post-MVP Settings options. The proof of concept contains a single benchmark screen.

## Arkadium dataset

- The [publisher's dataset card](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon/blob/main/README.md) and [Hub metadata](https://huggingface.co/api/datasets/ArkadiumInc/ArkadiumBackgammon) identify the public license as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) at observed revision `36e4fa908f3f149bbf85733ab0d20f2de6025a92`.
- The [logs-only archive](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon/tree/main) is gated. An anonymous request to the pinned revision still returned HTTP 401. After the user supplied the ZIP, I verified that all 8,472 members are `.mat` files with valid CRCs, no duplicate member names, and no unsafe archive paths. The 10,171,005-byte ZIP has SHA-256 `99e2237d4e8afce519d07c57a6c3a7cd087a756be54a3812ed3970c94e49cd41`. A checksum does not independently identify the publisher revision of a user-supplied archive.
- The supplied dataset card repeats CC BY 4.0 and expressly lists game AI training and imitation learning. The supplied text does not include any separate access notice. Match-level data quality and commercial implications of any separate terms, if shown, remain open.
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

## iOS and Simulator verification

- CocoaPods installed 88 pods and generated the Xcode workspace, the native-module provider, and the resource bundle configuration. Bundler and CocoaPods lockfiles capture the versions used.
- Open Sage's C++ core and the Objective-C++ wrapper compiled for ARM64 iOS against SDK 27.2. The React Native Objective-C++ bridge compiled against the generated Codegen and CocoaPods headers for ARM64 iOS Simulator. These are compile checks.
- Xcode built both the CocoaPods aggregate and the app in ARM64 iOS Simulator Release configuration. The app bundle is about 34 MB on disk. Inspection verified the simulator executable, the packaged JavaScript, all 24 model files, the bearoff table, the Open Sage license, and the React Native and Hermes frameworks. The Simulator ZIP contains an ad-hoc-signed copy for local testing.
- The install command itself was run and failed because this session could not initialize a CoreSimulator device set. No simulator launch, on-screen benchmark run, or simulator timing was observed.
- macOS lists iOS 27.2 simulator runtime records, but `simctl` from this session repeatedly reported `CoreSimulatorService` connection refused. The functional Simulator run is pending. [Apple simulator guidance](https://developer.apple.com/documentation/Xcode/running-your-app-on-simulated-or-physical-devices)

## Phase 1 exit still required

1. Cold-start the Release app in an iPhone simulator, run all four benchmark positions, and record results and simulator timings.
2. Review the simulator evidence before starting the playable game. Run the physical-device offline and latency checks later.
3. Byte-level archive verification is complete. Review any separate account access notice if one was shown before relying on the logs for commercial profile development.

## Execution decisions

- Used the official React Native 0.88.1 template archive to seed an isolated local source repository when the initialization CLI tried to create its cache outside the writable workspace.
- Used macOS smoke coverage for the native wrapper, followed by iOS SDK compilation after full Xcode was installed. The Simulator run is the approved functional proof-of-concept target.
- Kept the upstream mobile API unchanged and used its native timeout semantics in the benchmark.
