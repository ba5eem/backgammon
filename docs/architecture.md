# Backgammon architecture

Matchroom runs on iPhone with a shared native engine, a calibrated roster of 100 fictional opponents, rated Career and adjustable Practice. The five pilot profiles and the original Open Sage opponent remain available.

## Phase 1 baseline

`App.tsx` runs synthetic benchmark positions through `src/engine/EngineClient.ts` and the `NativeBackgammonEngine` TurboModule. The native wrapper loads bundled Open Sage models and bear-off data and evaluates asynchronously on a serial queue. The typed client checks request IDs and result kinds. Checker analysis returns ranked resulting boards, which the live game must map to legal checker sequences. The prototype has no gameplay domain or storage. [Phase 1 evidence](evidence/phase-1.md)

## Phase 2 foundations

| Area | Responsibility |
| --- | --- |
| `src/game/` | Pure TypeScript owns legal checker sequences, dice consumption, turn transitions, game outcomes, and match rules. Rules consume explicit rolls so tests can reproduce positions. The game controller obtains live dice through a local source independent of the opponent. |
| `src/ui/match/` | Matchroom renders the board, checkers, dice, cube, and turn controls as reusable components. The screen derives affordances from legal actions and dispatches player intent. Selection and animation live in the view. |
| `src/engine/` and `src/opponents/` | Keep the current native bridge, engine, and bundled assets. A small baseline opponent maps the fixed game orientation to the engine's perspective and chooses from legal turn sequences. Its output returns through the same rules path as the player's move. |
| `src/storage/` | In 2.2, store a single versioned active-match snapshot using the approved local SQLite design. Store and load through a small match-specific interface. A single transaction replaces the snapshot with the latest accepted revision. |

Use one serializable game state with a stable match ID, turn and revision identifiers, explicit pre-roll and rolled phases, and a committed position plus the unconfirmed checker steps. Rebuild the draft from those steps so undo and resume behave consistently. Store rolled dice explicitly. Increment 2.2 adds match length, score, cube ownership and any pending offer, Crawford status, and the game result or transition. A restart resumes from the last successful write, including a draft turn or pending cube response. If a save fails, keep the last valid snapshot and surface the failure. Validate versions when loading and add migrations when the schema actually changes.

Use one board coordinate system throughout the game. At the engine boundary, translate player perspective, bar counts, cube ownership, and away scores explicitly. Match returned boards against legal final positions and keep a deterministic tie-break when move orders reach the same result. On timeout, engine failure, or an unmatched result, use an available legal turn and expose a diagnostic. Ignore responses for an earlier turn or revision. On resume during an AI turn, reissue the request using the saved position and roll.

## Release expansion

- **Modes and match formats.** Career runs fixed-strength five-point matches. Practice can use physical dice, analysis hints or assistance. Pass-and-play uses the same rules with its own save and results. Tournaments reference stable rated Career match IDs and advance idempotently when their results become durable.
- **Replay, analysis, and practice.** SQLite snapshot V3 preserves older match and career saves and adds journals of accepted actions, explicit dice and automated play. A migrated active match starts logging at its saved state. Replay reads the recorded state without changing results. Training uses standalone positions and the same Open Sage analysis.
- **Opponents and skill.** The pilot weights checker features within a strength-specific engine equity band. Strength controls the band and the equity weight. A stable per-turn draw is independent of dice. A versioned profile ID stays with the saved match, with legacy saves using Open Sage. Cube play uses the existing engine.
- **Settings and appearance.** System, light and dark appearance are independent of seven board palettes. UserDefaults stores preferences, local tournament state and pass-and-play data on the device. Haptics and audio are opt-in. Career Circuit and Analysis Studio remain possible future interface styles.

Use targeted Jest fixtures before implementing each behavior. Review the [approved functionality record](approved-functionality.md) before changing shared code and obtain approval for conflicts. Keep physical Release builds and manual iPhone checks with the user. Preserve the current signing, CocoaPods, and native engine setup. Record each increment's verified behavior, known issues, and next checkpoint in its plan.

## Opponent policy provenance

The shared iPhone and browser roster adapts human checker-play decisions from **Arkadium Backgammon Dataset: Human Gameplay with Board Screenshots** by **Arkadium Inc.** (Hugging Face, 2026). The offline research tools start with the logs-only archive, replay complete matches under the game rules, score the legal checker endpoints with Open Sage, and fit five regularized checker-play policies from aggregate choices. The 95 additional policies blend these five fitted weight vectors. Matchroom uses its own fictional identities and artwork. [Original dataset and citation](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

At runtime, `src/opponents/roster.ts` reads the fitted checker weights from `src/opponents/roster-data.json`. `src/opponents/profiles-data.json` retains the original five pilot policies and their common equity coefficient. Names, traits, scouting copy and artwork are shipped as roster metadata. Raw logs, source player IDs, screenshots and row-level fitting inputs stay outside the runtime. The separately sourced Open Sage models score legal boards and cube decisions locally on iPhone and in the browser worker. Matchroom is independent of Arkadium Inc.

[Replay and fitting evidence](evidence/phase-3.md) · [Roster calibration](evidence/phase-5.md) · [Third-party notices and license evidence](release/third-party-notices.md)
