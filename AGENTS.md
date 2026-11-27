# Backgammon project guidelines

- Treat approved features, UI improvements, gameplay behavior, and design decisions as requirements. Review [Approved functionality and decisions](docs/approved-functionality.md) and relevant tests before changing shared code.
- Preserve approved behavior across phases. If new work conflicts with an approved requirement, explain the conflict and obtain the user's approval before changing that behavior. Do not silently remove or replace prior improvements.
- Add targeted regression tests where practical. Cover the normal entry point and the real state transition, especially across shared game rules, match saves, and AI playback.
- Keep the approved functionality record and [feature backlog](docs/backlog.md) current. Record explicit changes, evidence, and open checkpoints.
- Keep Matchroom, offline operation, local persistence, and the pinned native engine configuration. Avoid incidental dependency upgrades or architecture changes.
- Run targeted automated checks. Leave iOS application builds, launches, and physical review to the user unless they authorize them explicitly.

## Matchroom release development

- Keep Matchroom free, offline and fair. Keep dice independent of difficulty, opponent policy, recommendations, portraits and tournament simulations. Store gameplay and preferences locally.
- On resume, after context compaction, and before every milestone, read this file, REQUIREMENTS.md, PLANS.md, PROGRESS.md and relevant entries in VALIDATION.md. Continue at the first applicable incomplete work.
- Carry authorized work across internal milestones without waiting for approval. Record progress, tests, screenshots and blockers as they arise. Keep local version-control checkpoints for scope-owned changes. Publishing, App Store submission and payment destination configuration require explicit authorization.
- Preserve existing save formats through tested migrations, calibrated identities and previously approved gameplay. Where the latest specification explicitly changes an earlier requirement, record that decision in the approved functionality record.
- Reuse pure game rules and the SQLite TurboModule. Validate representative player journeys, accessibility, offline operation and production JavaScript resolution. The expanded directive authorizes iOS simulator builds and launches. Physical iPhone testing stays with the user.
- Mark requirements validated only against actual evidence, and audit every requirement before handoff. Report unvalidated behavior and dependencies explicitly.
