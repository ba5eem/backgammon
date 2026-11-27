# Matchroom — Autonomous Development, Career Expansion and Release Polish

## MR-01 Primary Directive

Continue developing the existing Backgammon application into a premium-quality, professionally designed, commercially competitive offline backgammon experience suitable for public App Store release.

You have my authorization to independently complete the entire scope of this directive.

I trust your technical judgment, architectural decisions, implementation choices, UI/UX decisions, testing methodology and development process.

**Do not wait for me to approve an implementation plan. Do not stop after individual development phases. Do not ask me to perform intermediate builds or testing.**

You are responsible for the complete development lifecycle:

- Repository inspection and architecture evaluation.
- Internal planning and prioritization.
- Feature implementation.
- UI/UX design.
- Automated testing.
- iOS simulator testing.
- Visual inspection.
- Debugging and defect resolution.
- Regression testing.
- Performance benchmarking.
- Accessibility validation.
- Documentation.
- Release-readiness assessment.

If something fails, investigate, correct it, validate the correction and continue.

I want one consolidated handoff when the entire project is complete and ready for my personal iPhone review. I will then test the application and provide feedback.

Only interrupt me when an unavoidable external blocker genuinely requires my intervention. Complete all other unblocked work first.

Do not respond with only a plan. Begin implementation immediately.

---

## MR-02 Mandatory Persistent Context Management

This project may exceed a single context window, development session or usage allowance.

Do not rely exclusively on conversation history or context compaction.

Before implementing features, create or update the following persistent repository documents, using existing project documentation conventions where appropriate.

### AGENTS.md

Permanent development instructions containing:

- Product philosophy.
- Architecture conventions.
- Autonomous execution instructions.
- Regression protections.
- Testing requirements.
- Context restoration procedures.
- Definition of done.

Preserve existing valid instructions.

### REQUIREMENTS.md

Store the complete specification from this directive without omitting requirements.

This is the authoritative source of product requirements.

Assign stable requirement identifiers so every feature and acceptance criterion can be tracked.

### PLANS.md

Maintain your internal implementation plan, including:

- Development milestones.
- Dependencies.
- Implementation order.
- Technical considerations.
- Acceptance criteria.
- Validation strategy.

This is for your own execution. It does not require my approval.

### PROGRESS.md

Maintain a requirements traceability checklist.

Each requirement must have one of the following statuses:

- Pending.
- In progress.
- Implemented.
- Validated.
- Blocked.

Record:

- Requirement identifier.
- Implementation status.
- Relevant implementation files.
- Supporting test evidence.
- Technical decisions.
- Remaining work.
- Known defects.
- External blockers.

A requirement is not complete merely because code has been written.

### VALIDATION.md

Maintain actual validation evidence, including:

- Automated test results.
- Build results.
- Simulator configurations tested.
- End-to-end testing.
- Regression testing.
- Performance measurements.
- Screenshot locations.
- Known limitations.

### Context restoration protocol

At the beginning of every resumed session, after context compaction, and before starting a new milestone:

1. Read AGENTS.md.
2. Review REQUIREMENTS.md.
3. Review PLANS.md.
4. Review PROGRESS.md.
5. Review relevant VALIDATION.md entries.
6. Continue from the appropriate incomplete requirement.

Update persistent documentation after each meaningful milestone.

Use incremental local version-control checkpoints to protect completed work and facilitate regression recovery. Preserve unrelated existing changes. Do not push or publish changes externally without authorization.

Never silently remove requirements, reduce scope, substitute nonfunctional placeholders or mark incomplete work as validated.

If usage limits interrupt execution, the repository must contain sufficient information to resume without requiring me to reconstruct previous decisions.

---

## MR-03 Existing Implementation and Regression Protection

The latest development updates indicate that the application already includes:

- A complete offline Backgammon application.
- Matchroom rated Career play.
- Adjustable Practice mode.
- Separate save slots.
- Rating trends.
- Match history.
- Post-match checker analysis.
- Post-match doubling cube analysis.
- 100 fictional opponents.
- Individual scouting profiles.
- Three calibrated difficulty tiers from Beginner to Expert.
- Desktop calibration using 3,000 seeded five-point matches.

Inspect and verify these implementations.

Preserve and expand working systems rather than unnecessarily replacing them.

Before significant modifications:

- Inspect the repository, dependencies, architecture and existing tests.
- Review previous development phases and documentation.
- Establish a reproducible baseline build.
- Record baseline performance where feasible.
- Identify completed, partially implemented and missing requirements.
- Establish regression protections.

### Critical requirements

Previous development work has occasionally reversed already-approved fixes. This must not happen again.

Specifically:

- Preserve smooth AI checker movement animations.
- Never reintroduce scrolling into the gameplay screen.
- Preserve responsive board sizing.
- Keep haptics disabled by default.
- Preserve existing Career and Practice functionality.
- Preserve existing player progression and save data.
- Preserve calibrated AI behavior and calibration results.
- Do not unnecessarily redesign unrelated working components.
- Do not reverse previous fixes merely because another implementation approach is easier.

Add regression tests for previously resolved defects wherever practical.

Do not treat this directive as permission to rewrite the entire application.

---

