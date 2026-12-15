"""Build the static, offline-first GitHub Pages artifact."""
from __future__ import annotations

import json
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "turtlewatch" / "static"
OUTPUT = Path(os.environ.get("PAGES_OUTPUT", ROOT / "site"))


def version() -> str:
    text = (ROOT / "turtlewatch" / "main.py").read_text(encoding="utf-8")
    match = re.search(r"VERSION\s*=\s*'([^']+)'", text)
    if not match:
        raise RuntimeError("VERSION in turtlewatch/main.py fehlt")
    return match.group(1)


def build() -> None:
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    OUTPUT.mkdir(parents=True)
    static = OUTPUT / "static"
    shutil.copytree(SOURCE, static)

    index = (static / "index.html").read_text(encoding="utf-8")
    index = index.replace('data-tw-static-mode="false"', 'data-tw-static-mode="true"')
    index = index.replace('<html lang="de">', '<html lang="de" data-tw-static-mode="true">')
    index = index.replace('href="/static/', 'href="static/')
    index = index.replace('src="/static/', 'src="static/')
    index = index.replace('<title>Turtlewatch</title>', '<title>Turtlewatch</title><link rel="manifest" href="manifest.webmanifest">')
    (static / "index.html").write_text(index, encoding="utf-8")

    manifest = json.loads((static / "manifest.webmanifest").read_text(encoding="utf-8"))
    manifest["start_url"] = "./"
    manifest["scope"] = "./"
    manifest_text = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    (static / "manifest.webmanifest").write_text(manifest_text, encoding="utf-8")

    shutil.copy2(static / "index.html", OUTPUT / "index.html")
    (OUTPUT / "manifest.webmanifest").write_text(manifest_text, encoding="utf-8")
    shutil.copy2(static / "sw.js", OUTPUT / "sw.js")
    current = version()
    (OUTPUT / "version.json").write_text(json.dumps({
        "version": current,
        "latest_version": current,
        "update_available": False,
        "update_source": "github-pages-service-worker",
        "data_policy": "local-device-only",
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUTPUT / ".nojekyll").write_text("", encoding="utf-8")


if __name__ == "__main__":
    build()
