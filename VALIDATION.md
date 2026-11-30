# Matchroom validation

Record commands, environment, result and relevant artifacts here before marking requirements validated. Preserve prior evidence in `docs/evidence/`.

## Baseline

- Physical iPhone evidence from the prior phases lives in [Phase 1](docs/evidence/phase-1.md) and [approved functionality](docs/approved-functionality.md).
- Fresh Jest baseline: 13 suites and 75 tests passed.
- Baseline simulator Release build succeeded with Xcode for iPhone 17e (iOS 27.2), `CODE_SIGNING_ALLOWED=NO`. The uncompressed baseline simulator app measured 55,308 KiB by `du -sk`. Log: `/private/tmp/matchroom-baseline-build.log`. Physical Release from the earlier session measured 34 MiB by `du -sh` and cannot be compared to the simulator artifact.
- Moving into feature work, 20 automated suites with 102 tests passed. Additions since that run have their own focused verification before final validation.
- Production iOS Metro output compiled to optimized Hermes bytecode and evaluated locally for V2-to-V3 journal restoration with preserved dice and replayed position. The desktop Hermes probe averaged 52.4 ms for fresh decode of 100 synthetic journals totaling 1,839,543 ASCII bytes over 30 runs. This excludes simulator launch and device I/O.
- Avatar contact sheet and geometry evidence: [portraits](docs/evidence/portraits/).

## Release integration

- Ran the React Native Jest suite. The final run passed 116 tests in 26 suites. TypeScript and scoped ESLint passed. Tests cover duplicate-input protections, drag geometry, fair dice combinatorics, separate Career/Practice state, V1/V2 migrations, accepted-action replay, physical dice isolation, rated tournament restoration, settings persistence, and disabled-by-default haptics.
- The Python Arkadium replay, style fitting, and calibration suites passed 13 tests in total. No change to the pinned Open Sage engine or to the measured five-point opponent policy warrants rerunning the existing 3,000-match ladder.
- The macOS native Open Sage smoke script passed the local checker, match-score cube, missing asset, malformed input and eight case/depth timings. Host timing p95 ranged from 0.020 to 0.819 ms. Log at `/private/tmp/matchroom-evidence/engine-smoke.log`. This is not an iPhone performance measurement.
- Xcode produced an unsigned ARM64 iPhoneOS Release build. This verifies device-SDK compilation and linking. It does not verify provisioning, installation or execution on a physical phone.
- The expanded Release ran on the iPhone 17e simulator with iOS 27.2. Observed the Career dashboard. Corrected the rank label that clipped in the initial light-mode capture. Inspected the independent native visual fixture in gameplay, including the dark Chrome board with full controls visible. The fixture uses real production components and synthetic data and is absent from the shipping Metro entry.
- The native XCUITest harness compiled. Its first simulator run failed before invoking any test with `XCTDaemonErrorDomain Code=18` while waiting for accessibility. Enabled accessibility and retried. The runner aborted while preparing tests. Do not count these as executed UI tests. Logs and .xcresult bundles at `/private/tmp/matchroom-evidence/smoke-17e*`.
- The iPhone 18 Pro Max simulator reported a runtime data migration failure after 22 minutes. Direct installation and launch succeeded afterward. The rendered light Ivory board fit on the display. Subsequent XCTest on that device changed appearance and the board theme, started a rated Career match, force-closed the app and resumed the board. One test passed. UI test result at `/private/tmp/matchroom-evidence/smoke-18pro-max.xcresult`.

## Performance evidence

- The final simulator app used 55,488 KiB on disk versus 55,308 KiB at baseline on the same host. Both simulator executables contain arm64 and x86_64. Gzip with no filename metadata measured 644,624 bytes for the baseline Hermes bundle and 733,944 bytes for the expanded bundle. The unsigned arm64 iPhoneOS Release used 34,748 KiB.
- The original vector avatar module plus descriptors compresses to 5,094 bytes in isolation. No avatar SDK or raster portrait set was added. A 100-portrait desktop geometry pass measured 0.271 ms p50 and 1.810 ms p95. [Portrait methods](docs/evidence/portraits/README.md)
- 500 timed host samples after warm-up measured 3.041 ms p50 and 8.235 ms p95 for 64-entrant tournament construction, before caching each deterministic draw within a single sort. The same probe measured 0.026 ms p50 and 0.194 ms p95 for opening checker sequence generation. These are desktop Node readings, independent of startup, simulator rendering or battery.
- App launch-to-interaction, device RSS, frame pacing, energy, list scroll and Instruments comparisons are open. OS launch logs, synthetic screenshots, and engine smoke timings are not substitutes.

- The [visual review](docs/evidence/release/README.md) records both simulator sizes, distinct board palettes and separate captures of Career, opponent list, profiles, brackets, result review, Stats and Settings. The screen review also caught a narrow Continue-playing row. Its identity and actions now use separate rows.
- On iPhone 17e, a separately installed build with the unmodified Release JS started with a synthetic V1 SQLite save and showed Resume Practice before and after termination. Its V1 database compared byte-for-byte equal to the original fixture after both launches. The QA installation has a separate bundle ID. This does not use any user save or physical data.
- The full original directive matches REQUIREMENTS.md byte-for-byte after reversing the numbered heading IDs and stripping surrounding whitespace. PROGRESS.md contains all 49 IDs in the original order.