## MR-04 Product Vision

Matchroom should become one of the best free offline backgammon applications available.

Combine:

- The competitive progression of professional chess applications.
- The individual opponents and rivalries of sports career games.
- The analytical depth of serious backgammon software.
- The visual sophistication of a premium native iOS application.
- The accessibility of traditional backgammon.

The application must remain:

- Completely free to play.
- Advertisement-free.
- Subscription-free.
- Fully functional offline.
- Free of artificial currencies.
- Free of energy systems and waiting periods.
- Free of mandatory accounts.
- Free of artificial progression restrictions.
- Free of tracking and unnecessary data collection.
- Fair and transparent.
- Lightweight and responsive.

All opponents, themes, difficulty levels and core functionality should remain accessible.

Players should return because they enjoy playing, improving, developing rivalries and building their personal backgammon legacy.

Never manipulate gameplay, difficulty, dice or rewards to manufacture engagement.

Product philosophy:

**Pure Backgammon. No ads. No coins. No subscriptions. No nonsense. Just Backgammon.**

---

# PART I — VISUAL DESIGN AND APPLICATION POLISH

## MR-05 Application Appearance

Implement a centralized, reusable theme system supporting:

- Follow system appearance.
- Light mode.
- Dark mode.

Apply appearance consistently across the entire application, including gameplay, navigation, Career, Practice, profiles, statistics, analysis, history, tournaments, achievements, settings and dialogs.

Maintain professional typography, spacing, contrast, visual hierarchy and accessibility.

Persist appearance preferences locally.

## MR-06 Premium Board Themes

Introduce independently configurable board themes:

- Classic Wood.
- Walnut.
- Obsidian.
- Ivory.
- Chrome / Metallic / Chromatic.
- Monochrome.
- Colorblind-friendly.

The Chrome / Chromatic theme should have a sophisticated metallic appearance, using restrained gradients, brushed-metal-inspired surfaces and subtle highlights.

Each theme should coordinate:

- Board surfaces.
- Points.
- Checkers.
- Dice.
- Doubling cube.
- Borders.
- Legal move indicators.
- Selection indicators.
- Gameplay controls.

Provide lightweight theme previews.

Prefer reusable vector graphics, gradients and existing rendering capabilities over large raster textures.

Application appearance and board theme must be independently configurable.

All themes must remain free.

## MR-07 Responsive Gameplay

**The gameplay screen must never scroll on any supported iPhone screen size.**

Automatically calculate board dimensions using available screen space.

Respect safe areas and preserve board geometry, checker proportions and usable touch targets.

Prevent clipping, overlapping controls and obstructed gameplay information.

Portraits, statistics and new controls must not compromise board sizing.

Settings, profiles, history and informational screens may scroll where appropriate.

Validate layouts using multiple iPhone simulator sizes.

## MR-08 Animation and Interaction Quality

Preserve smooth AI checker movement animations.

Introduce selectable animation speeds:

- Slow.
- Normal.
- Fast.
- Instant.

Normal gameplay must remain visually understandable and allow players to observe AI decisions.

Ensure:

- Smooth checker movement.
- Clear opponent move animations.
- Appropriate dice animation timing.
- Protection against duplicate inputs.
- Responsive gameplay controls.
- Reduced-motion accessibility support.
- No unnecessary animation delays.

Fast-forward must never unintentionally disable normal gameplay animations.

---

# PART II — GAMEPLAY, PERSISTENCE AND FAIRNESS

## MR-09 Reliable Local Persistence

Audit existing Career and Practice save mechanisms.

Verify that games survive:

- Navigation away from gameplay.
- Application backgrounding.
- Force-closing.
- Device restarts.
- Application updates.

Persist complete relevant game state:

- Board positions.
- Current player and turn.
- Dice and remaining dice.
- Checkers on the bar.
- Checkers borne off.
- Move history.
- Match score and target.
- Cube value and ownership.
- Crawford status.
- Opponent identity.
- AI configuration.
- Pending decisions.
- Match identifiers.
- RNG state where applicable.
- Tournament state.

Save after meaningful state transitions.

Provide prominent Continue Career and Continue Practice actions.

Starting another game must not silently overwrite an unfinished game.

Use versioned storage schemas, reliable writes and safe migrations.

Prevent duplicate moves, duplicate rolls, duplicate match-result processing, corrupted saves, lost rating updates and rerolling already generated dice by restarting the application.

Closing the application must not penalize the player.

Explicitly abandoning a rated Career match should require confirmation and follow resignation rules.

Keep Career and Practice save slots independent.

## MR-10 Intelligent Auto-Finish and Fast-Forward

Introduce separate endgame acceleration features.

### Fast-forward

Accelerate remaining move animations and gameplay without changing legal rules or outcomes.

### Automatic forced moves

Automatically execute genuinely forced moves when enabled.

Do not confuse a recommended strategic move with a mathematically forced move.

### Guaranteed-outcome auto-finish

When the outcome can be established with certainty, allow automatic completion.

Account for:

- Winner determination.
- Gammons.
- Backgammons.
- Cube value.
- Match score.
- Relevant special rules.

A guaranteed winner does not necessarily imply a guaranteed final scoring outcome.

