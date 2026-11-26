# Backgammon Phase 1

An iOS proof of concept for the Matchroom MVP. The screen exercises the Open Sage mobile C API from a React Native TurboModule. It loads its models and bearoff database from an app resource bundle and evaluates on a serial native queue. This project is the benchmark increment.

## Set up the proof of concept

Use full Xcode with the iOS Simulator runtime, a Node 24 release supported by React Native 0.88.1, Python 3.12 or later, and Bundler. A paired iPhone is needed for later hardware validation.

```sh
npm ci
python3 scripts/prepare_sage.py
bundle install
cd ios
bundle exec pod install
open Backgammon.xcworkspace
```

The preparation script downloads the pinned, hash-checked Open Sage source and creates the offline asset bundle. It also accepts an existing source archive with `--archive`. No Arkadium files are required for this benchmark.

In Xcode, select an iPhone simulator. Set **Product > Scheme > Edit Scheme > Run > Build Configuration** to **Release**. Run the app and tap **Run benchmark**. Release loads its packaged JavaScript without Metro. Record the first response and each row's p50, p95, and timeout count as simulator results.

For later hardware validation, sign and install the Release app on an iPhone. Stop the debugger, enable Airplane Mode with Wi-Fi off, and relaunch from the Home Screen. Repeat under sustained use. The current native API supports 1- and 2-ply and caps requests at one second. The benchmark displays censored percentiles and continues when a sample times out.

## Verify locally

```sh
npm test -- --runInBand
npm run typecheck
npm run lint
scripts/test_sage_macos.sh
```

The macOS smoke script also needs CMake and Apple Command Line Tools. If CMake is outside PATH, set CMAKE to its executable path. The script compiles the pinned mobile engine and exercises the app's actual native wrapper with the same synthetic positions as the benchmark. The host test and iOS device run are distinct checks.

## Open Sage notices

Open Sage by Mark Higgins is used under the Mozilla Public License 2.0. The exact corresponding upstream source, model weights, and bearoff data are available in the [Open Sage 2.1.20261122 source distribution](https://pypi.org/project/bgsage/2.1.20261122/#files). The preparation script bundles the license with the model assets.
