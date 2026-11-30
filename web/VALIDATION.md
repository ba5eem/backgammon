# Matchroom web implementation and validation

The web product is a separate Next.js App Router application. The marketing pages are prerendered. The play route runs locally in the browser. The server supplies files, route HTML and a health check. Hosting requires neither accounts nor server-side game storage.

## Requirements trace

| Area | Implementation and evidence |
| --- | --- |
| Homepage and native showcase | The homepage uses an optimized capture from the existing iPhone simulator build and real native Career, Training and review captures. The route contains no initial engine or full-roster requests. |
| Opponent directory | The shared roster provides all 100 names, portraits, ratings, styles, biographies and quotes. Search, five preset-strength filters, progressive loading and challenge links use the same IDs as gameplay. |
| Technology | The pipeline distinguishes deterministic rules, Open Sage evaluation, calibrated strength and fitted style weights. The interactive lab uses real checker and cube results, a selectable board position and depth, and the shared policy with a fixed comparison draw. |
| Engineering case study | The page cites pinned Open Sage resources, the Arkadium dataset card and the recorded native and desktop calibration methodology. Mobile-device, simulator and desktop evidence have separate labels. |
| Shared gameplay | Web imports native TypeScript rules, direct multi-die moves, match state, dice, cube, rating, opponent pace, opponent policy, match journals and validated backup code. A Next.js build alias substitutes the native engine ABI module on web. |
| Web game | Practice supports the full roster and baseline Open Sage, adjustable strength, 1/3/5/7-point matches and physical roll entry. Rated Career uses the fixed five-point format. The board supports touch and keyboard activation, desktop dragging, legal destinations, undo, sequential AI movement, configurable pace, auto-roll outside cube decisions and assisted Practice finish. |
| Local progression | Separate IndexedDB Career and Practice slots, match history and replay, rating trends, career milestones, checker and cube review, file transfer and confirmed Career reset. The storage adapter uses a compare-and-write transaction to prevent silent cross-tab lost updates. |
| PWA | Standalone manifest, sized and maskable icons, local offline setup, release-scoped asset caching and background updates that wait for older controlled windows to close. Test code checks failed install recovery and version isolation. |
| Privacy and deployment | Same-origin resources, CSP, permissions restrictions, prerendered privacy and support routes with public Azure rewrites, and a non-root standalone Docker recipe with a health check. Production release route verification is tracked in the repository release checklist. |
| iOS isolation | The only root tooling changes exclude the separate web workspace from native Metro, Jest, TypeScript and ESLint. The existing native app, engine binary and signing configuration stay in the native project. |

Browser code shares the native engine's pinned model weights, bear-off data and evaluator ABI. WebAssembly changes one hash accumulator to an explicit 64-bit type. The native source remains as supplied by Open Sage. See [engine build and licensing](engine/README.md) and the [public distribution notices](public/engine/NOTICE.txt).

Arkadium Inc. publishes the *Arkadium Backgammon Dataset: Human Gameplay with Board Screenshots* under CC BY 4.0. The public source uses Hugging Face's automatic account access gate and shows no custom access prompt or fields. The historical access screen for the supplied archive remains independently unverified. The browser contains fitted coefficients and fictional profile metadata. Original gameplay archives and screenshots are excluded. The homepage, Technology page and playable app credit the source and license. The offline game also caches the distribution notices. [Arkadium dataset card](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Platform coverage

| Capability | Web coverage |
| --- | --- |
| Play against AI, Career and Practice | Shared rules, 100 profiles and the baseline Open Sage engine. Rated Career makes the full roster selectable. |
| Saves, backup and review | IndexedDB replaces SQLite. The versioned Career and Practice backup format is reused. Progress travels through a player-selected file. |
| Player input and appearance | Touch and keyboard button activation, desktop drag, board finishes, opponent pace, auto-roll and system reduced motion. |
| Native extensions | Dedicated tournament, training-drill and position editor interfaces, same-device pass-and-play, player-photo customization, additional board finishes, native audio and haptics are iOS-only in this release. Backups can preserve tournament records for later iOS restore. |
| Device installation | Browser automation can check manifest, local storage, worker and offline reload. Physical iOS Safari Add to Home Screen, Android Chrome installation, and installed-window safe areas require device checks. |

## Local operation

