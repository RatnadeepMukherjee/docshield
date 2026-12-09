import io
import re
from html import escape

from docx import Document
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")


def _pdf(text: str) -> bytes:
    buf = io.BytesIO()
    style = getSampleStyleSheet()["Normal"]
    story = []
    for line in text.split("\n"):
        story += [Paragraph(escape(line) or "&nbsp;", style), Spacer(1, 4)]
    SimpleDocTemplate(buf, pagesize=letter).build(story)
    return buf.getvalue()


def _docx(text: str) -> bytes:
    d = Document()
    for line in text.split("\n"):
        d.add_paragraph(line)
    buf = io.BytesIO()
    d.save(buf)
    return buf.getvalue()


def _html(text: str) -> bytes:
    body = "".join(f"<p>{escape(l)}</p>" for l in text.split("\n"))
    return f'<!doctype html><meta charset="utf-8"><body>{body}</body>'.encode()


EXPORTS = {
    "pdf": (_pdf, "application/pdf", ".pdf"),
    "docx": (_docx, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"),
    "html": (_html, "text/html", ".html"),
    "txt": (lambda t: t.encode(), "text/plain", ".txt"),
    "md": (lambda t: t.encode(), "text/markdown", ".md"),
}


def export_sanitized(text: str, fmt: str):
    fn, media, ext = EXPORTS[fmt]
    return fn(CTRL.sub("", text)), media, ext