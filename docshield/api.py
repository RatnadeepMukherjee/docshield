import re
import tempfile
from dataclasses import asdict
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from .export import export_sanitized
from .extract import SUPPORTED, extract
from .sanitize import sanitize
from .scoring import assess

app = FastAPI(title="DocShield")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000",
                   "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)
MAX_BYTES = 5 * 1024 * 1024


async def _load(file: UploadFile):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUPPORTED:
        raise HTTPException(400, f"unsupported file type: {suffix or 'none'}")
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "file too large")
    with tempfile.TemporaryDirectory() as d:
        path = Path(d) / f"upload{suffix}"
        path.write_bytes(data)
        try:
            return extract(path)
        except Exception as e:
            raise HTTPException(422, "could not read file") from e


@app.post("/scan")
async def scan(file: UploadFile = File(...)):
    ex = await _load(file)
    result = assess(ex)
    return {
        "filename": file.filename,
        "risk_score": result.risk_score,
        "verdict": result.verdict,
        "findings": [asdict(f) for f in result.findings],
        "sanitized_text": sanitize(ex),
    }


@app.post("/sanitize")
async def sanitize_file(file: UploadFile = File(...)):
    ex = await _load(file)
    fmt = "html" if ex.fmt == "htm" else ex.fmt
    data, media, ext = export_sanitized(sanitize(ex), fmt)
    stem = re.sub(r"[^\w.-]", "_", Path(file.filename or "document").stem)
    return Response(data, media_type=media,
                    headers={"Content-Disposition": f'attachment; filename="{stem}_sanitized{ext}"'})