Do not prematurely finalize a match when remaining play can affect scoring.

### Assisted auto-finish

Allow optional AI-assisted completion in Practice.

Rated Career must not receive strategic AI assistance that could affect competitive integrity.

If an automatic completion cannot preserve Career integrity, use fast-forward without strategic assistance or offer resignation.

Requirements:

- Allow cancellation where feasible.
- Pause for meaningful decisions.
- Preserve fair dice.
- Preserve selected AI difficulty.
- Avoid blocking the UI.
- Record assisted or automatically completed games appropriately.

## MR-11 Gameplay Quality-of-Life Features

Audit existing functionality and implement missing improvements:

- Optional automatic dice rolling.
- Optional automatic forced moves.
- Optional automatic turn confirmation.
- Step-by-step undo before committing a turn.
- Undo all uncommitted moves.
- Tap-to-move.
- Drag-and-drop.
- Legal move indicators.
- Opponent last-move highlighting.
- Remaining dice indicators.
- Optional pip count for both players.
- Optional board point numbering.
- Quick rematch.
- Resign game or match.
- Configurable Practice match lengths.
- Left-handed board orientation.
- Clockwise and counterclockwise orientation where compatible.
- Clear turn indicators.
- Clear cube ownership.
- Clear match score.
- Clear opponent identity and difficulty.

Automatic turn confirmation must not unexpectedly prevent enabled undo functionality.

Avoid cluttering the gameplay screen.

## MR-12 Rules and AI Integrity

Audit the game engine against standard backgammon rules, including:

- Opening roll.
- Legal movement.
- Mandatory use of both dice where possible.
- Higher-die requirement.
- Doubles.
- Hitting.
- Bar entry.
- Blocked points.
- Bearing off.
- Gammon.
- Backgammon.
- Match scoring.
- Doubling cube ownership.
- Doubling, accepting and passing.
- Crawford and post-Crawford rules.
- Resignation.
- Match completion.
- Supported optional rule variations.

Add focused tests for relevant edge cases.

Preserve calibrated opponent behavior.

Difficulty must affect decision-making, not dice outcomes.

AI opponents must never receive preferential dice, inspect future rolls, secretly adjust their strength based on player performance or manipulate match outcomes.

Do not claim professional-level AI strength without supporting benchmarks.

## MR-13 Fair Dice and Transparency

Audit the current RNG implementation.

Ensure:

- Human and AI players use the same unbiased dice mechanism.
- Difficulty and board position do not affect dice outcomes.
- AI decision-making cannot influence dice generation.
- Previously generated rolls cannot change after restoration.
- Production randomness is separated from seeded testing and calibration.
- Dice outcomes are never artificially balanced.

Create a Dice Statistics section displaying:

- Total rolls.
- Distribution of individual dice values.
- Doubles frequency.
- Average dice values.
- Separate human and AI statistics.
- Current match roll history.
- Historical roll statistics.
- Theoretical expected distributions.
- Sample sizes.

Explain that short-term random deviations do not necessarily indicate unfair dice.

Introduce Manual Dice Mode in Practice, allowing players to enter results from physical dice.

Exclude manual dice games from competitive Career ratings and ordinary RNG statistics.

Add deterministic RNG tests and appropriate statistical validation without introducing flaky test thresholds.

---

# PART III — PROCEDURAL OPPONENT AVATARS

## MR-14 Unique Opponent Portraits

Give all 100 existing fictional opponents unique, permanent, recognizable character portraits.

Evaluate:

- DiceBear: https://github.com/dicebear/dicebear
- A lightweight custom procedural SVG avatar generator.

Consider DiceBear Personas, Notionists and other sophisticated adult-oriented styles.

Prefer a consistent professional illustration style appropriate for a premium backgammon application.

Requirements:

- Generate portraits entirely offline.
- Do not ship 100 individual raster images.
- Do not use remote image APIs.
- Do not introduce generative AI models.
- Reuse existing SVG rendering dependencies where possible.
- Import only necessary components.
- Verify commercial-use licensing.
- Include required attribution.

Select the implementation based on visual quality, stability, licensing and measured application overhead.

## MR-15 Permanent Opponent Identity

Associate each portrait with a stable permanent opponent ID.

Each opponent must retain the same appearance across:

- Application restarts.
- Saved games.
- Application updates.
- Device sizes.
- Appearance modes.
- Board themes.
- Match history.
- Career and opponent selection screens.

Pin generator versions or preserve resolved appearance parameters.

Vary facial structure, hairstyles, hair colors, facial hair, age appearance, glasses, clothing, expressions and backgrounds.

Maintain a diverse and recognizable roster without associating physical characteristics, gender or ethnicity with playing ability.

Generate and inspect a visual contact sheet containing all 100 opponents.

Check for duplicates, near-identical portraits, rendering defects and recognizability at small sizes.

## MR-16 Avatar Performance

Implement a reusable OpponentAvatar component.

Support multiple sizes, lazy generation, appropriate memoization or caching, and virtualized opponent lists.

Do not regenerate portraits on every gameplay update.

Keep avatar generation independent of gameplay RNG and AI logic.

Measure:

- Release application size.
- Compressed payload where available.
- Startup performance.
- Memory consumption.
- Opponent-list performance.
- Gameplay performance.

Target additional compressed payload below 500 KB where feasible, with a stretch goal below 100 KB.

These are optimization targets, not guaranteed limits.

Report actual measured overhead.

## MR-17 Opponent Profiles

Extend existing scouting profiles without replacing established opponent identities.

Include:

- Permanent portrait.
- Existing name.
- Difficulty tier.
- Individual rating where supported by calibration.
- Playing style.
- Existing scouting information.
- Head-to-head matches.
- Wins and losses.
- Win percentage.
- Current rivalry streak.
- First victory date.
- Most recent result.

Scouting descriptions must reflect actual opponent behavior.

Do not fabricate strategic differences or ratings unsupported by the existing engine.

Clearly identify opponents as fictional computer-controlled players.

Use portraits consistently throughout opponent selection, gameplay, match introductions, results, history, tournaments, rivalries and rematches.

---

# PART IV — CAREER MODE EXPANSION

## MR-18 Career Philosophy

Expand the existing Matchroom Career system into an open, long-term competitive experience.

Use the existing calibrated five-point match format as the initial rated Career standard unless additional formats have verified calibration.

Allow unrestricted access to all 100 opponents.

Players should be able to:

- Select any opponent.
- Challenge stronger opponents.
- Revisit familiar opponents.
- Develop rivalries.
- Improve their rating.
- Improve decision quality.
- Complete their opponent collection.
- Compete in tournaments.
- Earn achievements.
- Review historical performance.

Do not introduce progression gates, artificial restrictions or mandatory grinding.

## MR-19 Career Dashboard

Create or enhance a professionally designed Career dashboard.

Include:

- Current rating.
- Current rank.
- Rating trend.
- Recent rating change.
- Highest historical rating.
- Rated matches played.
- Wins and losses.
- Win percentage.
- Current and longest winning streak.
- Unique opponents encountered.
- Unique opponents defeated.
- Roster completion percentage.
- Completion by difficulty tier.
- Recent results.
- Recent achievements.
- Tournament accomplishments.
- Estimated decision-quality trends.

Provide prominent actions for:

- Continue Career.
- Quick Match.
- Browse Opponents.
- Challenge.
- Rivalries.
- Tournaments.
- Statistics.
- Match History.

Use progressive disclosure to avoid overwhelming users with statistics.

## MR-20 Career Rating and Ranks

Audit the existing rating algorithm.

Preserve existing ratings, history and calibration results.

Ensure rating updates appropriately reflect match outcomes, opponent strength, expected outcomes, supported match formats and resignations.

Do not artificially inflate ratings to manufacture progression.

Introduce visually distinct career ranks, considering:

- Novice.
- Apprentice.
- Club Player.
- Contender.
- Advanced.
- Expert.
- Master.
- Grandmaster.

Determine rating thresholds using actual calibration results rather than arbitrarily applying chess Elo thresholds.

Clearly identify ranks as local Matchroom classifications, not official professional backgammon titles.

Players may gain or lose their current rank, while historical achievements remain recorded.

Create lightweight vector rank badges.

Do not display precise individual opponent ratings unless supported by calibration.

## MR-21 Opponent Selection and Recommendations

Provide multiple ways to select opponents.

### Quick Match

Recommend an opponent near the player's current rating.

### Challenge

Recommend a meaningfully stronger opponent.

### Rivalries

Recommend opponents based on real historical encounters.

### Browse Roster

Provide unrestricted access to all 100 opponents.

Include:

- Search by name.
- Difficulty filters.
- Playing-style filters.
- Previous-result filters.
- Defeated and undefeated filters.
- Favorites.
- Recently played opponents.
- Relevant sorting.
- Quick rematch.

Recommendations must not change opponent behavior or match outcomes.

## MR-22 Rivalries and Nemesis System

Use locally recorded match history to create meaningful opponent relationships.

Track:

- Head-to-head records.
- Frequently played opponents.
- Most challenging opponents.
- Opponents never defeated.
- Closely contested rivalries.
- Current rivalry streaks.
- First victories.
- Most recent encounters.

Introduce a Nemesis designation based on meaningful results and sufficient sample size.

Avoid drawing misleading conclusions from one or two matches.

Allow direct rematches from the Career dashboard.

## MR-23 Opponent Collection

Introduce a permanent collection of all 100 opponents.

Track:

- Opponents encountered.
- Unique opponents defeated.
- Overall roster completion.
- Completion by difficulty tier.
- Unplayed opponents.
- Played but undefeated opponents.
- Previously defeated opponents.
- First victory dates.
- Head-to-head records.

The natural long-term objective should be:

**Defeat all 100 opponents.**

Use subtle visual indicators to communicate collection progress.

Do not lock opponents or gameplay features behind collection completion.

Only qualifying Career victories should count toward competitive completion.

## MR-24 Competitive Rating vs. Decision Quality

Backgammon involves both skill and luck.

Maintain separate measurements of:

### Competitive rating

Actual rated match results against calibrated opponents.

### Estimated decision quality

Engine-estimated quality of checker and doubling cube decisions.

Where supported, track:

- Checker error rate.
- Cube error rate.
- Combined decision error rate.
- Significant mistakes.
- Missed doubling opportunities.
- Incorrect cube decisions.
- Historical performance trends.
- Best recent performances.
- Improvement over time.

Players should be able to recognize genuine skill improvement even when losing matches.

Only present historical comparisons supported by actual data.

Do not claim equivalence to XG or other professional analysis engines unless independently validated.

Do not fabricate error rates, probabilities, performance classifications or strategic explanations.

## MR-25 Post-Match Experience

Enhance the post-match screen with:

- Opponent portrait.
- Match result.
- Final score.
- Rating change.
- Updated career rating.
- Updated head-to-head record.
- Career milestones.
- Newly earned achievements.
- Estimated checker performance.
- Estimated cube performance.
- Significant mistakes.
- Relevant historical comparisons.

Provide actions:

- Review Match.
- Review Mistakes.
- Rematch.
- Challenge Another Opponent.
- Return to Career.

Keep the experience informative, visually polished and concise.

---

# PART V — TOURNAMENTS AND LONG-TERM PROGRESSION

## MR-26 Offline Tournaments

Introduce offline tournaments using the existing opponent roster.

Support appropriate formats:

- Club Championship — 8 entrants.
- Invitational — 16 entrants.
- Masters Cup — 32 entrants.
- Grand Championship — 64 entrants.
- Gauntlet — consecutive matches against increasingly challenging opponents.

Use calibrated five-point matches initially.

Display:

- Tournament format.
- Participants.
- Opponent portraits.
- Brackets.
- Match results.
- Current round.
- Upcoming opponent.
- Historical tournament results.

Computer-versus-computer results may be simulated using supported calibrated outcome probabilities instead of executing every full match on the phone.

Clearly distinguish simulated results from actual played matches.

Do not fabricate detailed move histories for simulated matches.

Tournament simulation randomness must remain independent of gameplay dice.

Persist tournament identifiers, participants, brackets, completed results, pending matches, player progression and achievements.

Allow tournaments to survive application restarts.

Prevent duplicate tournament results, trophies and rating changes.

Define consistent rules for tournament matches and their relationship to Career ratings.

No entry fees, artificial currencies or waiting periods.

## MR-27 Achievements and Trophies

Introduce meaningful achievements rewarding genuine accomplishments.

Consider:

- First Victory — first rated match victory.
- Giant Slayer — defeat a substantially stronger opponent.
- Unstoppable — ten consecutive rated victories.
- The Collector — defeat fifty unique opponents.
- Conqueror — defeat all 100 opponents.
- Comeback King — win after trailing significantly.
- Champion — first tournament victory.
- Master Competitor — reach a calibrated career rank.
- Precision — meet a supported decision-quality target.
- Rivalry Breaker — defeat a long-standing nemesis.
- Clean Sweep — defeat every opponent in a difficulty tier.
- Gammon Specialist.
- Backgammon Specialist.

Use lightweight vector badges.

Record achievement identifiers, unlock dates, supporting matches or events, and incomplete progress.

Achievements must persist locally and unlock only once.

Do not award competitive achievements for assisted play, manual dice or unrelated Practice configurations.

Achievements must not unlock gameplay advantages.

## MR-28 Daily Challenges and Milestones

Introduce a lightweight daily opponent challenge generated deterministically offline.

Keep its randomness independent of gameplay dice.

Do not penalize missed days or impose mandatory streak maintenance.

Track:

- Highest career rating.
- Longest winning streak.
- Best supported match performance.
- Strongest opponent defeated.
- First tournament victory.
- Roster milestones.
- Total rated matches.
- First match date.

Evaluate optional Career seasons and fictional local league standings.

Implement them only if they meaningfully improve the experience without unnecessary complexity.

Preserve lifetime statistics and permanent progression.

Clearly distinguish fictional rankings from actual human competitive rankings.

---

# PART VI — PRACTICE, STATISTICS AND TRAINING

## MR-29 Strict Career and Practice Separation

### Career

- Rated match results.
- Competitive achievements.
- Competitive head-to-head records.
- Fair automatically generated dice.
- No strategic hints during gameplay.
- No undo after committing a turn.
- No manual dice.
- No strategic AI assistance.
- Post-match analysis.
- Save and resume.
- Configurable animation speed.
- Optional genuinely forced moves.

### Practice

- Adjustable difficulty.
- Configurable match lengths.
- Separate statistics.
- Optional hints.
- Optional manual dice.
- Optional completed-turn undo.
- Optional custom positions.
- Optional assisted play.
- Post-match analysis.
- Save and resume.
- Configurable training preferences.

Ensure Practice cannot accidentally affect Career ratings, competitive achievements or opponent collection progress.

## MR-30 Player Statistics

Track locally:

- Games played, won and lost.
- Matches played, won and lost.
- Win percentages.
- Performance by difficulty.
- Performance by opponent.
- Current and longest streaks.
- Gammons.
- Backgammons.
- Resignations.
- Auto-finished games.
- Tournament participation.
- Tournament victories.
- Total active playing time.
- Rating history.
- Estimated decision-quality history.
- Dice statistics.

Distinguish games from matches.

