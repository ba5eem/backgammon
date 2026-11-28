# Feature backlog

Phase 2 scope and approval checkpoints live in the [implementation plan](superpowers/plans/2026-11-26-phase-2.md). Add new ideas here with a status, dependencies, and any design consequence for current work. Update the roadmap when an idea is approved for a specific phase.

| Feature | Roadmap status | Dependency and design consequence |
| --- | --- | --- |
| AI pace and fast play | Implemented | Natural pacing uses opponent style, skill and board contact. Settings sets the default. Match options can override it. Guaranteed finish and Practice assisted finish remain available. |
| Automatic moves and forced moves | Proposed | Use the same legal action set and confirmation rules as manual play. Phase 2 covers the legality of forced moves. |
| Difficulty levels and percentage adjustment | Implemented | Five named strength presets and six local player ranks. Practice can adjust strength independently from rated Career. |
| Human-derived personalities | Implemented | One shared engine with 100 fitted behavioral profiles and original fictional character profiles. Preserve identity across saved matches. |
| Career transfer and reset | Implemented | Local backup files transfer through the iOS share sheet and Files. Restore requires confirmation. Physical AirDrop verification is open. |
| Hints and recommendations | Proposed | Needs a way to request analysis of the current position and discard stale results. |
| Game history and replay | History planned for Phase 4. Replay proposed. | Needs durable result records. Replay also needs stored accepted actions and rolls. Keep those actions reproducible in Phase 2. |
| Post-game analysis and player statistics | Phase 4 | Needs completed-match records, decision context, and a versioned analysis reference. |
| Training and practice modes | Practice planned for Phase 4. Training proposed. | Needs reusable rules and match setup. Training can add scenario data when approved. |
| Board and checker customization, animation speeds | Proposed | Needs preference choices and a settings store. Keep visual tokens and motion policy in Matchroom. |
| Career Circuit and Analysis Studio | Post-MVP stretch goal | Requires mature career and analysis screens and a Settings selection. Reuse the same state and records. |
| Online multiplayer | Post-MVP idea | Would need a separate decision on authoritative play, reconnection, and backend costs. Phase 2 uses deterministic local transitions. |
| Additional match formats | Proposed | Phase 2 covers configurable standard match lengths. Evaluate variants when their rules have been specified. |

**Configurable haptics.** Future Settings feature. Gameplay feedback stays visual for now. When approved, use a persisted preference and verify it independently of Reduce Motion.
