# Matchroom implementation plan

Use [REQUIREMENTS.md](REQUIREMENTS.md) as the full specification and [PROGRESS.md](PROGRESS.md) for traceability. Each milestone uses focused failing tests where practical, followed by integration verification. Run production Metro resolution checks in addition to Jest when release-sensitive modules change.

| Milestone | Requirements | Approach and acceptance |
| --- | --- | --- |
| Baseline and guardrails | MR-01–04, MR-38–43, MR-45 | Record existing app, checked build and performance evidence. Keep the physical device save private. Protect responsive geometry, AI playback, pure rules and schema compatibility. |
| Persistence and fair play | MR-09–13, MR-29–31 | Keep explicit dice and engine decisions in one state transition path. Extend versioned SQLite snapshots without discarding existing matches. Journal only accepted gameplay actions, with dice source and stable match identity. Add replay and statistics using the journal. |
| Appearance and interactions | MR-05–08, MR-34, MR-39 | Persist independently selected appearance, board palette and animation preferences. Keep the no-scroll match layout. Audit contrast, controls and text on small and large iPhones. |
| Open career and opponents | MR-14–25, MR-28 | Keep calibrated IDs, ratings and behavior. Remove availability gates with existing history intact. Add stable offline vector portraits, history-based recommendations, rivalries, collection, local ranks and a daily challenge. |
| Competition and training | MR-10, MR-26–33 | Use shared match rules and explicit play modes. Store tournament state independently from competitive results. Use actual engine analysis for training and clearly label incomplete historical coverage. |
| Support and release | MR-35–49 | Add local support, feedback and about pages, audit release requirements, run simulator journeys and record measured outcomes. Keep payment configuration disabled. |

Run simulator work on isolated test data. Persist progress and evidence after each milestone. Keep local checkpoints scoped to reviewed changes. Read the full requirements again before the consolidated handoff.

## Roster and career portability follow-up

- Preserve existing opponent IDs, ratings, engine settings and scouting evidence. Give every fictional opponent an original role, biography and voice. Add finer player rating milestones and guided roster discovery with immediate access to all 100 opponents.
- Export a versioned local backup to the iOS share sheet. Import through Files, validate before confirmation and replace the destination save in a single SQLite write. Keep legacy tournament data recoverable and include it with Career, Practice and match details.
- Keep Reset Career prominent beside transfer. Confirm destructive actions and keep Practice and app preferences when resetting Career. Verify round-trip, invalid and interrupted restores, tournament migration, reset isolation, and roster access.
