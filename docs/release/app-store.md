# Matchroom App Store Connect handoff

Prepared for manual entry. App Store Connect has not been edited. Use the existing iOS app record for the bundle ID if one exists. The Account Holder enters account details and confirms the declarations below against the final archive before submission.

## App record and App Information

| Field | Entry |
| --- | --- |
| Platform | iOS. The native target is intended for iPhone. |
| Name | Matchroom Backgammon |
| Subtitle | Offline play and analysis |
| Primary language | English (U.S.) |
| Bundle ID | `com.cyclebyte.backgammon` |
| SKU | `cyclebyte-matchroom-ios` if creating a new record. Retain the existing SKU if there is a record. |
| User access | Retain the existing app's access settings. For a new record, use the access scope the Account Holder wants for their team. |
| Primary category | Games |
| Games subcategories | Board first, Strategy second. |
| Secondary app category | Leave blank. Board and Strategy are both Games subcategories. |
| Content rights | Answer that the app contains or accesses third-party content and that you have the necessary rights, after the Account Holder confirms the license inventory and notices for the final archive. The derived roster credits Arkadium under CC BY 4.0. The bundled Open Sage engine and other dependencies have separate terms. Review the [native notices](../../ios/Backgammon/ThirdPartyNotices.txt) and [public credits](../../README.md). |
| License agreement | Standard Apple EULA, subject to the Account Holder's selection. |
| Made for Kids | No. The game is for a general audience. |
| Game Center | Leave unconfigured. Career ratings and ranks are local. |