Build, run, test and deployment instructions are in [the web README](README.md). On iPhone, installation uses Safari's Share menu, Add to Home Screen and Open as Web App. [Apple's installation guide](https://support.apple.com/en-my/guide/iphone/iphea86e5236/27/ios/27)

## Automated acceptance

- Web production build, ESLint, strict TypeScript and seven automated unit and integration cases passed. Engine fixtures exercised 1-ply and 2-ply in Node WebAssembly. The service-worker unit tests exercised version activation and failed download cleanup.
- Chromium 158 and Playwright WebKit 27.2 each passed 17 browser checks on the production server at desktop, tablet and phone sizes. The phone viewport was checked in portrait and landscape. Tests covered a real completed match after reload, post-match analysis from History after a new match began, opening dice and sequential AI flights, in-view controls, bounded checker stacks, drag and undo, Career reset and file restore, and offline play after opting in during an active match.
- Native Jest passed 152 tests across 26 suites. Native TypeScript and an unsigned iOS Simulator Release build passed. The shared analysis API gained an optional retry flag. Existing native callers keep the same behavior. Simulator compilation does not establish physical installation or hardware behavior.
- npm audit reported zero vulnerabilities for the locked web dependencies in the advisory registry at the time of the run.
- A clean copy of the files used by the Docker build compiled on macOS. Its standalone server returned the expected health response and offline manifest and emitted the configured public canonical URL. Building and running the Linux image itself remains a deployment check because Docker was unavailable on the host.

## Browser performance

Measurements use a production standalone server on loopback, headless Chrome 158 on Apple Silicon, and no remote inference. These measurements are local test results. Public network and device performance will vary.

| Metric | Observed |
| --- | ---: |
| Initial homepage JavaScript transfer, seven resources including headers | 144,595 bytes |
| Engine requests during the initial homepage load | 0 |
| Engine data, module and WASM package | 13,441,990 bytes |
| Cold worker initialization, two local runs | 169.5–250.3 ms |
| Opening 3–1 at 2-ply, median, eight samples per run | 0.90–1.40 ms |
| Opening 3–1 at 2-ply, nearest-rank sample p95 | 62.70–111.00 ms |
| Contact 6–6 at 2-ply, median | 0.20–0.30 ms |
| Race cube at 2-ply, median | 1.00–3.00 ms |

The first evaluation can fill engine caches. The medians measure repeated evaluations of the same positions and do not represent uncached full-match search. The technology lab reproduces the fixture evaluations and reports round-trip times separately.

### Lighthouse mobile lab

Lighthouse 13.6.0 used its default mobile simulation against the production loopback server. The scores are from a lab run per route.

| Route | Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 96 | 100 | 100 | 100 | 2.71 s | 0 | 44 ms |
| `/opponents` | 100 | 100 | 100 | 100 | 1.06 s | 0 | 19 ms |
| `/technology` | 100 | 100 | 100 | 100 | 0.91 s | 0 | 65 ms |
| `/engineering` | 100 | 100 | 100 | 100 | 0.91 s | 0 | 28 ms |

The homepage was above the 2.5 s lab LCP target. Total blocking time is a lab metric. Field INP and real-user Core Web Vitals require production traffic.

### Homepage and accessibility follow-up

The homepage gives the Arkadium human match data and Hugging Face attribution first-screen placement. The iPhone download control links to listing status until a real App Store URL is configured. A disclosure opens the actual Engine Lab on the homepage. The held-out checker-choice chart uses the phase 3 measurements. The lab timing bars use the visitor’s measured run values.

The accessibility route explains keyboard play, Safari’s Option-Tab behavior, reduced motion, and labeled board controls. Browser scans exercise the homepage, technology, engineering, opponents, accessibility and game setup routes. Keyboard tests verify that the marketing and game skip links transfer focus. These checks are automated and do not establish full screen-reader coverage.

The refreshed production build passed 19 Chromium checks across desktop, phone and tablet profiles and seven targeted WebKit checks. Production compilation, linting, strict TypeScript and seven web unit and integration tests also passed.

### Build retrospective and perspective hero

The retrospective reports the main Codex project thread from the first brief on November 25 to homepage refresh commit `2eb050c` on November 29, 2026. The count of 49 includes human prompts, approvals, and attachment or voice feedback. It excludes 14 generated environment messages and one automated transcript tail. Recorded time is the union of 45 main-thread turn windows, with the last window clipped at the commit. It totaled 20,783 seconds, displayed as 5h 46m. This excludes between-turn downtime and avoids double-counting overlapping work. The records cannot separate waiting within a turn or measure independent device testing.

The homepage hero reuses the browser board with a legal 3–1 opening position. The last checker plays a short CSS move under the normal motion preference. Reduced motion presents the finished position. Footer links use the four public destinations supplied by Baseem.

The refreshed production build passed 12 Chromium site checks across desktop, phone and tablet profiles. The new story and motion tests also passed in WebKit. Visual checks captured both ends of the opening checker move and the reduced-motion position.

### iPhone homepage and fair play

The homepage presents the iPhone app’s free, offline design and its lack of ads, in-app purchases, subscriptions, accounts and tracking. A full-width graphite stage uses a genuine iPhone simulator capture. The fair-play section explains the shared dice source, Dice Statistics, match replay, Practice controls, local saves, export and reset. The opening animation runs when its figure enters view and shows the final position under reduced motion.

The production build, lint, strict TypeScript and seven unit and integration tests passed. Chromium passed 12 site checks across desktop, phone and tablet, including the accessibility scan and the updated homepage journey. Two targeted WebKit checks passed for the homepage and reduced-motion preview.

### Player Insights

The shared Insights model reads existing match results, journals and decision reviews. It analyzes up to ten recent eligible completed matches per mode, uses one evaluator version per sample and excludes manual dice and automated play. It compares equal match windows only when both have enough decisions. Style observations count optional legal choices in up to 18 reviewed contact positions. A recurring focus needs mistakes in more than one match. The on-device rating history remains distinct from estimated decision quality.

iPhone Insights opens from Home and Stats. Background reviews populate the analysis after matches finish, and recommended lessons open existing offline Training drills. Browser Insights refreshes as review data is saved and can analyze the next completed match on demand. Browser guidance includes lesson prompts and an example board when a recurring mistake has enough evidence.

The production build, strict TypeScript, lint and all seven web unit and integration tests passed. Chromium passed eight applicable gameplay checks, including the completed Practice match becoming visible in Insights after a saved review, offline play, and desktop, phone and tablet layout checks. Ten desktop-only scenarios were skipped on narrower profiles as configured.

The completed-match Insights flow also passed in desktop WebKit.

### Board-first homepage and technology credits

The homepage opens with the shared board rendering a legal 3–1 opening, an angled view, pip dice, and one checker animation. Reduced motion shows the final position. Browser play and the Engine Lab are the hero actions. The App Store announcement stays in the iPhone section, and fair play and privacy remain on the homepage. Built with credits the actual web, iPhone, game, and testing stack beside Codex and Superpowers.

The production build, lint, and seven web unit and integration tests passed. The built homepage was checked from disk in Chromium at desktop, phone, and tablet widths, including reduced motion and an automated desktop accessibility scan. No web server was started.

### Production copy

The portfolio link opens its destination directly. The iPhone section shows the App Store action only when a valid listing URL is configured. An isolated standalone production build passed lint and all seven web tests. Checked the rendered homepage, canonical URL, sitemap, and absence of placeholders with a test production origin. The existing local server was left running.

### Opponent scouting dialog and local preview

Port 3100 was serving an older standalone build with the former descriptions and no individual counterplay tips. The rebuilt directory uses a native browser modal so opening a report does not reflow the cards. Chromium checked the three reported profiles and a fourth at phone and desktop widths, including card geometry, scroll position, keyboard dismissal, focus return, and automated accessibility. Production build, lint, and seven web tests passed. Installed the verified output in the main web folder after port 3100 became idle.

### November 30 retrospective and size snapshot

Through the completed opponent-directory fix (`9f9a196`), the main project chat recorded 72 human prompts and replies after excluding 18 generated environment messages and one automated transcript tail. The union of 66 recorded turns was 25,027 seconds, rounded to 6h 57m. The updated values passed lint, seven web tests, and an isolated production build. Verified the rendered values on the restarted local server.

The existing November 28 device Release bundle from Xcode was 35,658,984 bytes uncompressed and 15,151,186 bytes when zipped locally. This is a local estimate, separate from the device-specific App Store download. The prepared standalone web folder was 64,630,631 bytes. A fresh loopback Chromium load at both 390px and 1440px transferred 182,452 bytes including the HTML and headers, with zero engine requests. The opt-in offline web cache contained 14,750,372 bytes of files, including 13,441,990 bytes of engine assets. Sizes use decimal MB when shown to users.

### Azure Static Web Apps export

Validated the existing standalone build and the new static export locally. The Azure package checked every offline asset and emitted the hosting rewrites, security headers, and engine MIME types. A temporary loopback static host using the generated rules passed Chromium checks for direct routes, an opponent challenge, service-worker installation, and resuming a saved match with an actual AI move offline. The seven web tests and ESLint passed. Parsed the GitHub Actions file and verified the upload inputs against `web/out`. A GitHub runner and public Azure deployment remain to be verified using the owner's repository and Azure resource.

The first GitHub Actions run passed its build and failed during Azure configuration validation. Azure treated the slash and no-slash versions of each route as duplicates. The export now emits a single rule per route, and the workflow uses only inputs supported by the action revision GitHub ran. A fresh export, normalized-route uniqueness check, lint, and all seven web tests passed locally.

### Release privacy, support and credits

The Azure build prerenders `/privacy` and `/support` with HTTP 200 rewrites, canonical URLs and sitemap entries. Both routes use the existing site navigation. The support page links to the publicly accessible GitHub issue tracker and tells visitors that reports are public. A developer-designated email is outstanding.

Chromium and WebKit each passed nine focused checks on the static export, including direct page loads on desktop, phone and tablet profiles, support and privacy navigation, a desktop axe A/AA scan, keyboard skip links and an offline reload of the game with dataset credits and cached notices. Both new pages were reviewed in phone-width browser screenshots. The production URL checks are tracked in the repository release checklist.

GitHub Actions passed lint, seven tests, static export and the existing Azure deploy job. Public verification on `matchroom.cyclebyte.dev` confirmed HTTPS 200, the new canonical URLs, sitemap entries, both notice files, the browser worker and the correct WebAssembly response type. The online offline-manifest ID `fa4258498bd38030` matched the deployment job. [Deployment run](https://github.com/ba5eem/backgammon/actions/runs/46402607389)
