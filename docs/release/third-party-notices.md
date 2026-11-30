# Third-party acknowledgments and provenance

## Arkadium Backgammon Dataset

**Arkadium Backgammon Dataset: Human Gameplay with Board Screenshots** by **Arkadium Inc.** was published on Hugging Face in 2026 under **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Matchroom adapts aggregate checker-play patterns into policies for fictional opponents. Matchroom is independent of Arkadium Inc. [Dataset and citation](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon#citation) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [License text](https://creativecommons.org/licenses/by/4.0/legalcode.en)

```bibtex
@dataset{arkadium_backgammon_2026,
  title     = {Arkadium Backgammon Dataset: Human Gameplay with Board Screenshots},
  author    = {Arkadium Inc.},
  email     = {ai@arkadium.com},
  year      = {2026},
  publisher = {Hugging Face},
  url       = {https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon}
}
```

### Public license and access evidence

On November 30, 2026, the public dataset page identified the license as `cc-by-4.0` and asked users to agree to share their Hugging Face information to access the dataset files. The anonymous Hub API returned `private: false`, `gated: "auto"`, `cardData.license: "cc-by-4.0"` and revision `36e4fa908f3f149bbf85733ab0d20f2de6025a92`. Its public `cardData` omitted `extra_gated_prompt` and `extra_gated_fields`. The page and metadata are consistent with the Hub’s standard account-information gate and automatic approval. [Dataset card](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon) · [Public API metadata](https://huggingface.co/api/datasets/ArkadiumInc/ArkadiumBackgammon) · [Hugging Face gate documentation](https://huggingface.co/docs/hub/en/datasets-gated)

The public CC BY 4.0 grant permits commercial use, adaptation and redistribution subject to its terms. The data card requests the citation above and states no academic-only, noncommercial or derived-profile restriction. The download account holder recalls signing in without any separate terms appearing. The historical account-specific prompt and any historical records of assent remain unverified. The public evidence supplies no additional condition that warrants holding the roster or contacting Arkadium for written confirmation. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Dataset card](https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon)

### Transformation and release contents

- The earlier audit replayed the logs-only archive with `tools/data/replay.py` and retained complete, rules-validated matches. The fit used anonymized match sides as temporary grouping keys, ranked legal checker endpoints with Open Sage and estimated five regularized aggregate policies. Match-grouped and date-blocked holdouts evaluated fit. [Replay and fitting evidence](../evidence/phase-3.md)
- The calibration tool retained those five policy weights and blended them into 95 additional policies. Names, personality, scouting text and original portraits belong to fictional characters. These fictional identities are assigned independently of source player identities. [Roster calibration](../evidence/phase-5.md) · [Architecture](../architecture.md) · [Portrait provenance](../evidence/portraits/README.md)
- iOS and web use the same fitted weights, roster metadata and on-device evaluation. The release source and Metro bundle inputs exclude Arkadium archives, row-level training inputs, raw game logs, source player identifiers and dataset screenshots. The separate Open Sage model binaries, bearoff database and Matchroom marketing captures have their own provenance below.

## Engine, code and artwork

| Distributed material | Provenance and notices |
| --- | --- |
| Open Sage code, model weights and bearoff data | Mark Higgins, Open Sage `2.1.20261122`, MPL 2.0. The native prepare script verifies the pinned source-distribution hash and copies the upstream license with the selected weights and bearoff database. The native engine uses the pinned upstream files. The web engine includes the documented one-line cube hash type change for `wasm32` and publishes the modified source. [Pinned corresponding source and data](https://pypi.org/project/bgsage/2.1.20261122/#files) · [MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/) · [Web engine notice](../../web/public/engine/NOTICE.txt) |
| Kazaross-XG2 match equity table | Open Sage embeds Neil Kazaross’ numerical table, transcribed for GNU Backgammon by Michael Petch. The original file requires retaining its copyright and permission notice and grants copying and distribution with or without modification. That notice is reproduced in the native and web engine notices. [Original GNU Backgammon source archive, `met/Kazaross-XG2.xml`](https://ftp.gnu.org/gnu/gnubg/gnubg-release-1.08.003-sources.tar.gz) |
| PubEval benchmark weights | Open Sage carries Gerry Tesauro’s published race and contact weight vectors. The notices credit Tesauro and link to his original 1993 release. [Original release](https://www.bkgm.com/rgb/rgb.cgi?view+610) |
| Native runtime | React Native, React, Hermes, Yoga, Scheduler, safe-area-context and JavaScript runtime packages are covered in the bundled notice. The React Native prebuilt C++ dependency notices also cover Boost, DoubleConversion, Folly, fast_float, fmt, glog and SocketRocket. Matchroom links to the iOS system SQLite library. [Native bundled notices](../../ios/Backgammon/ThirdPartyNotices.txt) · [SQLite public-domain dedication](https://sqlite.org/copyright.html) |
| Web and PWA runtime | The website discloses Next.js, React, browser runtime and polyfill licenses. The WebAssembly notice points to the Emscripten and LLVM licenses in the production engine directory. [Web runtime notices](../../web/public/third-party-notices.txt) · [Web engine notice](../../web/public/engine/NOTICE.txt) |
| Fonts and artwork | Native text uses platform fonts and the web CSS uses system or locally installed font stacks. No font files are bundled. Portraits are original Matchroom vector geometry, and web roster thumbnails render that geometry. App icons, web icons and marketing images are checked in as Matchroom branding and captures of the app. [Portrait artwork evidence](../evidence/portraits/README.md) · [Matchroom screenshot evidence](../evidence/release/README.md) |

The [native notice](../../ios/Backgammon/ThirdPartyNotices.txt) is a resource in the Xcode target and the [web notice](../../web/public/third-party-notices.txt) is a public static asset. [Engine build and source information](../../web/engine/README.md)
