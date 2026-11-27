# Matchroom progress

Use the requirement ID to find all acceptance criteria in [REQUIREMENTS.md](REQUIREMENTS.md). A status applies to the entire section. Baseline evidence is recorded separately in [VALIDATION.md](VALIDATION.md).

| Requirement | Status | Current evidence or remaining work |
| --- | --- | --- |
| MR-01 Primary Directive | In progress | Autonomous work underway across domain, UI, and simulator release tracks. |
| MR-02 Mandatory Persistent Context Management | Implemented | AGENTS.md, REQUIREMENTS.md, PLANS.md, PROGRESS.md, and VALIDATION.md established. |
| MR-03 Existing Implementation and Regression Protection | In progress | Baseline 75 tests passed and simulator Release built. Existing career and game fixtures run with each increment. |
| MR-04 Product Vision | In progress | Offline architecture retained. Roster access now open. Support is optional. |
| MR-05 Application Appearance | In progress | PreferencesProvider supplies persisted system/light/dark palettes to the app and core flows. Simulator contrast audit pending. |
| MR-06 Premium Board Themes | In progress | Seven independent board palettes and previews added. Chrome and colorblind design still require on-screen validation. |
| MR-07 Responsive Gameplay | In progress | Measured no-scroll board and action reserves kept. Small and large simulator checks pending. |
| MR-08 Animation and Interaction Quality | In progress | Four speed options and Reduce Motion. Sequential native playback baseline preserved. |
| MR-09 Reliable Local Persistence | In progress | V3 snapshot migration and accepted-action journal tested. Device lifecycle checks pending. |
| MR-10 Intelligent Auto-Finish and Fast-Forward | In progress | Per-match fast AI, forced-move helper and conservative single-game proof. Practice-only assisted finish and cancel wired. |
| MR-11 Gameplay Quality-of-Life Features | In progress | Implemented undo-all, options for roll, forced moves, confirmation, pip and point numbers, orientation and drag geometry. Device gestures remain unverified. |
| MR-12 Rules and AI Integrity | In progress | Existing pure rules and engine behavior retained. Endgame rules corroborated by deterministic tests. |
| MR-13 Fair Dice and Transparency | In progress | Journal-backed dice statistics and physical dice Practice flow are implemented. Physical games excluded from ordinary dice data. |
| MR-14 Unique Opponent Portraits | Implemented | Original procedural vector portraits use a pinned local identity descriptor for all 100 calibrated opponents. |
| MR-15 Permanent Opponent Identity | Implemented | All 100 portraits inspected in contact sheet at two sizes. Descriptor and identity uniqueness tests. |
| MR-16 Avatar Performance | In progress | Memoized native views and virtualized roster. Isolated payload and pair metrics recorded. Final app size and Instruments work pending. |
| MR-17 Opponent Profiles | In progress | Portrait, style, rating, scouting and head-to-head integrated in profiles. Full simulator journeys pending. |
| MR-18 Career Philosophy | Implemented | Career gate removed in App and roster. Five-point calibrated format kept. |
| MR-19 Career Dashboard | In progress | Career progress, rank, results, collection and recommendations integrated. Complete tournament and analysis summary journeys pending. |
| MR-20 Career Rating and Ranks | In progress | Original rating updates kept. Local ranks derived from the calibrated roster. Additional journey checks pending. |
| MR-21 Opponent Selection and Recommendations | Implemented | Open roster, filters, favorites and deterministic recommendations implemented. |
| MR-22 Rivalries and Nemesis System | Implemented | Competitive head-to-head, sample threshold and direct rematches implemented. |
| MR-23 Opponent Collection | Implemented | Competitive collection and tier completion implemented without gates. |
| MR-24 Competitive Rating vs. Decision Quality | In progress | Competitive rating and engine-estimated decision quality shown separately. Remaining trend coverage audited in testing. |
| MR-25 Post-Match Experience | In progress | Match review now has journal replay and opponent portrait. Full results flow pending visual review. |
| MR-26 Offline Tournaments | In progress | Persistent bracket and Gauntlet with simulated IDs, actual match results and persistent resume wiring. |
| MR-27 Achievements and Trophies | In progress | Idempotent history-derived achievements and journals integrated. Validate final coverage. |
| MR-28 Daily Challenges and Milestones | Implemented | Deterministic daily challenge and local milestone view. |
| MR-29 Strict Career and Practice Separation | In progress | Career and Practice stay independent. Hints, assisted finish, and physical dice restricted to Practice. |
| MR-30 Player Statistics | In progress | Journal coverage for game scores, dice, modes and auto-completion. Historical limitations are labeled. |
| MR-31 Match History and Replay | In progress | V3 journal, selectable replay frames, and JSON export. Existing saved games record only known moves. |
| MR-32 Training Features | In progress | Practice engine hint wired. Interactive training screens under development. |
| MR-33 Local Multiplayer | In progress | Local two-human turns and save/history implemented separately. UI and perspective accessibility verification pending. |
| MR-34 Settings | In progress | Persisted Settings for appearance, play and individual board cues. Haptics absent and therefore disabled. |
| MR-35 Support Development | In progress | Share and support pages. Production payment remains disabled pending address and App Store review. |
| MR-36 Feedback and Bug Reporting | In progress | Native share fallback and explicit diagnostic preview. |
| MR-37 About and Privacy | In progress | About, privacy, fair dice and local rating descriptions. |
| MR-38 Performance and Resource Efficiency | In progress | Baseline app size and journal host benchmark available. Device startup, memory and animation budget still pending. |
| MR-39 Accessibility | In progress | Labels, reduced motion, contrast options and noncolor hints retained. Simulator and VoiceOver audit pending. |
| MR-40 Automated Testing | In progress | Baseline and focused automated suites pass. Final comprehensive run pending. |
| MR-41 AI Calibration and Benchmarking | In progress | Existing 3,000 seeded matches and engine opponent code preserved. |
| MR-42 iOS Simulator Validation | In progress | Release simulator build succeeded. First iPhone 17e startup took several minutes in runtime data migration. |
| MR-43 End-to-End Player Journeys | In progress | Automated match and journal journeys underway with simulator cross-check pending. |
| MR-44 Release-Readiness Audit | In progress | Release archive and local privacy manifest reviewed in progress. No external submissions. |
| MR-45 Internal Implementation Sequence | Implemented | Internal milestones documented in PLANS.md and underway. |
| MR-46 Final Requirements Traceability Audit | In progress | Traceability audit and remaining gaps maintained here. |
| MR-47 Definition of Done | In progress | Wait for final evidence and independently achievable work. |
| MR-48 Final Consolidated Handoff | Pending | Consolidated handoff after audit. |
| MR-49 Final Authorization | In progress | Autonomous scope accepted and physical review reserved for the user. |