## Native results and release gates

- iPhone 18 Pro Max, iOS 27.2: three XCTest journeys passed. They covered appearance and Chrome selection followed by Career restore, a genuine Open Sage Training recommendation, and completion of a seeded rated game with result review. The last test migrated the V2 fixture to V3, recorded exactly one rated match, and persisted a rating change from 1200 to 1213 after winning 5–0. The three xcresult bundles are under /private/tmp/matchroom-evidence/.
- Latest-source Xcode Release builds succeeded for iPhone Simulator and generic iPhoneOS with signing disabled. The Release bundle contains the engine assets, third-party notices and a privacy manifest with tracking disabled.
- VoiceOver and maximum Dynamic Type, device startup, memory and frame pacing, the full native journey matrix, and signed physical run remain open. Data export uses versioned JSON. Standard match-file exchange and completed-turn Practice undo remain open.
- App Store submission requires a public privacy policy and support details, along with review of the logged-in Arkadium archive conditions. The public dataset card identifies CC BY 4.0. Its archive gate requires signing in to read the access conditions. [Apple App Privacy](https://developer.apple.com/help/app-store-connect/reference/app-information/app-privacy) · [Arkadium dataset card](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon)

## Gameplay pace and wood board follow-up

- The iPhone 17e visual fixture rendered Classic Wood with light app appearance and Walnut with dark app appearance. The full board, central capture lane, pip dice and turn controls were visible in both captures. Honey Oak and Rosewood share the wood renderer and have separate persisted palettes. Physical iPhone motion and layout review remain open.
- The full Jest suite passed 120 tests across 26 suites. TypeScript and scoped formatting checks passed. The gameplay tests cover the Normal pre-move delay and per-checker duration, plus auto-roll with the cube unavailable, with the cube available, and with physical dice enabled.

## Opponent profiles and Career transfer

- All 143 Jest tests across 26 suites passed against a fresh source mirror and the existing hydrated dependencies. TypeScript and scoped ESLint passed in that mirror. Tests cover all 100 story profiles, the five existing strength presets, six local Career ranks, full roster access, backup preview and cancellation, atomic restore after storage failure, and preservation of Practice during a Career reset.
- An independent storage smoke test round-tripped legacy tournament data, a rated match result and an unfinished Practice game into a separate local backend. Malformed input and a simulated write failure preserved the destination's progress.
- Xcode compiled and linked the transfer module for arm64 and x86_64 Simulator. Metro and Hermes produced the current production JavaScript bundle from hydrated dependencies. On the isolated iPhone 18 Pro Max simulator, the share sheet displayed the generated JSON backup and the native Save to Files action. The physical iPhone-to-iPhone AirDrop transfer remains open.
- After the outage, all 143 tests, TypeScript and scoped ESLint passed again. A fresh full Release retry stalled during React Native code generation. The separate simulator restore run reached its test but timed out waiting for the app event loop to idle before exercising the Files picker. These runs do not establish a native restore round-trip.

## Profile picture and doubling controls

- All 146 Jest tests passed. TypeScript and scoped ESLint passed. Settings tests cover transfer placement, avatar selection, photo preference persistence across remount, and restoring the default avatar. The match test confirms an offer leaves the cube at its current value until accepted.
- The final unsigned iOS Simulator Release build succeeded with the Photos picker module and system frameworks linked. Live photo selection on a physical iPhone remains open.

## Backgammon naming, move choices, and checker visibility

- The unsigned Simulator Release build succeeded. Its installed display name is Backgammon. The iPhone 17e Classic Wood visual fixture showed the larger, shadowed checkers with the board, dice and controls visible together.
- All 148 tests passed. The new tests exercise a four-die direct destination and Fast playback that holds the dice before a visible checker flight. Reduce Motion uses paused static positions. TypeScript, scoped ESLint and git diff checks passed.

## Individual opponent pace

- All 151 Jest tests, TypeScript and scoped ESLint passed. The tests cover the natural rhythm, shorter race delays, and changing or clearing a match override. A separate check across 3,200 sample turns verified faster and slower overrides for all 100 profiles. Natural contact dice holds ranged from 590 to 1,161 ms in the sample.
- The unsigned iOS Simulator Release build passed with the pace controls. Hands-on tuning of the timing on a physical iPhone remains open.

## Matchroom web integration

- The native Jest suite passed 152 tests, native TypeScript passed, and the unsigned iOS Simulator Release build passed after the browser integration. The browser production, offline and performance evidence is in [web/VALIDATION.md](web/VALIDATION.md).

## Player Insights

- All 157 Jest tests across 27 suites and native TypeScript passed. Targeted coverage includes mode separation, incomplete reviews, comparisons across compatible engine versions, minimum evidence for recurring patterns and measured tendencies, and the Home-to-Insights training journey. On-device layout and VoiceOver remain for hands-on review.

## Physical iPhone feedback follow-up

- Automated coverage exercises Settings scroll restoration, partially playable doubles and Undo, cube offer/accept/pass feedback, fixed action space, sequential AI playback, and the 50/50 roster with balance across difficulty tiers. Native type checking and scoped ESLint passed. All 161 native tests and seven web unit and integration tests passed, along with web type checking.
- The App Store draft includes replay, decision review, Player Insights, training, customization, and local transfer. The updated native motion and dock geometry still need visual confirmation on the physical iPhone.

## Creature portraits

- All 162 native tests passed, including a check for 16 creatures across four portrait types and all three tiers. Native type checking and scoped ESLint passed. Reviewed a contact sheet of the 16 creature portraits and checked the 100 portraits remain distinct.
- Web lint, seven unit and integration tests, and the production build passed. The refreshed web thumbnails include the 16 creatures and current human portraits. Physical iPhone rendering remains unverified.

## Full creature roster

- All 100 roster profiles now have original creature illustrations with distinct head and crest combinations. Tested that the drawings have unique geometry without color, checked distinct rendered thumbnails at 32 pixels, and visually inspected a contact sheet of the full roster.
- All 162 native tests and seven web tests passed, along with both type checks and scoped lint. Regenerated all directory thumbnails from the same art used on iPhone. Physical iPhone rendering remains unverified.

## Species by opponent difficulty

- First Steps, Developing, Club, Advanced, and Expert now correspond to humans, amphibians, insectoids, avians, and stone beings respectively. The native roster and web directory display the species. The portrait lookup uses the roster’s rated strength so Practice overrides never affect identity.
- All 163 native tests and seven web tests passed, along with native and web type checking and lint for the touched code. Regenerated all 100 thumbnails, checked that each is distinct at 32 pixels, and reviewed them by band. Physical iPhone rendering and the updated web UI in a live browser remain unverified.

## Bitcoin support destination

- Verified the supplied mainnet Bech32 address checksum and independently decoded the locally generated PNG using Apple Vision. The decoded Bitcoin URI matched the supplied address exactly.
- All 164 native tests passed, including copying the configured address when native display is enabled. The production native flag remains off pending confirmation of App Store eligibility. The website build and seven web tests passed. Headless Chrome loaded the compiled donation page from disk at desktop and phone widths and passed QR visibility, clipboard, overflow, and automated accessibility checks.

## About the developer

- Settings → About and privacy introduces Baseem and opens his LinkedIn and Cyclebyte links. All 165 native tests, native type checking, and scoped lint passed.
- The homepage developer section and footer shortcut passed browser checks at phone and desktop widths, including both link destinations and an automated accessibility scan. The web production build, lint, and seven web unit and integration tests passed.

## Individual opponent scouting

- Verified 100 unique scouting titles, tendency descriptions, and counterplay tips. Tags preserve the existing measured scouting categories. These editorial reports leave policy coefficients, ratings, and saved opponent IDs intact. Some opponents share tendencies, and their copy makes no claim that every policy is recognizably different in live play.
- All 166 native tests, native type checking, and scoped lint passed. The isolated web production build, lint, and seven web tests passed. From the built directory, headless Chromium found and opened Amber Wick, Sedge Shore, Bay Oriel, and Ridge Cormorant at mobile width and verified their separate reports and tips.

## App Store release candidate preparation

- The Settings tests were exercised before and after implementation. The two new About policy tests initially failed for the missing action. After the change, all 169 tests in 27 suites passed. They include public policy and support targets, the offline link-error path, and the default native contribution controls staying hidden. Native TypeScript and scoped lint passed. Full lint reported four existing inline-style warnings in `PlayerInsightsScreen.tsx` and no errors.
- All 13 pinned Python replay, profile-fit and calibration tests passed. The macOS Open Sage wrapper smoke test passed checker evaluation, score-aware cube evaluation, missing assets and invalid input. This was a host smoke test with synthetic positions.
- Parsed the two native target configurations and checked that iPhone device family is the only target-build-setting change from the local signing baseline. The target has a 15.1 minimum, the app plist declares portrait, the archive action uses Release, and all affected property lists passed `plutil`. The 1024 × 1024 app icon has no alpha. No iOS build, signing, archive, TestFlight or new device run was performed during this pass.
- Azure control-plane inspection found no Application Insights resource in the Matchroom group, no Diagnostic Settings exports on the site resource and no app settings. Azure reports `matchroom.cyclebyte.dev` ready. The requested `matchroom.cyclebyte.com` returned NXDOMAIN. The website includes a verified public GitHub Issues route for general support. A developer-designated public support email remains open.
- Release website commit `21c91cb` passed the runner lint, seven tests, static export and Azure deployment. Public checks returned HTTP 200 on both release pages, the game, technology, sitemap, worker, notices and WebAssembly. The public offline manifest matched the runner's release `fa4258498bd38030`. Both browser suites recorded passing runs on the tested export, with focused release coverage in [Web validation](web/VALIDATION.md). [Deployment run](https://github.com/ba5eem/backgammon/actions/runs/46402607389)
