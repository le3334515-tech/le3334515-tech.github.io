"""Bundle the public portfolio into a standalone HTML file with no private codes."""
from __future__ import annotations

import base64
import json
import re
import sys
import subprocess
from html.parser import HTMLParser
from pathlib import Path


SITE = Path(__file__).resolve().parents[1]
DEST = (Path(sys.argv[1]).resolve() if len(sys.argv)>1 else SITE.parent / "李逸枫-交互作品集.html")
if DEST.suffix.lower() != ".html" or DEST.is_relative_to(SITE):
    raise ValueError("Choose an HTML destination outside the public repository.")
TYPES = {
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
    ".bin": "application/octet-stream",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
}


def read(name: str) -> str:
    return (SITE / name).read_text(encoding="utf-8-sig")


def uri(path: Path) -> str:
    payload = base64.b64encode(path.read_bytes()).decode("ascii")
    return "data:" + TYPES[path.suffix] + ";base64," + payload


def script(code: str) -> str:
    safe = code.replace("</script", "<\\/script")
    return "<script>\n" + safe + "\n</script>\n"


class Check(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.scripts = 0
        self.pdf = False

    def handle_starttag(self, name, attrs):
        fields = dict(attrs)
        if name == "script":
            self.scripts += 1
            assert "src" not in fields, "External script"
        if name in {"img", "source"} and "data-offline-img" not in fields:
            assert fields.get("src", "").startswith("data:image/"), "Unbundled image"
        if name == "link" and fields.get("rel") != "canonical":
            assert fields.get("href", "").startswith("data:"), "Unbundled link"
        if name == "a" and "download" in fields:
            assert fields["href"].startswith("data:application/pdf;base64,")
            self.pdf = True


def main():
    html = read("index.html")
    css = read("style.css")
    content = read("content.js")
    code = read("documents.js") + "\n" + read("main.js")
    if not (code.strip() and css.strip() and content.strip()):
        raise ValueError("Website code is incomplete.")
    assert "portfolioAssets" in code

    files = sorted((SITE / "assets").rglob("*")) + [SITE / "mark.svg"]
    data = {p.relative_to(SITE).as_posix(): uri(p) for p in files if p.suffix in TYPES}
    html = re.sub(r'<link\b[^>]*\brel="preload"[^>]*>\s*', "", html)
    html = re.sub(r'<script\b[^>]*\bsrc="(?:content|documents|main)\.js"[^>]*></script>\s*', "", html)
    html = html.replace("https://le3334515-tech.github.io/assets/share.jpg", data["assets/share.jpg"])

    def style_url(match):
        key = match[1].removeprefix("./")
        if key.startswith(("data:", "#")):
            return match[0]
        return 'url("' + data[key] + '")'

    css = re.sub(r"""url\(\s*['"]?([^'")\s]+)['"]?\s*\)""", style_url, css)
    html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + css + "\n</style>")
    licenses = "\n\n".join(p.read_text(encoding="utf-8-sig") for p in sorted((SITE / "assets/fonts").glob("*.txt")))
    html = html.replace("</head>", '<script type="text/plain" id="font-licenses">\n' + licenses + '\n</script>\n</head>')

    # Store each landscape only once, retaining a visible first screen without JS.
    heroes = set()
    def static_asset(match):
        attr, path = match.groups()
        key = path.removeprefix("./")
        if key not in data:
            return match[0]
        if attr == "src" and key.startswith("assets/scene-"):
            if key in heroes:
                return f'data-offline-img="{key}"'
            heroes.add(key)
            return f'data-offline-src="{key}" src="{data[key]}"'
        return f'{attr}="{data[key]}"'

    html = re.sub(r'\b(src|href)="([^"]+)"', static_asset, html)
    index = {name: value for name, value in data.items() if name.startswith(("assets/projects/", "assets/proof/", "assets/originals/"))}
    assert sum(key.startswith("assets/proof/") for key in index) == 21
    assert sum(key.startswith("assets/originals/") for key in index) == 5
    init = (
        "window.portfolioAssets = " + json.dumps(index, separators=(",", ":")) + ";\n"
        "document.querySelectorAll('[data-offline-src]').forEach(el => {\n"
        "  window.portfolioAssets[el.dataset.offlineSrc] = el.getAttribute('src');\n"
        "});\n"
        "document.querySelectorAll('[data-offline-img]').forEach(el => {\n"
        "  el.src = window.portfolioAssets[el.dataset.offlineImg];\n"
        "});"
    )
    # Inline scripts execute here, after their DOM nodes have been parsed.
    html = html.replace("</body>", script(init) + script(content) + script(code) + "</body>")
    check = Check()
    check.feed(html)
    check.close()
    assert check.pdf and check.scripts >= 4
    for key, value in data.items():
        if key.startswith(("assets/fonts/", "assets/proof/", "assets/projects/", "assets/originals/")):
            assert value in html, key
    assert html.count('data-offline-src="assets/scene-') == 3
    subprocess.run(["node", "--check"], input=(init + "\n" + content + "\n" + code).encode(), check=True)
    DEST.parent.mkdir(exist_ok=True)
    DEST.write_text(html, encoding="utf-8", newline="\n")
    print(DEST.name, DEST.stat().st_size, "bytes,", len(index), "dynamic assets")


if __name__ == "__main__":
    main()
