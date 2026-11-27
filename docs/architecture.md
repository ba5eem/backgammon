# Backgammon architecture

Matchroom is the offline iPhone MVP. Standard matches support the original engine opponent and five human-derived pilot profiles on the shared engine. Later phases add career progression and a calibrated roster of approximately 100 fictional opponents.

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

## Later extension points

- **Modes and match formats.** Use explicit match options where needed. Future modes can compose the same rules and store their own match records. Add variant-specific rules only with an approved variant.
- **Replay, analysis, and practice.** Keep accepted actions and explicit rolls reproducible. Introduce a historical action log, analysis records, and practice setup when their features need them.
- **Opponents and skill.** The pilot weights checker features within a strength-specific engine equity band. Strength controls the band and the equity weight. A stable per-turn draw is independent of dice. A versioned profile ID stays with the saved match, with legacy saves using Open Sage. Cube play uses the existing engine.
- **Settings and appearance.** Matchroom honors system Reduce Motion. Configurable gameplay haptics, Career Circuit, and Analysis Studio remain future Settings work. Add preferences as approved settings arrive.

Use targeted Jest fixtures before implementing each behavior. Review the [approved functionality record](approved-functionality.md) before changing shared code and obtain approval for conflicts. Keep physical Release builds and manual iPhone checks with the user. Preserve the current signing, CocoaPods, and native engine setup. Record each increment's verified behavior, known issues, and next checkpoint in its plan.