The 20-character storefront name uses both the Matchroom brand and the name of the game. Check name availability on the existing record or during creation. The native display name is Backgammon. Apple allows 2–30 characters for the name and up to 30 for the subtitle. [App information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-compliance-information/), [new app record](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/), [category guidance](https://developer.apple.com/app-store/categories/).

## iOS version 1.0

| Field | Entry |
| --- | --- |
| Version | `1.0` |
| Build | `1` is the current project setting. Select the processed build that exactly matches the final TestFlight acceptance run. Increment the Xcode build number and synchronize the in-app version if a replacement upload is needed. |
| Copyright | `2026 [legal rights holder]`. Replace the bracketed value with the confirmed legal name of the person or entity that owns the app and confirm the year rights were obtained. Apple supplies the © symbol. |
| Support URL | `https://matchroom.cyclebyte.dev/support` |
| Privacy Policy URL | `https://matchroom.cyclebyte.dev/privacy` |
| Marketing URL | `https://matchroom.cyclebyte.dev/` |
| Privacy Choices URL | Optional. Leave blank unless the Account Holder supplies a dedicated page for requests and choices. |
| Screenshots | Upload the seven large portrait images and a medium Dynamic Island gameplay image as specified in [the screenshot handoff](screenshots.md). |
| App preview | Leave blank for launch. |
| App icon | Use the built-in [1024 × 1024 iOS app icon](../../ios/Backgammon/Images.xcassets/AppIcon.appiconset/Backgammon.png). Confirm it appears on the processed build. |
| Version release | Manually release this version after approval. |
| What's New | Apple leaves this field unavailable on an initial release. Retain the 1.0 release note below for the project changelog. |

The `.dev` hostname is the existing Matchroom production mapping. The requested `.com` hostname did not resolve during release preparation. Before saving the URLs in the listing, open each in a private browser window and confirm the pages load over HTTPS without sign-in and the support page presents working contact information. A public [project issue tracker](https://github.com/ba5eem/backgammon/issues) is available for non-sensitive bug reports and feature requests. Add a confirmed developer support email before submission. [Platform version fields and limits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/).

### Promotional Text

```text
Play rated backgammon against 100 fictional rivals, set your own challenge in Practice, and review your moves with an engine that runs offline.
```

### Description

```text
Matchroom brings classic backgammon to iPhone with an on-device AI engine and 100 fictional opponents. Read their scouting reports, discover distinct playing styles, and find a rival who matches your level or pushes you further.

Build your Career
Play rated five-point matches, follow your rating and rank over time, and keep track of wins, rivalries, milestones, and results against each opponent. Play offline tournaments against the roster.

Practice at your pace
Choose a one-, three-, five-, or seven-point match and adjust your AI opponent’s difficulty. Try focused Training positions and use hints in Practice. You can also play a friend on the same iPhone.

Learn from your matches
Browse your match history, replay recorded turns, and review checker plays and doubling decisions. Compare selected decisions with the engine’s suggestions and use Player Insights to spot patterns as reviewed matches accumulate.

Make the board your own
Choose a board theme, switch between light and dark appearance, and set the pace of the opponent’s moves. Career and Practice save separately so you can pick up either match where you left off.

Play and review matches offline. Your matches and progress are saved on your iPhone. No account, ads, in-app purchases, or tracking.
```

### Keywords

```text
checker,dice,doubling cube,bear off,bot,pass and play,tournament,match replay,daily challenge
```

### Initial release note

```text
Matchroom launches on iPhone with 100 fictional opponents, rated Career matches, adjustable Practice, local two-player play, and post-match analysis powered by an offline engine.
```

Apple's limits are 170 characters for promotional text, 4,000 characters each for the plain-text description and What's New, and 100 bytes for keywords. [Platform version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/), [product page guidance](https://developer.apple.com/app-store/product-page/).

The [roster](../../src/opponents/roster.ts) supplies 100 fictional profiles. [Opponent setup](../../src/ui/career/OpponentLibrary.tsx) supports fixed five-point rated matches and adjustable Practice. [Match review](../../src/ui/career/MatchInsights.tsx) and [Player Insights](../../src/ui/career/PlayerInsightsScreen.tsx) display available engine analysis and rating or decision trends. The [engine client](../../src/engine/EngineClient.ts) calls the bundled native module. Match history and replay depend on recorded actions, so older or incomplete sessions can show less detail.

## Age Rating

In **App Information → Age Rating**, answer the current questionnaire based on the app itself. Apple's calculated result varies by storefront and OS version. Accept the calculated rating unless the Account Holder has a higher contractual minimum or Apple classifies a feature differently. [Age-rating setup](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/), [content definitions and regional ratings](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/).

| Section / prompt | Recommended answer and basis |
| --- | --- |
| In-app controls → Parental Controls, Age Assurance | **No** for both. The app has no custom parent or age gates. |
| Capabilities → Unrestricted Web Access | **No**. Specific public support, policy and source links open the system browser. The app has no embedded general-purpose browser. |
| Capabilities → User-Generated Content, Messaging and Chat, Social Media, Shared Location, Advertising | **No** for each. Local player names and photos are private unless the player chooses to share via iOS. Fictional opponent dialogue is bundled. There is no public profile, messaging service, ad SDK or location-sharing feature. The social-media-under-13 follow-up is inapplicable. |
| Mature Themes → Profanity or Crude Humor, Horror or Fear Themes, Alcohol/Tobacco/Drug Use or References, Dating and Relationships | **None** or **No**, as the form presents them. The roster uses fictional portraits and short narrative flavor. |
| Medical or Wellness → Medical or Treatment Information, Health or Wellness Topics | **None** or **No**, as the form presents them. |
| Sexuality or Nudity → Mature or Suggestive Themes, Sexual Content or Nudity, Graphic Sexual Content and Nudity | **None**. Anvil's comic biography briefly mentions a fictional murder accusation against a machine. It contains no depiction or detailed treatment. The Account Holder should check the final roster text against Apple's mature-themes definition. |
| Violence → Cartoon or Fantasy Violence, Realistic Violence, Prolonged Graphic or Sadistic Realistic Violence, Guns or Other Weapons | **None**. Checker hits follow board-game rules. They do not depict violence. |
| Chance-Based Activities → Gambling | **No**. There are no real-money wagers, transferable stakes or cash prizes. |
| Chance-Based Activities → Simulated Gambling | **None**. The dice govern checker moves. The doubling cube changes game points under ordinary backgammon rules. Points and ratings have no spendable balance, exchange value or withdrawal. |
| Chance-Based Activities → Contests | **None**. Career tournaments and daily challenges are single-player events against bundled fictional AI. Pass-and-play is a stand-alone match between two players on one device. There are no events for users to compete with one another for rankings, rewards or goals. |
| Chance-Based Activities → Loot Boxes | **No**. There are no randomized reward packs or paid items. |
| Rating overrides / Kids category | **No override** as the default. **Made for Kids** remains off. |

With these answers, expect a general 4+ baseline where Apple's standard classifications apply. App Store Connect determines the submitted result. [Age rating values](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/).

## App Privacy

In **App Privacy → Get Started**, provisionally select **No, we do not collect data from this app**. For any separate tracking prompt answer **No**. The manifest lists no collection or tracking, and the game uses local storage and an on-device engine. The native app does not send analytics, ads, identifiers, games, photos or crash reports to a publisher or SDK server. The label applies to the iPhone build. Browser visits to external pages are covered by the public website policy. [Apple's collection and tracking definitions](https://developer.apple.com/app-store/app-privacy-details/), [manage App Privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/), [native manifest](../../ios/Backgammon/PrivacyInfo.xcprivacy).

| Prompt or follow-up | Recommendation |
| --- | --- |
| Does the app or a third-party partner collect any data? | **No** for the current native build and operating practices described here. |
| Which data types are collected? | None. Local preferences, player picture, matches, rating, statistics and analysis are stored on device. |
| Is any collected data linked to identity or used to track users? | No tracking. Data-use and identity-linkage questions are inapplicable if no data is collected. No ATT prompt is needed. |
| What about export, feedback and backup? | Export uses the system share sheet. A player can preview written feedback and opt into including device-local diagnostics before choosing where to share. iOS manages any OS backup using the player's settings. |
| What about external URLs? | A player chooses to open a specific page in the browser. The hosted site and other destinations handle their requests under their respective privacy policies. |

Owner confirmation before clicking **Publish** in App Privacy:

- Review the final Xcode archive's aggregated privacy report and SDK manifests. Confirm no product analytics, crash collection, support telemetry, tracking, or SDK collection was enabled in the shipping configuration or account workflow.
- If a developer-directed feedback address is added to the native app, review Apple's disclosure criteria against what the publisher actually receives and retains. Optional disclosure has several conditions, including affirmative choice and prominent identification on the submission form. If the new flow collects data under Apple's definition and fails any condition, select **Yes** and disclose the applicable types and uses, such as Email Address, Customer Support, or the diagnostics types actually received. Keep the tracking answer separate. [Optional disclosure](https://developer.apple.com/app-store/app-privacy-details/#data-collection).

## Export compliance

Use these answers after checking the archive's linked dependencies and actual release networking. The app uses local SQLite, a bundled engine, and system functionality for external links, Files and sharing. Static source shows no application-provided cryptographic implementation or encrypted data store. System-handled HTTPS is the relevant encryption case. [Apple export overview](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/), [declaration guidance](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations), [documentation table](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/).

| Prompt | Recommendation after final verification |
| --- | --- |
| Does the app use or incorporate encryption? | If the question explicitly includes algorithms supplied by the OS, **Yes, only encryption supplied by Apple's operating system**. For an algorithm-choice screen restricted to proprietary algorithms and standard algorithms implemented outside or in addition to Apple's OS, choose **None of the algorithms mentioned**. |
| Does it use non-exempt encryption? | **No**, subject to the archive check above. Confirm the archived `ITSAppUsesNonExemptEncryption` value or answer the processed build's encryption questions manually. |
| Does it implement proprietary or non-standard encryption, or industry-standard encryption outside the OS? | **No** to each on the current evidence. |
| Will the app be available in France? | Answer according to the final territory selection. Apple's documentation table lists no upload for OS-only encryption. Confirm the actual classification and any government reporting with the Account Holder if the binary or territory selection changes. |

The Account Holder confirms and submits the export classification. An exemption from supplying documents to Apple is distinct from any applicable government filing. [Apple export guidance](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations).

## App Review Information

| Field | Entry |
| --- | --- |
| Sign-in required | No. Leave demo username and password blank. |
| First Name, Last Name, Phone, Email | Enter the authorized reviewer contact from the Account Holder. Use the real name, monitored email and phone number in international format. These fields are private to App Review. A complete reviewer contact has not been verified. |
| Attachment | Optional. Leave empty unless Apple asks for supporting information. |
| Notes | Paste the text below after checking the UI labels on the selected build. |

```text
Matchroom is an offline backgammon game. No account, payment, or network access is required for gameplay or engine analysis. The app opens on Home.

Career: Tap Opponents, tap a fictional opponent, select Career, then tap Start career match. Career plays a rated five-point match. The rating and tournaments are local and play against fictional AI.

Practice: Tap Opponents and select a fictional opponent. Scroll to Practice, select 1 point and a difficulty, then tap Start practice match. Finish the match and tap Review match, or open History and select the result. The local engine can take a moment to finish analyzing recorded decisions. Career and Practice have separate save slots.

Offline check on iPhone: After installation, turn on Airplane Mode and confirm Wi-Fi is off. Open the app, start a match, and play through the AI response. Return to Home, quit, reopen, and tap Resume Career or Resume Practice. Privacy and support links open in the system browser and require connectivity.

Settings > About and privacy contains privacy, support, developer and third-party acknowledgment information. The game has no checkout, native donation control, ads, digital purchases, real-money or virtual-currency wagers, or prizes of monetary value. The doubling cube affects board-game points only.
```

App Review notes are private and limited to 4,000 bytes. [Review information fields](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/), [review guidelines](https://developer.apple.com/app-store/review/guidelines/).

## Pricing, availability and final confirmations

| Field | Recommendation |
| --- | --- |
| Price | Free (zero), with no in-app purchases or subscriptions. |
| Distribution method | Public App Store for iOS. Leave pre-order off. |
| Storefront availability | Select the territories where the Account Holder can meet the regional requirements. Broad availability is appropriate for this offline, free game subject to those declarations. |
| Apple silicon Mac and Apple Vision Pro | In Pricing and Availability, opt out of both compatibility distributions for this iPhone-only launch. |
| iPad | The intended build has iPhone device family only. Verify uploaded device support and any iPhone compatibility mode separately. No dedicated iPad asset set is prepared. |
| Digital Goods and Services questionnaire | If presented for payment options, indicate that the game has no purchases or alternate payment methods. If the form wording covers free in-app gameplay and only offers purchase flows after **Yes**, confirm the correct choice with Apple before saving the declaration. |
| EU Digital Services Act | If selecting EU storefronts, have the Account Holder declare trader or non-trader status, and provide verified trader contact details if applicable. A free app price alone does not determine status. |
| Other regional declarations | Review any territory-specific questions shown after making the selection. Complete required owner or legal confirmations or defer that territory. |
| App Accessibility labels | Review the iPhone common tasks against Apple's evaluation criteria on the final TestFlight build before electing a feature. VoiceOver, Voice Control, Larger Text, and Reduced Motion coverage require device verification. |

[Pricing](https://developer.apple.com/help/app-store-connect/manage-app-pricing/set-a-price/), [territories](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-for-your-app-on-the-app-store/), [Mac availability](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-of-iphone-and-ipad-apps-on-macs-with-apple-silicon/), [Apple Vision Pro availability](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-of-iphone-and-ipad-apps-on-apple-vision-pro/), [digital goods questionnaire](https://developer.apple.com/help/app-store-connect/manage-app-information/complete-the-digital-goods-and-services-questionnaire/), [EU trader requirements](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/), [accessibility label criteria](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels/).
