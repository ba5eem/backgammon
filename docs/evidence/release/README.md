# Matchroom visual review

Captured on iOS 27.2 simulators at the default system text size. The visual-fixture screenshots use production components and synthetic data through a separate testing entry and bundle identifier. The native restoration screenshots use the Release application.

| Screen | Simulator evidence |
| --- | --- |
| Career dashboard | [iPhone 17e, light](iphone-17e-career-light.png) |
| Board and turn controls | [iPhone 17e, dark Chrome](iphone-17e-game-chrome-dark.png) · [iPhone 18 Pro Max, light Ivory](iphone-18-pro-max-game-ivory-light.png) |
| Opponent list | [iPhone 17e](iphone-17e-opponents.png) |
| Opponent profile | [iPhone 17e](iphone-17e-profile.png) |
| Tournament bracket | [iPhone 17e](iphone-17e-tournament.png) |
| Match review | [iPhone 17e](iphone-17e-result.png) |
| Statistics | [iPhone 17e](iphone-17e-stats.png) |
| Appearance, seven board previews and animation controls | [iPhone 17e](iphone-17e-settings.png) |
| Native Career force-close and restore | [iPhone 18 Pro Max](iphone-18-pro-max-career-restored.png) |
| Synthetic V1 SQLite startup after relaunch | [iPhone 17e](iphone-17e-legacy-restore.png) |
| Native rated match result and analysis entry | [iPhone 18 Pro Max](iphone-18-pro-max-rated-review.png) |
| Native Open Sage recommendation in Training | [iPhone 18 Pro Max](iphone-18-pro-max-training.png) |
| All portraits at two sizes | [100-opponent contact sheet](../portraits/contact-sheet.svg) |

The two gameplay captures show the full board, score and action dock at once. Screenshot inspection caught an overflowing rank label and incorrect win/loss pluralization. Both were corrected in source. The result screenshot shows the earlier pluralization. More validation evidence is in [VALIDATION.md](../../../VALIDATION.md).
