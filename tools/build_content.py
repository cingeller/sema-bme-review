"""Render draft lesson previews from the independent content JSON."""
import argparse
from html import escape
import json
from pathlib import Path
import shutil
from string import Template

ROOT = Path(__file__).resolve().parents[1]

def read(relative):
    return json.loads((ROOT / relative).read_text(encoding="utf-8"))

def validate(entry):
    lesson = read(entry["content"])
    assert lesson["lectureId"] == entry["id"] and lesson["legacyPage"] == entry["legacyPage"]
    assert len(lesson["slides"]) == entry["slides"]
    paragraph_ids = set()
    for i, slide in enumerate(lesson["slides"], 1):
        assert slide["physicalPage"] == i and slide["id"] == f"{lesson['lectureId']}.p{i:03d}"
        for image in slide["figurePaths"]:
            path = (ROOT / image).resolve()
            assert path.is_relative_to(ROOT) and path.is_file(), image
        for p in slide["paragraphs"]:
            assert p["id"].startswith(slide["id"] + ".") and p["id"] not in paragraph_ids
            paragraph_ids.add(p["id"])
            assert any(isinstance(p.get(lang), str) and p[lang].strip() for lang in ("zh", "en")), p
    return lesson

def select_pages(slides, spec):
    if not spec:
        return slides
    requested = set()
    for part in spec.split(","):
        start, sep, end = part.strip().partition("-")
        first = int(start)
        last = int(end) if sep else first
        if not 1 <= first <= last <= len(slides):
            raise ValueError(f"Invalid page interval {part!r}; valid pages are 1–{len(slides)}")
        requested.update(range(first, last + 1))
    return [slide for slide in slides if slide["physicalPage"] in requested]

def render(lesson, dest, page_spec=None):
    resource = ROOT / "preview-template"
    template = Template((resource / "lesson.html").read_text(encoding="utf-8"))
    sections = []
    for slide in select_pages(lesson["slides"], page_spec):
        figure = []
        for image in slide["figurePaths"]:
            original = ROOT / image
            name = image.replace("/", "_")
            copy = dest / "figures" / name
            copy.parent.mkdir(exist_ok=True)
            if not copy.exists():
                shutil.copyfile(original, copy)
            from urllib.parse import quote
            figure.append(f'<img src="figures/{quote(name)}" alt="原课件第 {slide["physicalPage"]} 页" loading="lazy">')
        content = []
        for p in slide["paragraphs"]:
            fragments = "".join(f'<p lang="{lang}">{escape(p[lang])}</p>' for lang in ("zh", "en") if p.get(lang))
            content.append('<div id="' + escape(p["id"]) + '">' + fragments + '</div>')
        body = "".join(content) or "<p>本页的旧讲解需要进一步抽取。</p>"
        page = slide["physicalPage"]
        sections.append(f'<article id="p{page}"><h2>第 {page} 页</h2><div class="pair">{"".join(figure)}<section>{body}</section></div></article>')
    target = dest / (lesson["lectureId"] + ".html")
    target.write_text(template.substitute(title=escape(lesson["lectureId"]), slides="\n".join(sections)), encoding="utf-8")
    shutil.copyfile(resource / "lesson.css", dest / "lesson.css")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lecture", help="For example BME6145.LN02")
    parser.add_argument("--pages", help="Physical pages, for example 36-37,41")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.pages and not (args.lecture and args.output):
        parser.error("--pages requires --lecture and --output")
    entries = [x for x in read("content/index.json")["lectures"] if not args.lecture or x["id"] == args.lecture]
    if not entries:
        parser.error("Unknown lecture")
    if args.output:
        args.output = args.output.resolve()
        if args.output.is_relative_to(ROOT):
            parser.error("Preview output must be outside the repository")
        args.output.mkdir(parents=True, exist_ok=True)
    seen = set()
    for entry in entries:
        assert entry["id"] not in seen
        seen.add(entry["id"])
        lesson = validate(entry)
        if args.output:
            try:
                render(lesson, args.output, args.pages)
            except ValueError as error:
                parser.error(str(error))
    print("Validated", len(entries), "lectures and", sum(e["slides"] for e in entries), "slide records")

if __name__ == "__main__":
    main()
