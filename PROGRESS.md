# Matchroom progress

Use the requirement ID to find all acceptance criteria in [REQUIREMENTS.md](REQUIREMENTS.md). A status applies to the entire section. Baseline evidence is recorded separately in [VALIDATION.md](VALIDATION.md).

| Requirement | Status | Current evidence or remaining work |
| --- | --- | --- |
| MR-01 Primary Directive | In progress | Implementation and local release verification done across key journeys. Simulator accessibility, full runtime acceptance and distribution evidence remain open. |
| MR-02 Mandatory Persistent Context Management | Validated | Five persistent documents reviewed and updated. Scoped local commits checkpoint the documentation and feature implementation. |
| MR-03 Existing Implementation and Regression Protection | Validated | Baseline 75 app tests and Release simulator build. Expanded tests cover prior save loading, no-scroll viewport, AI playback, progress and dice. |
| MR-04 Product Vision | Implemented | Free offline game, open roster and independently selected themes. Contribution configuration disabled. See MR-42–44 for validation and distribution gates. |
| MR-05 Application Appearance | Implemented | PreferencesProvider persists system/light/dark palettes. UI restart integration test and native fixture show both light and dark. Full theme accessibility pass remains open. |
| MR-06 Premium Board Themes | Implemented | Nine palettes and previews, including Classic Wood, Honey Oak, Walnut, and Rosewood. Classic Wood and Walnut rendered on iPhone 17e. Full-screen coverage of every theme and size remains open. |
| MR-07 Responsive Gameplay | In progress | No-scroll viewport and measured board sizing are covered by automated tests and iPhone 17e screenshots. iPhone 18 Pro Max native smoke also verifies board containment before and after relaunch. Extreme Dynamic Type and native drag checks remain open. |
| MR-08 Animation and Interaction Quality | Implemented | Four checker speeds, sequential AI turns, native dice reveal, static reduced-motion cues, and stable layout. A timing regression test covers the Normal pre-move delay and checker duration. Device frame checks remain open. |
| MR-09 Reliable Local Persistence | In progress | V3 accepted-action journal plus tested V1/V2 migration and rolled-dice restore. Native Career force-close and resume passed on iPhone 18 Pro Max. Device reboot and a full background-transition matrix remain open. |
| MR-10 Intelligent Auto-Finish and Fast-Forward | Implemented | Faster AI playback, provably forced single continuations, conservative guaranteed-score certifier and Practice-only assisted finish. Domain tests enumerate dice and scoring. Recovery and cancel require native journey checks. |
| MR-11 Gameplay Quality-of-Life Features | In progress | Undo-all, legal drag/tap, pip and point numbers, option-driven controls, AI trace, mirror orientation, Practice game resignation and Career match resignation. Rated individual-game concession stays excluded to prevent strategic score manipulation. Native gestural validation open. |
| MR-12 Rules and AI Integrity | Validated | Pure game and match suites cover standard opening, movement, doubles, bar, bearing off, outcome multipliers, cube and Crawford. Rated game engine and calibrated policy retained. |
| MR-13 Fair Dice and Transparency | Implemented | Deterministic test covers all 36 fair dice bins. Journal aggregates values, doubles and side splits. Physical dice replaces human and opening rolls in Practice, with AI rolls automatic and the match excluded from RNG totals. |
| MR-14 Unique Opponent Portraits | Validated | Official DiceBear style licenses evaluated. App uses original on-device vector portraits without a new dependency. |
| MR-15 Permanent Opponent Identity | Validated | Stable IDs mapped to pinned appearance parameters. Native component tests and contact sheet cover all 100 at two sizes. |
| MR-16 Avatar Performance | In progress | Memoized vector geometry and virtualized roster. Avatar source gzip 5,094 bytes. Release app-size comparison recorded. Simulator scroll and startup RSS not yet measured. |
| MR-17 Opponent Profiles | Implemented | All 100 profiles have a unique title, biography and line of dialogue. Preserve measured scouting and rated behavior. Five configured difficulty filters and six player rank bands. |
| MR-18 Career Philosophy | Validated | All 100 remain playable. Guided default with a one-tap full roster and a persisted Show all opponents preference. Rated matches still use five points and configured strength. |
| MR-19 Career Dashboard | Implemented | Career dashboard uses actual rating, progress, recent results, tournaments and links to stats, rivalries and collection. |
| MR-20 Career Rating and Ranks | Validated | Existing rating path retained. Tested historical progression and calibrated local rank thresholds. |
| MR-21 Opponent Selection and Recommendations | Validated | Quick Match, Challenge, roster search, style and results filters, favorites and rematches unit/UI tested. |
| MR-22 Rivalries and Nemesis System | Validated | Competitive head-to-head, minimum sample threshold and nemesis rematch tested. |
| MR-23 Opponent Collection | Validated | Career-only collection and tier completion tested with no availability restrictions. |
| MR-24 Competitive Rating vs. Decision Quality | Implemented | Independent rating and decision quality with checker/cube coverage and recent/prior engine review comparisons. Precise professional equivalence claims excluded. |
| MR-25 Post-Match Experience | Implemented | Match review uses saved opponent, score, rating and engine review, with replay and rematch. Full native result journey remains open. |
| MR-26 Offline Tournaments | Validated | 8/16/32/64 brackets and five-opponent Gauntlet. App integration verifies persisted pending round ID and one rated result on restore. Native tournament interaction through championship completion remains open. |
| MR-27 Achievements and Trophies | Implemented | History-derived achievements and trophies avoid duplicate emission on reload, using rated matches, fair outcomes and valid engine coverage. |
| MR-28 Daily Challenges and Milestones | Implemented | Deterministic offline daily challenge, no streak penalty and lifetime milestones. Optional season/league skipped because local ranks and events cover progression without resets. |
| MR-29 Strict Career and Practice Separation | Validated | Separate persistence and statistics. Storage rejects assistance and physical rolls in rated Career. Draft undo remains isolated. |
| MR-30 Player Statistics | In progress | Played-game observations, separate modes, wins, gammon/backgammon, auto-finish, tournaments and foreground time stored with durable actions. Prior installs lack complete game/dice/time history. Force-close can omit time since the last accepted action. |
| MR-31 Match History and Replay | In progress | Versioned action replay, forward/back/autoplay, position and decision navigation, and local JSON export. Standard match-file exchange and complete replay for pre-journal history remain outstanding. |
| MR-32 Training Features | In progress | Training drills, engine suggestions, alternative checker outcome with original roll, position editor and saved positions available. Completed-turn rewind and standard file interchange remain outstanding. |
| MR-33 Local Multiplayer | Implemented | Two humans, optional names and perspective rotation, configurable length, local save and separate results. Turn handoff tested with no AI execution. Native device lifecycle open. |
| MR-34 Settings | Implemented | Locally persisted appearance, gameplay toggles, opt-in ambient audio and haptics default off, confirmed destructive actions and explicit data export. Native audio playback and hardware haptics remain part of device review. |
| MR-35 Support Development | Implemented | Safe Support UI, sharing and configurable App Store review URL. The developer-supplied address and QR are configured. The website donation page displays them, and the native display remains disabled pending storefront eligibility. |
| MR-36 Feedback and Bug Reporting | Validated | Typed feedback, explicit diagnostics opt-in, exact preview, configurable email and native sharing fallback tested. |
| MR-37 About and Privacy | Implemented | Version and policy, draft changelog, fair dice, analysis caveats, source links and bundled MIT/MPL and data notices. |
| MR-38 Performance and Resource Efficiency | In progress | Matched simulator app-size and host engine, avatar, tournament, and journal timings measured. Startup and native memory/energy, list scroll and gameplay frame comparisons are still open. |
| MR-39 Accessibility | In progress | Audited labels, system motion, noncolor markers, text clipping and stable controls. Native VoiceOver and Dynamic Type beyond tested fixtures remain open. |
| MR-40 Automated Testing | Validated | 116 app tests, 13 data/calibration tests, native engine smoke, TypeScript, ESLint, and iOS compilation passed. XCTest runner compiled and is reported separately. |
| MR-41 AI Calibration and Benchmarking | Implemented | Original 3,000-match calibration and unchanged AI policy. Repeated native engine smoke and analytic host timing. Independent professional engine benchmark still outside validated claims. |
| MR-42 iOS Simulator Validation | In progress | Both iPhone sizes rendered gameplay. iPhone 18 Pro Max passed three native journeys including appearance, board fit, Career restore, Training and a rated finish. iPhone 17e runner failed before executing UI tests. Full theme, accessibility and gameplay matrix remains open. |
| MR-43 End-to-End Player Journeys | In progress | App integration covers careers, migration, rated tournament recovery and Practice. Large-simulator native smoke passed force-close restore, a bundled training recommendation, and rated match completion with one persisted update. Full tournament and offline Airplane Mode journeys remain open. |
| MR-44 Release-Readiness Audit | In progress | iPhone-only configuration, privacy and support pages, attribution, metadata and capture instructions prepared. The developer has reviewed the Arkadium access history, and the public license and gate metadata are recorded. App Review still needs the signed archive, current iPhone TestFlight pass and owner inputs in the release checklist. Native Bitcoin display is disabled for the initial release. |
| MR-45 Internal Implementation Sequence | Validated | Baseline, development, integration and release checks logged in PLANS and VALIDATION. |
| MR-46 Final Requirements Traceability Audit | Validated | All identifiers checked against implementation and limitations, without treating the audit as product completion. |
| MR-47 Definition of Done | Blocked | Definition of done remains open on MR-32, MR-38, MR-42–44. Review evidence and exact gaps before claiming release readiness. |
| MR-48 Final Consolidated Handoff | Pending | Consolidated evidence and iPhone review instructions are available. Full App Store sign-off remains open. |
| MR-49 Final Authorization | In progress | Independent development and release checks are complete where available. Physical test remains with the owner and distribution remains gated. |


## Career portability follow-up

Settings has a dedicated transfer and reset screen. A versioned backup includes Career and Practice history, active matches, journals, reviews and tournaments. Restore validates the file before showing a replacement confirmation. Tournament records migrate from the prior iOS settings store into the SQLite snapshot on write. This allows one atomic restore and keeps Career reset separate from Practice.

## Matchroom web product

The separate Next.js application covers the marketing site, a searchable 100-opponent directory, the technology lab, the engineering case study, and the local browser game. It reuses the native rules, fitted roster, career calculations, replay format and backup validation. Open Sage runs in a browser worker with the pinned desktop and mobile engine assets. The web project and production deployment instructions are in [web/README.md](web/README.md). The [web validation report](web/VALIDATION.md) records evidence and native parity limits.

## App Store release candidate

The scope is iPhone only. The Settings About screen links to the public policy, support and third-party notices. The developer-owned signing configuration and the offline game remain in place. The [release checklist](docs/release/checklist.md) tracks website verification, archive validation, final TestFlight testing, screenshots and App Store Connect entry. The project cannot certify the final archive or make account-level declarations on the developer’s behalf.
