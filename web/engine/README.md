# Open Sage in the browser

Matchroom runs the pinned Open Sage 2.1.20261122 mobile C ABI in a dedicated Web Worker. The worker loads the Emscripten JavaScript module, WebAssembly binary, and model data from `public/engine`. Browser game logic, analysis, and the technology lab all use the same worker. After Matchroom downloads its offline assets, the service worker serves the engine locally.

The bundled weights, bearoff database, and engine source come from the same hash-verified distribution used by the native app. The browser build compiles a temporary copy of the upstream `cube.cpp` with a 64-bit hash accumulator, keeping the original 64-bit rotate defined on wasm32. The build publishes that modified source in `public/engine/source/cube.cpp`. The native engine sources retain their original content.

## Rebuilding

Install Python 3.12 or later and Emscripten SDK 4.0.22, then run the following from the repository root. An existing source archive can be supplied to `prepare_sage.py` with `--archive /path/to/bgsage-2.1.20261122.tar.gz`.

```sh
python3 scripts/prepare_sage.py
source /path/to/emsdk/emsdk_env.sh
python3 web/engine/build.py
cd web
node --import tsx --test tests/engine.test.ts
```

The compiled payload is about 13.4 MB. License notices and source locations are published at `/engine/NOTICE.txt` and linked from the technology lab.