Separate Career, Practice, manual dice, assisted play and local multiplayer statistics where appropriate.

Exclude simulated computer-only tournament matches from player gameplay statistics.

## MR-31 Match History and Replay

Expand existing match history.

Record:

- Date and time.
- Opponent identity.
- Opponent type and difficulty.
- Match configuration.
- Starting and final ratings.
- Final result.
- Complete move history.
- Complete dice history.
- Cube decisions.
- Relevant analysis.
- Completion or resignation method.

Support replay with:

- Step forward.
- Step backward.
- Automatic playback.
- Adjustable speed.
- Move navigation.
- Important decision navigation.

Replay must never alter original results, ratings or statistics.

Use versioned history formats capable of supporting standard backgammon match-file exports where practical.

Implement reliable data export.

## MR-32 Training Features

Evaluate existing engine capabilities and implement technically supported training features:

- Best-move suggestions.
- Move quality evaluation.
- Post-match mistake review.
- Position editor.
- Saved practice positions.
- Alternative-move replay.
- Standard backgammon notation.
- Interactive beginner tutorial.
- Strategy explanations.
- Offline puzzles.
- Checker decision practice.
- Doubling cube practice.
- Standard match-file import and export where feasible.

Alternative-move replay should preserve the appropriate original dice sequence where technically valid.

Training recommendations must be grounded in actual engine capabilities.

Do not ship fabricated analysis or misleading strategic advice.

Investigate feasible implementations for missing capabilities.

Where a feature cannot be implemented credibly without substantial unsupported engine changes, document the exact limitation instead of shipping inaccurate or nonfunctional features.

---

# PART VII — MULTIPLAYER, SETTINGS AND SUPPORT

## MR-33 Local Multiplayer

Implement offline two-player pass-and-play if missing.

Include:

- Two human players sharing one device.
- Optional player names.
- Configurable match lengths.
- Standard backgammon rules.
- Clear turn indicators.
- Optional player-perspective rotation.
- Separate history and statistics.
- Save and resume where practical.

Local multiplayer must not affect Career ratings.

Do not introduce online multiplayer, accounts, matchmaking infrastructure or servers.

## MR-34 Settings

Create a professionally organized Settings section.

### Appearance

- System, light and dark modes.
- Board themes.
- Board orientation.
- Colorblind-friendly appearance.
- Reduced motion.

### Gameplay

- Animation speed.
- Automatic dice rolling.
- Automatic forced moves.
- Automatic turn confirmation.
- Auto-finish preferences.
- Legal move indicators.
- Pip count.
- Point numbering.
- Last-move highlighting.
- Tap and drag controls.

### Audio and Haptics

- Dice sounds.
- Checker sounds.
- Game completion sounds.
- Haptic feedback.

Haptics must remain disabled by default.

Application sounds must not unnecessarily interrupt music, podcasts or other applications.

### Data Management

- Career statistics.
- Practice statistics.
- Match history.
- Data export.
- Reset statistics.
- Delete saved games.
- Reset Career.

Destructive actions require clear confirmation and explanation of consequences.

Persist all settings locally.

## MR-35 Support Development

Create a dedicated Support Development section explaining that Matchroom is independently developed, free to play and contains no advertisements or subscriptions.

Include:

- Optional developer support.
- Rate the app.
- Share the app.
- Product philosophy.

Prepare a configurable Bitcoin support component containing:

- Public Bitcoin receiving address.
- QR code.
- Copy address action.

Do not invent a Bitcoin address.

Do not generate or store private keys, seed phrases or wallet credentials.

Do not integrate wallet management or cryptocurrency trading.

Keep Bitcoin support behind a release configuration flag and disabled in production until applicable App Store requirements have been verified and I have supplied the receiving address.

Do not use remote configuration to circumvent App Store review.

Consider compliant voluntary tipping alternatives where appropriate.

Missing Bitcoin configuration must not block completion of the project.

Contributions must never unlock themes, opponents, difficulty levels, analysis features, progression or gameplay advantages.

## MR-36 Feedback and Bug Reporting

Create a dedicated Feedback section supporting:

- Report a bug.
- Request a feature.
- General feedback.

Use the native email composer or share sheet rather than introducing backend infrastructure.

Allow optional diagnostic attachments with explicit consent.

Possible diagnostic information:

- App version.
- Build version.
- Operating system version.
- Device model.
- Relevant game state.
- Match identifier.
- Move history.
- Recent dice rolls.
- Relevant errors.

Provide a preview before sharing.

Never silently transmit diagnostic data or expose unrelated personal information.

Keep support contact details configurable.

Do not invent a support email address.

If contact information is unavailable, provide an appropriate share-sheet fallback or disable the unavailable action gracefully.

Missing contact information must not block other development work.

## MR-37 About and Privacy

Create or expand an About section containing:

- Application name.
- App version and build.
- Developer information where configured.
- Changelog.
- Privacy information.
- Third-party acknowledgments.
- Avatar and dependency attribution.
- Fair dice explanation.
- Fictional opponent explanation.
- Local career rating explanation.
- Estimated analysis explanation.
- Support information.

Privacy statements must accurately reflect actual application behavior.

Preserve the offline-first architecture.

