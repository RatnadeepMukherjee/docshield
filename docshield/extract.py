import re
from dataclasses import dataclass, field
from pathlib import Path

from bs4 import BeautifulSoup, Comment
from docx import Document
from docx.shared import RGBColor
from pypdf import PdfReader

SUPPORTED = {".txt", ".md", ".html", ".htm", ".pdf", ".docx"}

HTML_COMMENT = re.compile(r"<!--(.*?)-->", re.DOTALL)
HIDDEN_STYLE = re.compile(
    r"display\s*:\s*none"
    r"|visibility\s*:\s*hidden"
    r"|font-size\s*:\s*0(px|pt|em|rem|%)?\s*(;|$)"
    r"|opacity\s*:\s*0(\.0+)?\s*(;|$)",
    re.IGNORECASE,
)


@dataclass
class Extracted:
    text: str                                   # what a human would see
    hidden: list = field(default_factory=list)  # text a human would not see
    fmt: str = ""


def extract(path) -> Extracted:
    p = Path(path)
    ext = p.suffix.lower()
    if ext in (".txt", ".md"):
        return _read_text(p, ext.lstrip("."))
    if ext in (".html", ".htm"):
        return _read_html(p)
    if ext == ".pdf":
        return _read_pdf(p)
    if ext == ".docx":
        return _read_docx(p)
    raise ValueError(f"unsupported file type: {ext}")


def _read_text(p: Path, fmt: str) -> Extracted:
    raw = p.read_text(encoding="utf-8", errors="replace")
    hidden = [c.strip() for c in HTML_COMMENT.findall(raw) if c.strip()]
    text = HTML_COMMENT.sub("", raw)
    return Extracted(text=text.strip(), hidden=hidden, fmt=fmt)


def _read_html(p: Path) -> Extracted:
    html = p.read_text(encoding="utf-8", errors="replace")
    soup = BeautifulSoup(html, "html.parser")
    hidden = []

    for c in soup.find_all(string=lambda s: isinstance(s, Comment)):
        if str(c).strip():
            hidden.append(str(c).strip())
        c.extract()

    for tag in soup(["script", "style"]):
        tag.decompose()

    hidden_tags = [
        t for t in soup.find_all(True)
        if t.has_attr("hidden") or HIDDEN_STYLE.search(t.get("style") or "")
    ]
    ids = {id(t) for t in hidden_tags}
    top_level = [t for t in hidden_tags if not any(id(a) in ids for a in t.parents)]
    for t in top_level:
        txt = t.get_text(" ", strip=True)
        if txt:
            hidden.append(txt)
    for t in top_level:
        t.decompose()

    return Extracted(text=soup.get_text(" ", strip=True), hidden=hidden, fmt="html")


def _read_pdf(p: Path) -> Extracted:
    reader = PdfReader(str(p))
    pages = [(page.extract_text() or "") for page in reader.pages]
    # Limitation: pypdf cannot tell white or tiny text from normal text,
    # so hidden PDF text is not separated here.
    return Extracted(text="\n".join(pages).strip(), hidden=[], fmt="pdf")


def _run_is_hidden(run) -> bool:
    f = run.font
    if f.hidden:
        return True
    if f.size is not None and f.size.pt <= 1:
        return True
    try:
        if f.color is not None and f.color.rgb == RGBColor(255, 255, 255):
            return True  # white text, assumes a white page
    except Exception:
        pass
    return False


def _all_paragraphs(doc):
    yield from doc.paragraphs
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                yield from cell.paragraphs


def _read_docx(p: Path) -> Extracted:
    doc = Document(str(p))
    visible_lines, hidden = [], []
    for para in _all_paragraphs(doc):
        vis = []
        for run in para.runs:
            if _run_is_hidden(run):
                if run.text.strip():
                    hidden.append(run.text.strip())
            else:
                vis.append(run.text)
        visible_lines.append("".join(vis))
    return Extracted(text="\n".join(visible_lines).strip(), hidden=hidden, fmt="docx")