import re

from .detectors import (B64, MD_IMG, URL, decode_b64, has_instruction,
                        is_suspect_url, strip_invisible)

REMOVED = "[removed: suspected prompt injection]"


def _clean_sentences(text: str) -> str:
    lines = []
    for line in text.split("\n"):
        parts = re.split(r"(?<=[.!?])\s+", line)
        parts = [REMOVED if has_instruction(p) else p for p in parts]
        lines.append(" ".join(parts))
    return "\n".join(lines)


def _clean_b64(m):
    dec = decode_b64(m.group(0))
    if dec and (has_instruction(dec) or re.search(r"https?://", dec)):
        return "[removed: encoded payload]"
    return m.group(0)


def sanitize(extracted) -> str:
    t = strip_invisible(extracted.text)       # hidden text is already excluded
    t = MD_IMG.sub("[removed image link]", t)
    t = URL.sub(lambda m: "[removed link]" if is_suspect_url(m.group(0)) else m.group(0), t)
    t = B64.sub(_clean_b64, t)
    return _clean_sentences(t)