Do not introduce tracking, analytics SDKs, advertisements, unnecessary permissions or external data collection.

---

# PART VIII — PERFORMANCE, TESTING AND RELEASE VALIDATION

## MR-38 Performance and Resource Efficiency

Keep Matchroom lightweight and responsive.

Prioritize:

- Fast startup.
- Low memory consumption.
- Low battery consumption.
- Smooth animations.
- Responsive touch interactions.
- Efficient persistence.
- Efficient SVG rendering.
- Efficient opponent-list rendering.
- Minimal application package size.
- Responsive post-match analysis.

Avoid large raster assets, unnecessary dependencies, unbounded caches, repeated database writes and excessive background processing.

Avoid blocking UI threads during AI analysis or tournament simulation.

Measure baseline versus final performance.

Record actual results rather than estimates.

## MR-39 Accessibility

Audit accessibility throughout the application.

Include:

- Appropriate text contrast.
- Readable typography.
- Accessible touch targets.
- VoiceOver labels where practical.
- Meaningful control descriptions.
- Reduced-motion support.
- Colorblind-friendly indicators.
- Indicators that do not rely exclusively on color.
- Accessible settings and dialogs.
- Sensible focus behavior.

Accessibility changes must not reintroduce gameplay scrolling or compromise board geometry.

## MR-40 Automated Testing

Expand automated tests and run existing project validation commands.

Cover:

- Standard backgammon rules.
- Legal move generation.
- Forced moves.
- Bearing off.
- Doubles.
- Cube rules.
- Crawford rules.
- Match scoring.
- Resignation.
- RNG independence.
- Dice restoration.
- Save and resume.
- Storage migrations.
- Career rating calculations.
- Career and Practice separation.
- Duplicate match-result prevention.
- Opponent identity stability.
- Deterministic avatars.
- Head-to-head statistics.
- Roster completion.
- Rivalries.
- Achievement processing.
- Tournament progression.
- Tournament restoration.
- Match replay.
- Statistics.
- Theme persistence.
- Settings persistence.
- Previous regression defects.

Run relevant type checking, linting, static analysis and build validation.

Resolve discovered defects.

Never delete, weaken or bypass legitimate tests merely to produce passing results.

## MR-41 AI Calibration and Benchmarking

Preserve the existing 3,000 seeded five-point calibration matches and supporting methodology.

If AI behavior or game engine logic changes materially:

- Re-run relevant seeded calibration.
- Compare results against the original baseline.
- Verify difficulty hierarchy.
- Investigate unexpected deviations.
- Document methodology and results.

Do not unnecessarily rerun full calibration for purely visual changes.

Verify:

- Beginner opponents remain accessible.
- Intermediate opponents remain appropriately challenging.
- Expert opponents provide the strongest supported challenge.
- Scouting profiles reflect actual behavior.
- Avatar generation does not affect gameplay randomness.
- Recommendations do not alter AI behavior.
- Tournament simulation does not influence dice.

Clearly distinguish measured AI strength from marketing descriptions.

## MR-42 iOS Simulator Validation

You are authorized to use the available iOS simulator and development environment.

Do not ask me to perform intermediate builds or testing.

Independently validate:

- Clean installation.
- Startup.
- Existing-data migrations where fixtures are available.
- Light and dark modes.
- Every board theme.
- Smaller and larger iPhone displays.
- Career and Practice.
- Opponent selection.
- All opponent portraits.
- Gameplay.
- AI animations.
- Fast-forward and auto-finish.
- Undo.
- Dice statistics.
- Save and resume.
- Backgrounding and force-close restoration.
- Match completion.
- Rating changes.
- Achievements.
- Rivalries.
- Replay.
- Tournament progression and restoration.
- Settings.
- Support and feedback screens.
- Offline operation.

Capture screenshots of important screens.

Inspect screenshots for clipping, incorrect spacing, overlapping components, unreadable text, broken themes, portrait defects, board-sizing problems and unintended gameplay scrolling.

Correct problems and validate again.

If simulator access is blocked, independently investigate and resolve it where possible.

Do not claim simulator testing was performed unless it actually was.

## MR-43 End-to-End Player Journeys

Validate representative complete journeys.

### New player

Install → select appearance → enter Career → choose opponent → complete match → receive rating → review performance.

### Returning player

Launch → resume existing Career match → complete match → verify history and rating.

### Rivalry

Play repeated matches against the same opponent → verify records → identify rivalry → rematch.

### Career progression

Complete matches → update rating → update rank → unlock achievements → update roster completion.

### Tournament

Enter tournament → complete round → close application → restore tournament → finish tournament → verify trophies and results.

### Practice

Enable permitted assistance → use undo or manual dice → complete match → verify Career data remains unchanged.

### Endgame

Enter eligible position → activate fast-forward or auto-finish → verify legal play and final scoring.

### Appearance

Change appearance and board theme → restart application → verify settings persist.

### Offline

Run without network access → verify gameplay, Career, Practice, portraits, analysis and statistics.

### Regression

Verify previously approved board sizing, animations, haptic defaults and existing functionality remain intact.

Use automated integration testing and simulator validation as appropriate.

## MR-44 Release-Readiness Audit

Review:

