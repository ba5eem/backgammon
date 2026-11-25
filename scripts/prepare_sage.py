"""Prepare the pinned Open Sage sources and the app's offline resource bundle."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import runpy
import shutil
import sys
import tarfile
import tempfile
from urllib.request import urlopen

VERSION = "2.1.20261122"
DIGEST = "40bccc002b41e55715962dd2e8396a9ad29d64ab9f2f63c5c82da6506553405e"
ENGINE = Path(__file__).resolve().parents[1] / "ios" / "Engine"


def source_archive(path: Path | None) -> bytes:
    if path is None:
        with urlopen(f"https://pypi.org/pypi/bgsage/{VERSION}/json", timeout=20) as response:
            release = json.load(response)
        distribution = next(file for file in release["urls"] if file["packagetype"] == "sdist")
        with urlopen(distribution["url"], timeout=60) as response:
            archive = response.read()
    else:
        archive = path.read_bytes()
    if hashlib.sha256(archive).hexdigest() != DIGEST:
        raise ValueError("Open Sage archive does not match the pinned SHA-256")
    return archive


def prepare(archive: bytes) -> None:
    with tempfile.TemporaryDirectory(dir=ENGINE) as scratch:
        root = Path(scratch)
        tar_path = root / "source.tar.gz"
        tar_path.write_bytes(archive)
        with tarfile.open(tar_path) as tar:
            tar.extractall(root, filter="data")

        source = root / f"bgsage-{VERSION}"
        weights = runpy.run_path(str(source / "python/bgsage/weights.py"))["default_weights"]()
        payload = root / "assets"
        payload.mkdir()
        manifest = {"strategy": weights.strategy_type, "models": [], "bearoff": "bearoff_1sided.db"}
        for filename, hidden in zip(weights.weight_paths_list, weights.hidden_sizes_list, strict=True):
            path = Path(filename)
            shutil.copyfile(path, payload / path.name)
            manifest["models"].append({"file": path.name, "hiddenSize": hidden})
        shutil.copyfile(source / "data/bearoff_1sided.db", payload / manifest["bearoff"])
        shutil.copyfile(source / "LICENSE", payload / "OpenSage-LICENSE.txt")
        (payload / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")

        for staged, name in ((source, "vendor"), (payload, "assets")):
            destination = ENGINE / name
            if destination.exists():
                shutil.rmtree(destination)
            staged.rename(destination)


if __name__ == "__main__":
    if sys.version_info < (3, 12):
        raise SystemExit("Use Python 3.12 or later to prepare the Open Sage assets.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path)
    prepare(source_archive(parser.parse_args().archive))
