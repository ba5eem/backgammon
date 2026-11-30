# Approved functionality and decisions

Review this record and the relevant tests before changing shared components. Preserve these behaviors across phases. Update the record when an approved requirement changes.

| Area | Approved behavior |
| --- | --- |
| App and engine | The app displays Backgammon and uses the Matchroom interface design. Open Sage and its bundled model data run locally through the native bridge. Dice are independent of the AI. Preserve signing, CocoaPods configuration, and the engine pin. |
| Gameplay | Standard legal turns, mandatory bar reentry, hitting, doubles, maximum dice use, bearing off, pre-confirm Undo, turn confirmation, and Pass Turn when blocked. |
| Offline matches | 1, 3, 5, or 7 points, default 5. Doubling cube, Crawford, singles, gammons, and backgammons. Save/resume includes the roll, drafts, scores, pending cube offers, and between-game transitions. The pre-roll button reads Offer double and explains the proposed cube value to VoiceOver. |
| Board and controls | Safe-area-aware gameplay fits without scrolling in normal use. Keep a centered capture bar with visible captured checkers, large scoreboard text with match target and game number on separate lines, legal markers, and capture-bar preselection. Show every destination reachable by moving one checker through legal consecutive dice, and accept that route from one tap or drag. Keep checker sizing bounded by the point and available board space. The player chooses the entry destination even when only one exists. Settings offers Classic Wood, Honey Oak, Walnut, and Rosewood alongside the other Matchroom board themes. |
| Opponent feedback | Preserve sequential checker playback, readable dice, source and landing cues, and a stable board. Profile weights, effective skill and the position shape a fictional opponent’s natural pace. Reserve more thinking time for contact positions and less for races. Options → AI pace overrides Settings for the current match starting on the next AI turn. Reduce Motion uses paused static positions. |
| Auto-roll | Optional for human turns against an AI opponent. Preserve the opportunity to double and keep manual dice entry when using physical dice. |
| Haptics | Off by default. The release directive now allows an explicit Settings opt-in. Audio uses an ambient session so it can mix with other apps. |
| Opponent access | The release directive replaces the original tier unlocks with open access to all 100 calibrated fictional opponents. Style and difficulty stay independent. Five roster labels describe the existing strength presets. The guided view suggests a group and the full roster is one tap away. Show all opponents makes the complete list the default. Collection tracks Career wins without gating access. |
| Opponent profiles | Keep stable identities and actual strategy descriptions. Each fictional opponent has an original title, biography and dialogue line. |
| Career and practice | Separate local save slots, rated five-point Career, independently adjustable fictional opponents in Practice, one history item per match, and durable post-match review inputs. Original Open Sage and the five pilot opponents remain available in Practice. |
| Player profile | Settings offers six built-in avatars or a photo selected with the iOS system picker. Store a small thumbnail in local preferences and display it on the dashboard and solo match scoreboard. |
| Career transfer and reset | Keep the entry under Local data at the bottom of Settings. Export a versioned backup using the local iOS share sheet. Validate a selected file and ask for confirmation before replacing device progress in SQLite. Use one snapshot for matches, reviews and tournaments. Reset Career requires confirmation and preserves Practice and preferences. |
| Verification | User verified 2.2 on a physical iPhone in Airplane Mode. The user handles subsequent iOS builds and physical review. |

If a requested change would conflict with an entry, describe the conflict and obtain approval before changing it. Use targeted regression tests and update this record after approved changes.

[Phase 3 pilot evidence](evidence/phase-3.md) records the offline profile fit and the remaining phone and blinded style checks.

## Web product

- The browser game imports the existing rules, match records, fictional opponent policies, replay format and career logic. Engine, user interface and storage transport are platform-specific. Preserve the React Native build and the existing save format.
- Keep engine evaluation on-device and off the browser UI thread. Loading the homepage must leave the model pack and gameplay routes unloaded. Players choose when to cache the offline package.
- Keep active gameplay controls within the viewport in supported orientations. Keep dice readable, complete sequential AI steps, and avoid moving the board as turns change. Preserve independent Career and Practice slots and require confirmation before replacing or resetting local data.
- Public engineering and product claims use real implementation and observed test evidence. Deployment, gated dataset release review, and physical PWA installation remain distinct checkpoints.

- The web homepage leads with the iPhone app and the Arkadium human match data used to fit opponent styles. Keep the App Store placeholder clearly labeled until a real listing URL is configured. The homepage includes an on-demand Engine Lab and uses measured data for its charts.

- The iPhone homepage states the free and private product commitments up front. Explain dice, replay and local data controls with the behavior provided by the app.

- Insights uses local completed-match reviews and keeps Career and Practice separate. Show decision sample sizes, evaluator provenance and the limits of tentative playing tendencies. Exclude manual-dice and automated matches from the analysis. Keep coaching and drills separate from rated results.

- Returning from a Settings detail page restores the main list’s scroll position. During a player turn, dice show separate available, used, and blocked states using the legal turn, including repeated dice. The match dock reserves fixed space for cube offers and their outcomes. Native AI checker playback shows a visible lift, an individual glide, and a landing for each move.
- The fictional roster includes 50 women and 50 men, balanced across skill tiers. Each keeps the existing opponent ID, rating, playing style, and story.

- Each fictional opponent has an original portrait. Species follows the opponent’s rated difficulty band: First Steps humans, Developing amphibians, Club insectoids, Advanced avians, and Expert stone beings. A Practice strength adjustment does not change species. Portraits and saved progress retain the original opponent IDs.

- Each of the 100 opponents has an individually written scouting title, a plain-language move tendency based on the existing calibration, and a practical response. Style filters use stored traits independent of the report’s wording. Reports describe tendencies in positions where the engine has plausible choices.

## Initial App Store release

- Release the native app for iPhone in portrait. Keep the 15.1 deployment floor, existing display name, on-device saves and offline AI. Do not claim a dedicated iPad experience.
- Settings → About and privacy keeps local privacy and credit text and offers links to the public privacy policy, support and third-party licenses. Native Bitcoin contribution controls are disabled.
