"""Render editable cheat-sheet drafts to five-column A4 landscape PDFs."""
import argparse
from html import escape
import json
from pathlib import Path
import re

from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, Frame, FrameBreak, PageBreak, PageTemplate, Paragraph

ROOT = Path(__file__).resolve().parents[1]

def markup(text, has_cjk, size):
    spans = re.split(r"([\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]+)", text)
    return "".join(f'<font name="CJK" size="{min(size, 4.0)}">{escape(part)}</font>' if j % 2 and has_cjk else escape(part) for j, part in enumerate(spans))

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("course", choices=("BME6111", "BME6101"))
    ap.add_argument("language", choices=("en", "zh"))
    ap.add_argument("--output", type=Path, required=True)
    ap.add_argument("--font-dir", type=Path, default=Path("C:/Windows/Fonts"))
    ap.add_argument("--size", type=float, choices=(4.0, 4.5), default=4.5)
    args = ap.parse_args()
    source = ROOT / "content" / "cheatsheets" / f"{args.course}.json"
    blocks = json.loads(source.read_text(encoding="utf-8"))["versions"][args.language]["blocks"]
    if not blocks:
        ap.error("The matching source version is pending review and is empty")
    dest = args.output.resolve()
    if dest.is_relative_to(ROOT):
        ap.error("The output must be outside the repository")
    pdfmetrics.registerFont(TTFont("Verdana", str(args.font_dir / "verdana.ttf")))
    pdfmetrics.registerFont(TTFont("Verdana-Bold", str(args.font_dir / "verdanab.ttf")))
    has_cjk = any(re.search(r"[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]", b["text"]) for b in blocks)
    if has_cjk:
        pdfmetrics.registerFont(TTFont("CJK", str(args.font_dir / "msyh.ttc")))
    page_size = landscape(A4)
    margin, col, gutter = .5 * cm, 5.66 * cm, .1 * cm
    assert abs((2 * margin + 5 * col + 4 * gutter) - page_size[0]) < .01
    frames = [Frame(margin + i * (col + gutter), margin, col, page_size[1] - 2 * margin,
                    leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0, id=str(i)) for i in range(5)]
    styles = {
        False: ParagraphStyle("body", fontName="Verdana", fontSize=args.size, leading=args.size*.9),
        True: ParagraphStyle("bold", fontName="Verdana-Bold", fontSize=args.size, leading=args.size*.9),
    }
    paragraphs = []
    for block_index, block in enumerate(blocks):
        lines = [line.strip() for line in block["text"].splitlines() if line.strip()]
        planned = []
        for i, line in enumerate(lines):
            if line.startswith(("A4 landscape | 100% scale", "Hand-copy reference |")):
                continue
            paragraph = Paragraph(markup(line, has_cjk, args.size), styles[i == 0])
            height = paragraph.wrap(col, page_size[1])[1]
            planned.append((paragraph, height))
        if block_index:
            paragraphs.append(PageBreak())
        remaining = sum(height for _, height in planned)
        height_used = 0
        current_col = 0
        for paragraph, height in planned:
            goal = remaining / (5 - current_col)
            if current_col < 4 and height_used >= goal:
                paragraphs.append(FrameBreak())
                remaining -= height_used
                height_used = 0
                current_col += 1
            paragraphs.append(paragraph)
            height_used += height
    dest.parent.mkdir(parents=True, exist_ok=True)
    doc = BaseDocTemplate(str(dest), pagesize=page_size, title=f"{args.course} {args.language} review")
    doc.addPageTemplates(PageTemplate(id="five-columns", frames=frames))
    doc.build(paragraphs)

if __name__ == "__main__":
    main()
