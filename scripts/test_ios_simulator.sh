#!/bin/bash
set -euo pipefail

device="${1:?Usage: test_ios_simulator.sh SIMULATOR_UDID RELEASE_APP_PATH RESULT_PATH}"
app="${2:?Provide a built Matchroom simulator .app}"
result="${3:?Provide a new .xcresult path}"
root="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d "${TMPDIR:-/tmp}/matchroom-smoke.XXXXXX")"

cp "$root/tests/ios/MatchroomSmoke.swift" "$work/"
ruby - "$work" <<'RUBY'
require 'xcodeproj'
root = ARGV.fetch(0)
project = Xcodeproj::Project.new(File.join(root, 'MatchroomSmoke.xcodeproj'))
target = project.new_target(:ui_test_bundle, 'MatchroomSmoke', :ios, '17.0')
target.add_file_references([project.main_group.new_file('MatchroomSmoke.swift')])
target.build_configurations.each do |config|
  config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.cyclebyte.matchroom-smoke'
  config.build_settings['GENERATE_INFOPLIST_FILE'] = 'YES'
  config.build_settings['SWIFT_VERSION'] = '5.0'
  config.build_settings['TARGETED_DEVICE_FAMILY'] = '1'
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_test_target(target)
scheme.save_as(project.path, 'MatchroomSmoke', true)
RUBY

xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$app"
xcodebuild -project "$work/MatchroomSmoke.xcodeproj" -scheme MatchroomSmoke \
  -destination "id=$device" -derivedDataPath "$work/build" \
  -parallel-testing-enabled NO -only-testing:MatchroomSmoke/MatchroomSmoke -resultBundlePath "$result" CODE_SIGNING_ALLOWED=NO test
