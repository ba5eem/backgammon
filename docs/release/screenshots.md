# Matchroom iPhone App Store screenshots

Capture the seven frames below on the selected release revision. The existing [visual review](../evidence/release/README.md) contains QA references. Its iPhone 18 Pro Max files are 580 × 1260 and its iPhone 17e files are 582 × 1260. Some are synthetic QA states or show an earlier layout. Retain them as evidence and use fresh full-resolution images for upload.

## Apple upload requirements

Apple’s required-device summary calls for at least one **iPhone with Dynamic Island (medium display)** screenshot. Its size table also requires the large Face ID set when there are no large Dynamic Island screenshots. Prepare the seven-shot large Dynamic Island sequence and one explicit medium Dynamic Island screenshot from the TestFlight iPhone 15 Pro to cover both entries. App Store Connect can scale high-resolution assets for display sizes without custom uploads. [Apple screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications).

| App Store Connect display | Accepted portrait dimensions, width × height | Matchroom use |
| --- | --- | --- |
| Dynamic Island, large | 1260 × 2736, 1290 × 2796, 1320 × 2868 | Seven-shot sequence. Use 1320 × 2868 from iPhone 18 Pro Max, 17 Pro Max or 16 Pro Max. |
| Face ID, large | 1284 × 2778, 1242 × 2688 | Required fallback if the large Dynamic Island set is absent. |
| Dynamic Island, medium | 1179 × 2556, 1206 × 2622 | Apple lists at least one as required. Use the iPhone 15 Pro original at 1179 × 2556. |
| Face ID, medium | 1170 × 2532, 1125 × 2436, 1080 × 2340 | Optional. iPhone 17e is useful for small-screen acceptance. |
| Home Button, large | 1242 × 2208 | Optional. |
| Home Button, medium | 750 × 1334 | Optional. |
| Home Button, 4-inch | 640 × 1096 without status bar, 640 × 1136 with status bar | Legacy. |
| Home Button, 3.5-inch | 640 × 920 without status bar, 640 × 960 with status bar | Legacy. |

Upload one to ten images per display size in JPG, JPEG or PNG without an alpha channel or transparency. The intended iPhone-family build uses the iPhone set. Verify the actual device family after upload. An iPhone app can still run in iPad compatibility mode. Apple's current guide additionally publishes iPhone Duo outer (1398 × 2034) and inner (2007 × 2853) portrait dimensions and calls for Duo screenshots starting April 2027 for apps using the iOS 27.1 SDK or later. Recheck the guide if submission moves into that window. [Screenshot requirements](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications), [review guidelines §2.4.1](https://developer.apple.com/app-store/review/guidelines/#hardware-compatibility).

## Sequence and layout

| File | Optional caption | Screen and capture point |
| --- | --- | --- |
| `01-live-play.jpg` | Classic backgammon. Smart opponents. | **Home → Quick Match → Start career match**. Roll the opening or next dice and wait for a stable player turn. Show the whole board, both scores, checkers, dice, cube and action dock. The [Ivory board](../evidence/release/iphone-18-pro-max-game-ivory-light.png) shows the framing. |
| `02-career.jpg` | Make every match count. | **Home** after several feeder Career matches. Frame **Career progress** and the nearby **Play a match** section with current rating, peak and record. Retain actual values from the capture device. See the [Career reference](../evidence/release/iphone-17e-career-light.png). |
| `03-opponents.jpg` | Meet 100 fictional rivals. | **Opponents → All 100 opponents**. Clear search and filters, then show the roster header and several rows with distinct portraits and styles. See the [opponent list reference](../evidence/release/iphone-17e-opponents.png). |
| `04-practice.jpg` | Set the pace in Practice. | **Opponents → select a rival → Practice**. Scroll to the **Match length** and **Difficulty** controls. Select **1 point**, change difficulty once, and keep both controls and **Start practice match** visible if they fit. |
| `05-match-analysis.jpg` | See what the engine saw. | **History → completed match** or **Review match** immediately after a result. Wait for analysis, then frame **Your decision** and **Engine preference** with the reviewed position when available. Pick a recorded match with actual checker or cube decisions. See the [match review reference](../evidence/release/iphone-18-pro-max-rated-review.png). |
| `06-stats-rating.jpg` | Follow your rating over time. | **Stats** after several genuine five-point finishes. Frame the rating trend, Current, Peak and as much of the rated record as fits. See the [statistics reference](../evidence/release/iphone-17e-stats.png). |
| `07-offline.jpg` | Play and review offline. | On the release build with network access off, **Home → Resume Career** or **Resume Practice**. Play through the AI response and capture a different board position from frame 01. On a physical iPhone, keep the genuine Airplane Mode glyph visible when it appears. The [resume reference](../evidence/release/iphone-18-pro-max-career-restored.png) illustrates the app state only. |

