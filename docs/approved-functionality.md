# Approved functionality and decisions

Review this record and the relevant tests before changing shared components. Preserve these behaviors across phases. Update the record when an approved requirement changes.

| Area | Approved behavior |
| --- | --- |
| App and engine | Matchroom is the MVP interface. Open Sage and its bundled model data run locally through the native bridge. Dice are independent of the AI. Preserve signing, CocoaPods configuration, and the engine pin. |
| Gameplay | Standard legal turns, mandatory bar reentry, hitting, doubles, maximum dice use, bearing off, pre-confirm Undo, turn confirmation, and Pass Turn when blocked. |
| Offline matches | 1, 3, 5, or 7 points, default 5. Doubling cube, Crawford, singles, gammons, and backgammons. Save/resume includes the roll, drafts, scores, pending cube offers, and between-game transitions. |
| Board and controls | Safe-area-aware gameplay fits without scrolling in normal use. Keep a centered capture bar with visible captured checkers, large scoreboard text, legal markers, and capture-bar preselection. The player chooses the entry destination even when only one exists. Settings offers Classic Wood, Honey Oak, Walnut, and Rosewood alongside the other Matchroom board themes. |
| Opponent feedback | Preserve sequential per-checker playback with distinct opponent contrast and source and landing cues. Normal waits 270 ms before the first checker, animates each move over 620 ms, and pauses 230 ms between moves. Reserve dice and action space across turns to keep the board steady. System Reduce Motion may use static cues. Keep timing configurable internally. |
| Auto-roll | Optional for human turns against an AI opponent. Preserve the opportunity to double and keep manual dice entry when using physical dice. |
| Haptics | Off by default. The release directive now allows an explicit Settings opt-in. Audio uses an ambient session so it can mix with other apps. |
| Opponent access | The release directive replaces the original tier unlocks with open access to all 100 calibrated fictional opponents. Style and difficulty stay independent. Collection tracks Career wins without gating access. |
| Career and practice | Separate local save slots, rated five-point Career, independently adjustable fictional opponents in Practice, one history item per match, and durable post-match review inputs. Original Open Sage and the five pilot opponents remain available in Practice. |
| Verification | User verified 2.2 on a physical iPhone in Airplane Mode. The user handles subsequent iOS builds and physical review. |

If a requested change would conflict with an entry, describe the conflict and obtain approval before changing it. Use targeted regression tests and update this record after approved changes.

[Phase 3 pilot evidence](evidence/phase-3.md) records the offline profile fit and the remaining phone and blinded style checks.
