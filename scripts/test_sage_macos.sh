#!/bin/bash
set -euo pipefail
project_root="$(cd "$(dirname "$0")/.." && pwd)"
engine="$project_root/ios/Engine"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

"${CMAKE:-cmake}" -S "$engine/vendor/mobile" -B "$scratch/build" -DCMAKE_BUILD_TYPE=Release
"${CMAKE:-cmake}" --build "$scratch/build" --parallel 4
clang++ -std=c++17 -fobjc-arc -framework Foundation -I "$engine/vendor/cpp/include" \
  "$project_root/tests/SageEngineSmoke.mm" "$engine/SageEngine.mm" \
  -L "$scratch/build" -lbgsage_mobile -Wl,-rpath,"$scratch/build" -o "$scratch/smoke"
"$scratch/smoke" "$engine/assets" "$project_root/src/engine/fixtures.json"
