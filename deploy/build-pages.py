"""Build the static, offline-first GitHub Pages artifact."""
from __future__ import annotations

import json
import hashlib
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


def shell_buster() -> str:
    digest = hashlib.sha256()
    for path in sorted(SOURCE.iterdir()):
        if path.is_file():
            digest.update(path.name.encode("utf-8"))
            digest.update(path.read_bytes())
    for path in sorted((ROOT / "pages" / "icons").glob("*.png")):
        digest.update(path.name.encode("utf-8"))
        digest.update(path.read_bytes())
    return digest.hexdigest()[:12]


def build() -> None:
    if OUTPUT.exists():
        raise FileExistsError(f"Ausgabeverzeichnis existiert bereits: {OUTPUT}")
    OUTPUT.mkdir(parents=True)
    static = OUTPUT / "static"
    shutil.copytree(SOURCE, static)
    buster = shell_buster()

    index = (static / "index.html").read_text(encoding="utf-8")
    index = index.replace('data-tw-static-mode="false"', 'data-tw-static-mode="true"')
    index = index.replace('<html lang="de">', '<html lang="de" data-tw-static-mode="true">')
    index = index.replace('href="/static/', 'href="static/')
    index = index.replace('src="/static/', 'src="static/')
    index = index.replace('<title>Turtlewatch</title>', '<title>Turtlewatch</title><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">')
    index = index.replace('href="static/style.css"', f'href="static/style.css?v={buster}"')
    index = index.replace('src="static/app.js"', f'src="static/app.js?v={buster}"')
    (static / "index.html").write_text(index, encoding="utf-8")

    for path in static.glob("*.js"):
        text = path.read_text(encoding="utf-8")
        text = re.sub(r"(\./[A-Za-z0-9_-]+\.js)(?!\?v=)", rf"\1?v={buster}", text)
        if path.name == "sw.js":
            text = text.replace("__TURTLEWATCH_SHELL_VERSION__", buster)
        path.write_text(text, encoding="utf-8")

    shutil.copytree(ROOT / "pages" / "icons", OUTPUT / "icons")
    manifest = json.loads((static / "manifest.webmanifest").read_text(encoding="utf-8"))
    manifest["start_url"] = "./"
    manifest["scope"] = "./"
    manifest["icons"] = [
        {"src": f"icons/icon-{size}.png", "sizes": f"{size}x{size}", "type": "image/png"}
        for size in (192, 512)
    ]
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
        "shell_buster": buster,
        "data_policy": "local-device-only",
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUTPUT / ".nojekyll").write_text("", encoding="utf-8")


if __name__ == "__main__":
    build()
