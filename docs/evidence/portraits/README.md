# Matchroom portrait evidence

`src/ui/portraits/portrait-identities-v1.json` freezes the appearance of each opponent by their existing stable ID. The original artwork uses simple shapes with a shared coordinate system. The native component renders these shapes with absolute-positioned React Native views. The same geometry exports to SVG for contact-sheet review. The app does not bundle the review sheet or any individual avatar images. Each mounted item memoizes its geometry and the opponent list controls how many items mount at once.

## Options reviewed

- [DiceBear core](https://github.com/dicebear/dicebear) offers deterministic seeded SVG generation, and its core is MIT licensed. Individual styles have their own terms.
- [Personas](https://www.dicebear.com/styles/personas/) shows colored, half-body subjects with strong silhouette variation. DiceBear lists the remixed style as Draftbit's CC BY 4.0 artwork. Commercial reuse would require attribution under that license.
- [Notionists](https://www.dicebear.com/styles/notionists/) shows hand-drawn characters with props and thin lines. DiceBear lists its own remixed style as CC0 and separately lists the original Zoish source as CC BY 4.0. The finer line work and props would be harder to distinguish in Matchroom's smallest slots.
- Matchroom ships original portraits with broader color and silhouette cues and a close crop. The chosen implementation adds no library or native module and uses no DiceBear code or third-party avatar artwork. No portrait-specific third-party attribution is required.

## Reproduce

Run `node tools/portraits/contact-sheet.cjs` to render the [100-opponent contact sheet](contact-sheet.svg). Each portrait appears at 70 and 32 points. The sheet was rendered with macOS Quick Look and inspected at both sizes. All 4,950 small-portrait pairs were compared for duplicates and ranked by mean RGB pixel difference. Small-size near pairs were inspected and adjusted for separation before freezing the descriptors. The release roster preserves all existing IDs, names and calibrated data.

The first QA export used 14,464 bytes of transpiled component and geometry JavaScript plus minified descriptor JSON. The final run gzip-compressed the same inputs to 5,094 bytes. This is the measured isolated source payload, not an iOS package-size delta. Geometry-only generation for all 100 portraits took p50 0.271 ms and p95 1.810 ms over 100 samples on macOS Node 24 in that final run. Native startup, scroll performance, memory and gameplay fidelity require full simulator or device validation.

The portrait tests pin the existing ID-to-art mapping, check 100 unique rendered geometries and verify multiple sizes, hidden decorative accessibility and no consumption of the gameplay RNG.
