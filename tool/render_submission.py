"""Render the nomination PDFs and architecture diagram from repository sources."""

import re
from pathlib import Path
from xml.sax.saxutils import escape

import reportlab
from reportlab.graphics import renderSVG
from reportlab.graphics.shapes import Drawing, Line, Polygon, Rect, String
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer

DOCS = Path(__file__).resolve().parents[1] / "docs"
OUTPUT = DOCS / "submission"
GREEN = colors.HexColor("#0a5849")
INK = colors.HexColor("#142a25")
MUTED = colors.HexColor("#4a625a")
PALE = colors.HexColor("#edf5ef")
RULE = colors.HexColor("#cfdfd5")
WIDTH, HEIGHT = A4
MARGIN = 44
FONT_DIR = Path(reportlab.__file__).parent / "fonts"
for variant, filename in {
    "Vera": "Vera.ttf",
    "Vera-Bold": "VeraBd.ttf",
    "Vera-Italic": "VeraIt.ttf",
    "Vera-BoldItalic": "VeraBI.ttf",
}.items():
    pdfmetrics.registerFont(TTFont(variant, str(FONT_DIR / filename)))
pdfmetrics.registerFontFamily(
    "Vera", normal="Vera", bold="Vera-Bold", italic="Vera-Italic", boldItalic="Vera-BoldItalic"
)


def style(name, size, leading, *, bold=False, colour=INK, before=0, after=0):
    return ParagraphStyle(
        name,
        fontName="Vera-Bold" if bold else "Vera",
        fontSize=size,
        leading=leading,
        textColor=colour,
        spaceBefore=before,
        spaceAfter=after,
        keepWithNext=name == "section",
    )


KICKER = style("kicker", 9, 12, bold=True, colour=GREEN, after=12)
TITLE = style("title", 27, 29, bold=True, after=8)
SUBTITLE = style("subtitle", 14.2, 17, colour=MUTED, after=11)
BYLINE = style("byline", 10, 14, after=14)
BODY = style("body", 10.7, 15.2, after=8)
SECTION = style("section", 13.5, 17.5, bold=True, colour=GREEN, before=5, after=4)
PROPOSAL_BODY = style("proposal", 10, 13.25, after=2.29)


def formatted(text):
    text = re.sub(
        r"^(Prototype: )(https://\S+)( · Source: )(https://\S+)$",
        r"\1[\2](\2)\3[\4](\4)",
        text,
    )
    text = escape(text.replace("–", "-").replace("—", "-"))
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"\*(.+?)\*", r"<i>\1</i>", text)

    def link(match):
        label, url = match.groups()
        return f'<a href="{url}" color="#0a5849">{label}</a>' if url.startswith("https:") else label

    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", link, text)
    # Put the source link on its own line under the prototype link.
    return text.replace(" · Source: ", "<br/>Source: ")


def diagram():
    drawing = Drawing(487, 158)
    drawing.add(Rect(0, 124, 487, 32, 6, 6, fillColor=colors.white, strokeColor=RULE))
    drawing.add(
        String(12, 137, "STATIC HOST", fontName="Helvetica-Bold", fontSize=9.4, fillColor=GREEN)
    )
    drawing.add(
        String(
            104,
            137,
            "Delivers the app files over HTTPS",
            fontName="Helvetica",
            fontSize=10.7,
            fillColor=INK,
        )
    )
    drawing.add(Rect(0, 1, 487, 111, 6, 6, fillColor=PALE, strokeColor=RULE))
    drawing.add(
        String(12, 96, "IN THE BROWSER", fontName="Helvetica-Bold", fontSize=9.4, fillColor=GREEN)
    )
    nodes = [
        ("Screening", "Guide or choose a file", "Consent stays on device"),
        ("Local analysis", "Hash, EXIF and signals", "Heatmap from pixel patterns"),
        ("Result and evidence", "Inconclusive result", "Optional PDF download"),
    ]
    for index, (label, detail, second_line) in enumerate(nodes):
        left = 12 + index * 155
        drawing.add(Rect(left, 33, 144, 51, 5, 5, fillColor=colors.white, strokeColor=RULE))
        drawing.add(
            String(left + 8, 67, label, fontName="Helvetica-Bold", fontSize=10, fillColor=INK)
        )
        drawing.add(
            String(left + 8, 52, detail, fontName="Helvetica", fontSize=8.6, fillColor=MUTED)
        )
        drawing.add(
            String(left + 8, 41, second_line, fontName="Helvetica", fontSize=8.6, fillColor=MUTED)
        )
        if index < len(nodes) - 1:
            end = left + 153
            drawing.add(Line(left + 145, 59, end, 59, strokeColor=GREEN))
            drawing.add(
                Polygon([end - 3, 56, end, 59, end - 3, 62], fillColor=GREEN, strokeColor=GREEN)
            )
    drawing.add(
        String(
            12,
            15,
            "The photo, its digest and the result stay on the device.",
            fontName="Helvetica",
            fontSize=9.1,
            fillColor=GREEN,
        )
    )
    return drawing


