# Approved functionality and decisions

Review this record and the relevant tests before changing shared components. Preserve these behaviors across phases. Update the record when an approved requirement changes.

| Area | Approved behavior |
| --- | --- |
| App and engine | The app displays Backgammon and uses the Matchroom interface design. Open Sage and its bundled model data run locally through the native bridge. Dice are independent of the AI. Preserve signing, CocoaPods configuration, and the engine pin. |
| Gameplay | Standard legal turns, mandatory bar reentry, hitting, doubles, maximum dice use, bearing off, pre-confirm Undo, turn confirmation, and Pass Turn when blocked. |
| Offline matches | 1, 3, 5, or 7 points, default 5. Doubling cube, Crawford, singles, gammons, and backgammons. Save/resume includes the roll, drafts, scores, pending cube offers, and between-game transitions. The pre-roll button reads Offer double and explains the proposed cube value to VoiceOver. |
| Board and controls | Safe-area-aware gameplay fits without scrolling in normal use. Keep a centered capture bar with visible captured checkers, large scoreboard text with match target and game number on separate lines, legal markers, and capture-bar preselection. Show every destination reachable by moving one checker through legal consecutive dice, and accept that route from one tap or drag. Keep checker sizing bounded by the point and available board space. The player chooses the entry destination even when only one exists. Settings offers Classic Wood, Honey Oak, Walnut, and Rosewood alongside the other Matchroom board themes. |
| Opponent feedback | Preserve sequential per-checker playback with distinct opponent contrast and source and landing cues. Normal shows the dice for at least 720 ms before the first checker, animates each move over 750 ms, and pauses 270 ms between moves. Fast still shows the dice for at least 580 ms and animates each checker over 510 ms. Reserve dice and action space across turns to keep the board steady. Reduce Motion steps through static positions with pauses. Keep timing configurable internally. |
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
