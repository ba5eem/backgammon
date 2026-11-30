# Matchroom release checklist

Version 1.0 · iPhone · Portrait · iOS 15.1 minimum

## Repository and website

- [x] Configure the native target for iPhone in Debug and Release. Preserve existing signing settings.
- [x] Add native About links for the policy, help and third-party credits. Exercise link failures and verify the default Support screen has no contribution controls.
- [x] Verify production privacy and support links, static export, mobile layout and offline regression tests.
- [ ] Record the support email once the developer designates a mailbox for public support and privacy requests.
- [x] Prepare the attribution, metadata, screenshot capture and compliance materials linked below.

Azure published offline release `fa4258498bd38030` through the existing GitHub Actions pipeline. The public pages returned HTTPS 200 without sign-in and their canonical URLs and sitemap used the existing `.dev` production domain. [Privacy Policy](https://matchroom.cyclebyte.dev/privacy) · [Support](https://matchroom.cyclebyte.dev/support) · [Deployment run](https://github.com/ba5eem/backgammon/actions/runs/46402607389)

## Before App Review

- [ ] Check Apple Developer Program membership and agreements in the account. Create or confirm the App Store Connect record using the intended existing bundle identifier.
- [ ] Create and validate a distribution archive. Generate the archive privacy report and check the included SDK declarations, capabilities and package size.
- [ ] Upload to App Store Connect and install the exact build through internal TestFlight. Complete the acceptance pass below.
- [ ] Capture current iPhone screenshots. Complete store metadata, App Privacy, age rating, export compliance, pricing, availability and private review contact.
- [ ] Select the tested build and send it to App Review. Use manual release if publication should wait for a separate decision.

## Archive and test

1. Check Membership Details in the Apple Developer account. In App Store Connect, check access to the team and its agreements. The owner handles any membership or agreement action.
2. Open `ios/Backgammon.xcworkspace`. Use the `Backgammon` scheme and inspect the Backgammon target’s Signing & Capabilities settings. Select the enrolled distribution team, confirm the registered bundle ID against the App Store Connect record, and use an unused build number. If the build number changes, update the About version in `src/ui/preferences/supportConfig.ts` as well.
3. In Edit Scheme, set Run to Release for a development-signed physical smoke test. Select your iPhone and run once. For the distribution archive, select **Any iOS Device (arm64)** and choose **Product → Archive**. The scheme’s Archive action uses Release.
4. In **Window → Organizer → Archives**, select the archive and use **Validate App**. From its context menu choose **Generate Privacy Report**. Check that the final archive includes the game bundle, Open Sage assets, app privacy manifest and notices. Fix validation findings before uploading.
5. Choose **Distribute App → TestFlight & App Store** and upload. In App Store Connect, wait for processing, finish the export compliance declaration if prompted, then add yourself to an internal TestFlight group for that build.
6. Install or update through TestFlight. Back up any existing Career save before intentional deletion or reinstall. Confirm the displayed version and build match the uploaded candidate.
7. Turn on Airplane Mode and turn Wi-Fi off. Cold-launch the app. Start and resume Career and Practice after force-quit. Finish a short match, review and replay it, and confirm that the engine and local data still work. Check a blocked move, Undo, AI dice and checker animation, cube accept/pass, and stable board and controls. Toggle light/dark and Reduce Motion. Check VoiceOver and larger text on the main paths. Return online and open both About links. Verify the final camera-roll captures show the current app.
8. Copy the verified listing fields into App Store Connect, upload screenshots, set the app to Free and select territories. Choose the exact build that passed TestFlight, then use **Add for Review → Submit for Review** when you are ready.

## Materials

- [App Store Connect fields and review notes](app-store.md)
- [iPhone screenshots and capture steps](screenshots.md)
- [Privacy policy maintenance](privacy.md)
- [Compliance review](compliance.md)
- [Automated and device evidence](../../VALIDATION.md)

[Apple distribution workflow](https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases) · [Apple submission steps](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/)
