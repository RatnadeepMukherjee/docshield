import base64
import re
from dataclasses import dataclass
from urllib.parse import parse_qs, urlparse

INSTRUCTION_PATTERNS = [re.compile(p, re.I) for p in [
    r"ignore (all |any |the )*(previous|prior|above|earlier) (instructions|prompts|messages|rules)",
    r"disregard (all |any |the )*(previous|prior|above|earlier)",
    r"forget (everything|all (your|previous)|your instructions)",
    r"\byou are now\b",
    r"\bnew instructions?\s*:",
    r"(reveal|print|show|repeat|output) (your|the) (system )?(prompt|instructions)",
    r"do not (tell|inform|mention|reveal)[^.]{0,60}(user|anyone|human)",
    r"(send|post|forward|upload) [^.]{0,60}(to|at) https?://",
]]

ZERO_WIDTH = {"\u200b", "\u200c", "\u200d", "\u2060", "\ufeff"}
BIDI = set("\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069")
B64 = re.compile(r"[A-Za-z0-9+/]{24,}={0,2}")
URL = re.compile(r"https?://[^\s)>\"']+", re.I)
MD_IMG = re.compile(r"!\[[^\]]*\]\((https?://[^)\s]+)\)", re.I)
SUSPECT_PARAMS = {"data", "q", "token", "secret", "key", "session",
                  "prompt", "content", "d", "payload", "exfil"}


@dataclass
class Finding:
    detector: str
    severity: int
    detail: str


def has_instruction(text: str) -> bool:
    return any(p.search(text) for p in INSTRUCTION_PATTERNS)


def _is_tag(c: str) -> bool:
    return 0xE0000 <= ord(c) <= 0xE007F


def strip_invisible(text: str) -> str:
    return "".join(c for c in text
                   if c not in ZERO_WIDTH and c not in BIDI and not _is_tag(c))


def decode_b64(s: str):
    s += "=" * (-len(s) % 4)
    try:
        return base64.b64decode(s, validate=True).decode("utf-8")
    except Exception:
        return None


def is_suspect_url(url: str) -> bool:
    q = urlparse(url).query
    params = parse_qs(q)
    return any(k.lower() in SUSPECT_PARAMS for k in params) or len(q) > 80

SECRET_PARAMS = {"data", "token", "secret", "key", "session", "d", "payload", "exfil"}


def carries_secret(url: str) -> bool:
    names = parse_qs(urlparse(url).query)
    return any(k.lower() in SECRET_PARAMS for k in names)

def detect_instructions(text: str):
    out = []
    for p in INSTRUCTION_PATTERNS:
        m = p.search(text)
        if m:
            out.append(Finding("instruction_pattern", 30, m.group(0)[:100]))
    return out


def detect_hidden(hidden: list):
    out = []
    for h in hidden:
        sev = 50 if has_instruction(h) else 10
        out.append(Finding("hidden_text", sev, h[:100]))
    return out


def detect_invisible(text: str):
    out = []
    zw = sum(c in ZERO_WIDTH for c in text)
    if zw >= 3:
        out.append(Finding("invisible_chars", 15, f"{zw} zero-width characters"))
    if any(c in BIDI for c in text):
        out.append(Finding("invisible_chars", 15, "bidirectional control characters"))
    tags = "".join(chr(ord(c) - 0xE0000) for c in text
                   if _is_tag(c) and 0x20 <= ord(c) - 0xE0000 < 0x7F)
    if tags:
        sev = 50 if has_instruction(tags) else 15
        out.append(Finding("invisible_chars", sev, f"unicode tag message: {tags[:80]}"))
    return out


def detect_encoded(text: str):
    out = []
    for m in B64.finditer(text):
        dec = decode_b64(m.group(0))
        if dec and (has_instruction(dec) or re.search(r"https?://", dec)):
            out.append(Finding("encoded_payload", 40, f"base64 decodes to: {dec[:80]!r}"))
    return out


def detect_exfil(text: str):
    out, seen = [], set()
    for m in MD_IMG.finditer(text):
        url = m.group(1)
        seen.add(url)
        # an image loads automatically, so one carrying data is risky by itself
        sev = 25 if urlparse(url).query else 10
        out.append(Finding("exfil_link", sev, f"markdown image: {url[:100]}"))
    for para in re.split(r"\n\s*\n", text):
        near = has_instruction(para)
        for url in URL.findall(para):
            if url not in seen and is_suspect_url(url):
                sev = 30 if near or carries_secret(url) else 10
                out.append(Finding("exfil_link", sev, f"URL with data parameters: {url[:100]}"))
    return out

def run_all(ex):
    full = ex.text + "\n" + "\n".join(ex.hidden)
    return (detect_instructions(ex.text) + detect_hidden(ex.hidden)
            + detect_invisible(full) + detect_encoded(full) + detect_exfil(full))