def build(filename, title, label, total, story, *, margin=MARGIN):
    doc = SimpleDocTemplate(
        str(OUTPUT / filename),
        pagesize=A4,
        title=title,
        author="Surya Prasanth R",
        leftMargin=margin,
        rightMargin=margin,
        topMargin=43,
        bottomMargin=50,
    )

    def furniture(canvas, layout):
        canvas.setFillColor(GREEN)
        canvas.rect(0, HEIGHT - 8, WIDTH, 8, fill=1, stroke=0)
        canvas.setStrokeColor(RULE)
        canvas.line(margin, 37, WIDTH - margin, 37)
        canvas.setFillColor(MUTED)
        canvas.setFont("Vera", 8.5)
        canvas.drawString(margin, 24, label)
        canvas.drawRightString(WIDTH - margin, 24, f"{layout.page} / {total}")

    doc.build(story, onFirstPage=furniture, onLaterPages=furniture)
    if doc.page != total:
        raise ValueError(f"{filename} rendered as {doc.page} pages, expected {total}")


def render():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    proposal = (DOCS / "PROPOSAL_ONE_PAGE.md").read_text(encoding="utf-8").strip()
    heading, *paragraphs = proposal.split("\n\n")
    project, subtitle = heading.removeprefix("# ").split(": ", 1)
    proposal_story = [
        Paragraph("INDIAAI FELLOWSHIP / PROJECT PROPOSAL", KICKER),
        Paragraph(formatted(project), TITLE),
        Paragraph(formatted(subtitle), SUBTITLE),
        Paragraph(formatted(paragraphs[0]), BYLINE),
        *(Paragraph(formatted(paragraph), PROPOSAL_BODY) for paragraph in paragraphs[1:]),
    ]
    build(
        "PROPOSAL_ONE_PAGE.pdf",
        "Garima Raksha | Project proposal",
        "Garima Raksha  /  IndiaAI Fellowship proposal",
        1,
        proposal_story,
        margin=37,
    )

    figure = diagram()
    renderSVG.drawToFile(figure, str(OUTPUT / "architecture.svg"))
    summary = (OUTPUT / "PROJECT_SUMMARY.md").read_text(encoding="utf-8").strip().split("\n\n")
    title, subtitle, byline, *blocks = summary
    summary_story = [
        Paragraph("INDIAAI FELLOWSHIP / NOMINATION PROTOTYPE", KICKER),
        Paragraph(formatted(title.removeprefix("# ")), TITLE),
        Paragraph(formatted(subtitle), SUBTITLE),
        Paragraph(formatted(byline), BYLINE),
    ]
    for block in blocks:
        if block == "## On-device pipeline":
            summary_story.append(PageBreak())
        if block.startswith("## "):
            summary_story.append(Paragraph(formatted(block[3:]), SECTION))
        elif block.startswith("!["):
            summary_story.extend((figure, Spacer(1, 6)))
        else:
            summary_story.append(Paragraph(formatted(block), BODY))
    build(
        "PROJECT_SUMMARY.pdf",
        "Garima Raksha | Project summary",
        "Garima Raksha  /  Nomination prototype",
        2,
        summary_story,
    )


if __name__ == "__main__":
    render()
