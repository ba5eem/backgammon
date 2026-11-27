# Matchroom validation

Record commands, environment, result and relevant artifacts here before marking requirements validated. Preserve prior evidence in `docs/evidence/`.

## Baseline

- Physical iPhone evidence from the prior phases lives in [Phase 1](docs/evidence/phase-1.md) and [approved functionality](docs/approved-functionality.md).
- Previous automated baseline reported 75 passing tests after the AI playback adjustment. A fresh baseline for the expanded release scope is running.
- The first simulator probe returned CoreSimulator service connection errors in the restricted shell. Retrying with desktop simulator access.

- Fresh Jest baseline: 13 suites and 75 tests passed.
- Baseline simulator Release build succeeded with Xcode for iPhone 17e (iOS 27.2), `CODE_SIGNING_ALLOWED=NO`. The uncompressed baseline simulator app measured 55,308 KiB by `du -sk`. Log: `/private/tmp/matchroom-baseline-build.log`. Physical Release from the earlier session measured 34 MiB by `du -sh` and cannot be compared to the simulator artifact.
- Moving into feature work, 20 automated suites with 102 tests passed. Additions since that run have their own focused verification before final validation.
- Production iOS Metro output compiled to optimized Hermes bytecode and evaluated locally for V2-to-V3 journal restoration with preserved dice and replayed position. The desktop Hermes probe averaged 52.4 ms for fresh decode of 100 synthetic journals totaling 1,839,543 ASCII bytes over 30 runs. This excludes simulator launch and device I/O.
- Avatar contact sheet and geometry evidence: [portraits](docs/evidence/portraits/).
