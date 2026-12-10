"""Check the standalone HTML preview and create its entry page."""
import argparse
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class LessonLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.page_ids = []
        self.assets = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "article":
            self.page_ids.append(attributes.get("id"))
        if tag == "img":
            self.assets.append(attributes["src"])
        if tag == "link" and attributes.get("rel") == "stylesheet":
            self.assets.append(attributes["href"])


def verify_asset(preview, reference):
    url = urlsplit(reference)
    relative = Path(unquote(url.path))
    if url.scheme or url.netloc or relative.is_absolute() or reference != url.path:
        raise ValueError(f"Expected a local asset path, got {reference!r}")
    if relative.parts[:1] != ("figures",) and relative != Path("lesson.css"):
        raise ValueError(f"Unexpected artifact path: {relative}")
    resolved = (preview / relative).resolve()
    if not resolved.is_relative_to(preview) or not resolved.is_file():
        raise ValueError(f"Missing or out-of-scope preview asset: {reference}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("preview", type=Path)
    parser.add_argument("--commit", required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-f]{40}", args.commit):
        parser.error("--commit must be a full Git SHA")
    preview = args.preview.resolve()
    entries = json.loads((ROOT / "content/index.json").read_text(encoding="utf-8"))["lectures"]
    expected_files = {"lesson.css"}
    nav = []
    for entry in entries:
        lecture = entry["id"]
        name = lecture + ".html"
        parsed = LessonLinks()
        parsed.feed((preview / name).read_text(encoding="utf-8"))
        expected_ids = [f"p{page}" for page in range(1, entry["slides"] + 1)]
        if parsed.page_ids != expected_ids:
            raise ValueError(f"Incorrect page IDs in {name}")
        expected_files.add(name)
        for reference in parsed.assets:
            verify_asset(preview, reference)
            expected_files.add(unquote(reference))
        nav.append(f'<li><a href="{html.escape(name)}">{html.escape(lecture)}</a></li>')
    actual = {p.relative_to(preview).as_posix() for p in preview.rglob("*") if p.is_file()}
    unexpected = actual - expected_files - {"index.html"}
    if unexpected:
        raise ValueError(f"Unrecognized files in artifact: {sorted(unexpected)}")
    page = ('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            '<title>SEMA 教学预览</title><h1>SEMA 教学预览</h1>'
            f'<p>版本 <code>{args.commit}</code></p><ul>{"".join(nav)}</ul></html>')
    (preview / "index.html").write_text(page, encoding="utf-8")
    print(f"Verified {len(entries)} previews and {len(expected_files)} files")


if __name__ == "__main__":
    main()