- Release configuration.
- Production build settings.
- Debug logging.
- Development-only functionality.
- Dependency licenses.
- Required attribution.
- Applicable privacy declarations.
- Application permissions.
- Offline operation.
- Persistence.
- Error handling.
- Startup.
- Version information.
- Configuration flags.
- Performance regressions.
- App Store requirements.

Remove or disable unnecessary development-only functionality in production.

Do not submit the application to the App Store, make purchases, publish external content or configure payment destinations without my explicit authorization.

---

# PART IX — AUTONOMOUS EXECUTION AND FINAL HANDOFF

## MR-45 Internal Implementation Sequence

Organize the work into practical milestones, adjusting the sequence independently where necessary.

Suggested sequence:

1. Repository audit and baseline validation.
2. Persistent requirements and regression protection.
3. Persistence and game engine integrity.
4. Appearance and board themes.
5. Responsive layout and interaction polish.
6. Gameplay quality-of-life improvements.
7. Procedural avatars and opponent profiles.
8. Career dashboard and rating progression.
9. Rivalries and opponent collection.
10. Tournaments and achievements.
11. Dice transparency and statistics.
12. Match history and replay.
13. Practice and training.
14. Local multiplayer.
15. Settings, support, feedback and About.
16. Accessibility and performance optimization.
17. Automated and simulator testing.
18. Bug fixing and regression testing.
19. Final release build validation.
20. Requirements traceability audit and consolidated handoff.

These milestones are internal execution checkpoints, not user approval checkpoints.

Do not stop after presenting the plan, completing individual milestones, finishing visual changes or producing an intermediate successful build.

Continue autonomously.

## MR-46 Final Requirements Traceability Audit

Before declaring completion:

- Read the original REQUIREMENTS.md in full.
- Compare every requirement against actual implementation.
- Verify corresponding PROGRESS.md entries.
- Inspect supporting validation evidence.
- Identify missing, incomplete or unvalidated requirements.
- Resolve independently fixable deficiencies.
- Re-run affected tests.
- Perform final regression checks.

Do not mark blocked requirements as complete.

Do not silently defer requirements to future development.

If a requirement cannot be completed reliably, document the exact reason, attempted solutions and remaining dependency or limitation.

## MR-47 Definition of Done

The application is ready for handoff when:

- Previously approved functionality remains intact.
- Requested features are implemented and appropriately validated.
- All 100 opponents have stable, distinguishable portraits.
- Career and Practice remain correctly separated.
- Career progression and ratings work.
- Rivalries and head-to-head records work.
- Roster completion works.
- Offline tournaments work.
- Achievements work.
- Local persistence works.
- Fair dice and dice statistics work.
- Match history and replay work.
- Supported training features work.
- Appearance modes and board themes work.
- Gameplay does not scroll across tested supported screen sizes.
- Normal AI animations remain smooth.
- Haptics remain disabled by default.
- Settings persist.
- Support and feedback screens function safely.
- Core functionality works offline.
- Automated tests pass.
- Relevant builds succeed.
- Available simulator validation is complete.
- Independently resolvable defects are corrected.
- Performance has been measured.
- Documentation is current.
- Requirements traceability is complete.

Do not substitute placeholder screens, nonfunctional buttons or fabricated test results for completed features.

## MR-48 Final Consolidated Handoff

Once all independently achievable work has been completed, provide one consolidated handoff containing:

### Implementation summary

- Completed features.
- Existing functionality preserved.
- Important improvements.
- Architecture changes.
- Dependencies introduced or removed.

### Testing summary

- Automated tests executed.
- Actual passed and failed test counts.
- Integration tests.
- Simulator configurations tested.
- End-to-end journeys validated.
- Offline validation.
- Regression results.

### Performance summary

- Baseline versus final application size.
- Avatar implementation overhead.
- Startup performance.
- Memory consumption.
- Gameplay performance.
- Analysis and simulation performance.
- Important optimizations.

### Visual review

Provide screenshots of important screens, including:

- Light and dark appearance.
- Board themes.
- Career dashboard.
- Opponent roster.
- Opponent profiles.
- Tournament brackets.
- Match results.
- Statistics.
- Settings.

### Outstanding items

Disclose:

- Genuine technical limitations.
- Unavoidable external blockers.
- Unvalidated requirements.
- App Store compliance considerations.
- Configuration information still required from me.

### Final build instructions

Provide only the exact minimal steps necessary for me to install and test the completed application on my physical iPhone.

Clearly distinguish readiness for personal device testing from verified App Store submission readiness.

## MR-49 Final Authorization

You have my authorization to independently execute this complete development directive.

I do not need to approve your implementation plan.

I do not need to approve individual phases.

I do not need to perform intermediate builds.

I do not need to perform intermediate testing.

I do not need to make routine technical, architectural or design decisions.

Use your judgment.

Maintain persistent context, protect previous work, implement the complete scope, test thoroughly, resolve defects and complete all independently achievable work before returning the application to me.

I will personally test the finished application and provide feedback afterward.

**Begin implementation immediately. Do not respond with only a proposed plan. Inspect the repository, establish the baseline, create the persistent requirements and progress documents, and execute the complete scope autonomously.**
