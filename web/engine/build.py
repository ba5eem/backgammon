"""Build the pinned mobile Open Sage C ABI for a non-threaded browser worker."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "ios/Engine/assets"
UPSTREAM = ROOT / "ios/Engine/vendor"
OUTPUT = ROOT / "web/public/engine"
SOURCES = (
    "board moves strategy pubeval game benchmark encoding neural_net training "
    "multipy rollout cube cube_eval match_equity bearoff mobile"
).split()
EXPORTED = [
    "_sage_web_create", "_sage_web_analyze", "_bgsage_mobile_destroy",
    "_bgsage_mobile_free", "_bgsage_mobile_last_error", "_malloc", "_free",
]


def fs_path(name):
    path = Path(name)
    if path.name != name or not (ASSETS / path).is_file():
        raise ValueError(f"Missing or invalid Open Sage asset: {name}")
    return json.dumps(f"/sage/{name}")


def publish_sources(emxx, patched_cube):
    source = OUTPUT / "source"
    source.mkdir(exist_ok=True)
    shutil.copyfile(patched_cube, source / "cube.cpp")
    shutil.copyfile(ROOT / "web/engine/bridge.cpp", source / "bridge.cpp")
    shutil.copyfile(UPSTREAM / "LICENSE", OUTPUT / "MPL-2.0.txt")

    sdk = Path(shutil.which(emxx)).resolve().parent
    shutil.copyfile(sdk / "LICENSE", OUTPUT / "Emscripten.txt")
    for library in ("libcxx", "libcxxabi", "compiler-rt", "libunwind"):
        shutil.copyfile(
            sdk / "system/lib" / library / "LICENSE.TXT",
            OUTPUT / f"LLVM-{library}.txt",
        )


def main():
    config = json.loads((ASSETS / "manifest.json").read_text())
    emxx = os.environ.get("EMXX", "em++")
    version = subprocess.check_output([emxx, "--version"], text=True).splitlines()[0]
    if "4.0.22" not in version:
        raise SystemExit("Use pinned Emscripten 4.0.22 to build Open Sage for the browser.")
    with TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        files = [row["file"] for row in config["models"]]
        paths = ", ".join(map(fs_path, files))
        sizes = ", ".join(str(row["hiddenSize"]) for row in config["models"])
        (tmp / "assets.inc").write_text(
            f"constexpr const char* strategy = {json.dumps(config['strategy'])};\n"
            f"constexpr const char* paths[] = {{{paths}}};\n"
            f"constexpr int hidden_sizes[] = {{{sizes}}};\n"
            f"constexpr const char* bearoff = {fs_path(config['bearoff'])};\n"
        )
        # Upstream's rotate uses 64-bit offsets. Keep its accumulator 64 bit
        # on wasm32 rather than shifting a 32-bit size_t by 57. The return
        # still narrows to the host's index width. Native sources stay intact.
        cube = (UPSTREAM / "cpp/src/cube.cpp").read_text()
        anchor = "std::size_t h = static_cast<std::size_t>(plies) * 0x9e3779b97f4a7c15ULL;"
        if cube.count(anchor) != 1:
            raise ValueError("The pinned Open Sage hash rotate source changed.")
        patched_cube = tmp / "cube.cpp"
        patched_cube.write_text(cube.replace(
            anchor, "uint64_t h = static_cast<uint64_t>(plies) * 0x9e3779b97f4a7c15ULL;"
        ))
        command = [
            emxx, "-std=c++17", "-O3", "-flto", "-fexceptions", "-DNOMINMAX",
            f"-I{UPSTREAM / 'cpp/include'}", f"-I{tmp}",
            str(ROOT / "web/engine/bridge.cpp"), "--no-entry",
            *(str(patched_cube if name == "cube" else UPSTREAM / "cpp/src" / f"{name}.cpp")
              for name in SOURCES),
            "-sMODULARIZE=1", "-sEXPORT_ES6=1", "-sENVIRONMENT=worker,node",
            "-sALLOW_MEMORY_GROWTH=1", "-sINITIAL_MEMORY=67108864",
            "-sSTACK_SIZE=2097152",
            "-sEXPORTED_FUNCTIONS=" + json.dumps(EXPORTED),
            "-sEXPORTED_RUNTIME_METHODS=HEAP32,UTF8ToString",
        ]
        for name in sorted(set([*files, config["bearoff"]])):
            command += ["--preload-file", f"{ASSETS / name}@/sage/{name}"]
        subprocess.run([*command, "-o", "open-sage.mjs"], cwd=tmp, check=True)
        OUTPUT.mkdir(parents=True, exist_ok=True)
        for suffix in ("mjs", "wasm", "data"):
            shutil.copyfile(tmp / f"open-sage.{suffix}", OUTPUT / f"open-sage.{suffix}")
        publish_sources(emxx, patched_cube)


if __name__ == "__main__":
    main()