Use the seven full-bleed captures for the upload-ready template. In a 1320 × 2868 artboard the capture occupies the entire canvas, with the UI and system status bar intact. A captioned variation can use the same artboard, a 330 px solid navy header (`#102538`), left-aligned white semibold text at 62 px with 72 px horizontal margins, and the unaltered portrait screen scaled proportionally to the remaining 2538 px height, centered over the same background. Recompose for other dimensions by scaling the template proportionally. Shorten any caption that wraps beyond two lines. Keep the graphics outside the app UI and export opaque sRGB JPEG or PNG. Review each frame at App Store thumbnail size and switch to the full-bleed template if the label or app controls become hard to read. Apple allows overlays that preserve a truthful depiction of the app in use. [Product page guidance](https://developer.apple.com/app-store/product-page/), [review guidelines §2.3.3](https://developer.apple.com/app-store/review/guidelines/#accurate-metadata).

## Capture on the release revision

The steps below are for the Account Holder. These commands start a Simulator and build the application. Run them from the repo root in a Terminal session with the upload-capable Xcode installation selected. See [project setup](../../README.md) if Node, Open Sage or Pods need preparation.

1. In Xcode install a compatible iOS Simulator runtime and create a clean **iPhone 18 Pro Max**, **17 Pro Max** or **16 Pro Max** in **Window → Devices and Simulators → Simulators**. Use a separate simulator to keep capture data isolated. Find its UDID:

   ```sh
   xcrun simctl list devices available
   ```

2. Substitute the actual UDID, then build and run **Release** with the same source revision as the distribution archive. Simulator code signing is disabled. Pick the same model for all seven shots.

   ```sh
   export MATCHROOM_SIMULATOR='PASTE-IPHONE-SIMULATOR-UDID'
   export MATCHROOM_DERIVED="$PWD/DerivedData/MatchroomAppStore"
   export MATCHROOM_SCREENSHOTS="$PWD/docs/release/screenshots/en-US/iphone-large"
   export MATCHROOM_MEDIUM_SCREENSHOTS="$PWD/docs/release/screenshots/en-US/iphone-medium"

   xcrun simctl bootstatus "$MATCHROOM_SIMULATOR" -b

   xcodebuild -workspace ios/Backgammon.xcworkspace -scheme Backgammon \
     -configuration Release -sdk iphonesimulator \
     -destination "id=$MATCHROOM_SIMULATOR" \
     -derivedDataPath "$MATCHROOM_DERIVED" CODE_SIGNING_ALLOWED=NO build

   xcrun simctl status_bar "$MATCHROOM_SIMULATOR" override \
     --time '9:41' --batteryState unplugged --batteryLevel 100
   xcrun simctl install "$MATCHROOM_SIMULATOR" \
     "$MATCHROOM_DERIVED/Build/Products/Release-iphonesimulator/Backgammon.app"
   xcrun simctl launch "$MATCHROOM_SIMULATOR" com.cyclebyte.backgammon
   open -a Simulator
   ```

3. Set the capture device to English (U.S.), portrait, and default text size. In **Settings → Appearance**, choose a consistent appearance and a legible board palette. Complete at least three genuine rated matches for the rating chart and one Practice match for review. Choose a neutral local name if you personalize the profile, and use the built-in player image. Use the [sequence](#sequence-and-layout) to navigate before running each corresponding command. The helper captures the current screen and exports at its original dimensions.

   ```sh
   scripts/app_store_screenshots.sh capture "$MATCHROOM_SIMULATOR" "$MATCHROOM_SCREENSHOTS/01-live-play.jpg"
   scripts/app_store_screenshots.sh capture "$MATCHROOM_SIMULATOR" "$MATCHROOM_SCREENSHOTS/02-career.jpg"
   scripts/app_store_screenshots.sh capture "$MATCHROOM_SIMULATOR" "$MATCHROOM_SCREENSHOTS/03-opponents.jpg"
   scripts/app_store_screenshots.sh capture "$MATCHROOM_SIMULATOR" "$MATCHROOM_SCREENSHOTS/04-practice.jpg"
   scripts/app_store_screenshots.sh capture "$MATCHROOM_SIMULATOR" "$MATCHROOM_SCREENSHOTS/05-match-analysis.jpg"
   scripts/app_store_screenshots.sh capture "$MATCHROOM_SIMULATOR" "$MATCHROOM_SCREENSHOTS/06-stats-rating.jpg"
   scripts/app_store_screenshots.sh capture "$MATCHROOM_SIMULATOR" "$MATCHROOM_SCREENSHOTS/07-offline.jpg"
   ```

   For frame 07 on Simulator, disconnect the Mac's Wi-Fi, Ethernet and other active internet connections first, then complete the offline play sequence. On the iPhone 15 Pro, install the exact TestFlight build. Turn on Airplane Mode, switch Wi-Fi off, relaunch, resume, and play through an AI response. Capture the full board and controls during a stable player turn with **Side + Volume Up**. Export the unmodified original from Photos, then import it as the explicit medium display screenshot. This shot serves as a lead gameplay image for that size and documents the offline experience:

   ```sh
   scripts/app_store_screenshots.sh import /path/to/exported-original.png "$MATCHROOM_MEDIUM_SCREENSHOTS/01-live-play-offline.jpg"
   ```

   For a complete custom medium sequence, repeat the seven-shot workflow using an iPhone 15 Pro simulator and its original 1179 × 2556 resolution. Retain a gameplay image first and remove any duplicate scene.

4. Validate the seven large files and the medium export. Check that all large images have the same dimensions and the iPhone 15 Pro original is 1179 × 2556. Review the board and controls at full size. Keep notifications, account details, diagnostics and personal saves out of the listing. If the game capture accidentally includes end-turn motion or a transient loading indicator, settle the same screen and rerun that file's command.

   ```sh
   scripts/app_store_screenshots.sh check "$MATCHROOM_SCREENSHOTS/"*.jpg "$MATCHROOM_MEDIUM_SCREENSHOTS/"*.jpg
   sips -g pixelWidth -g pixelHeight "$MATCHROOM_SCREENSHOTS/"*.jpg "$MATCHROOM_MEDIUM_SCREENSHOTS/"*.jpg
   shasum -a 256 "$MATCHROOM_SCREENSHOTS/"*.jpg "$MATCHROOM_MEDIUM_SCREENSHOTS/"*.jpg
   xcrun simctl status_bar "$MATCHROOM_SIMULATOR" clear
   ```

5. In App Store Connect open **Apps → Matchroom Backgammon → iOS 1.0 → Product Page Information → App Previews and Screenshots → iPhone**. Select English (U.S.) and open **View All Sizes in Media Manager**. Upload `01` through `07` in order to the large Dynamic Island well, then upload the iPhone 15 Pro original to the medium Dynamic Island well. Review how the assets are displayed in the other sizes. Save the version metadata and confirm each upload has processed. [Apple's upload steps](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-your-app-store-assets/).

The final large and medium screenshots are pending those captures. The repository screenshot references document prior visual work and the capture helper covers export and dimension checks.
