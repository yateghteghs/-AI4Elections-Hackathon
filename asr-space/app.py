"""
AIVD speech-to-text service: N-ATLaS ASR models (Yoruba, Hausa, Igbo, Nigerian-accented English).

Runs as a free Hugging Face Space (Docker, CPU basic). The AIVD web app sends a short
voice recording (max 30 s) and gets back the text, which the voter checks before asking.

  POST /transcribe?lang=yo|ha|ig|en   body: multipart form with an "audio" file
  GET  /health                        -> which models are loaded

Privacy: audio is processed in memory (iPhone MP4 recordings briefly in a temporary file that is
deleted straight after decoding). Recordings and transcripts are never stored or logged.

Models (gated; the Space's HF_TOKEN must belong to an account that accepted their terms):
  NCAIR1/Yoruba-ASR, NCAIR1/Hausa-ASR, NCAIR1/Igbo-ASR, NCAIR1/NigerianAccentedEnglish
Attribution required by the N-ATLaS terms: "Awarri Technologies and the Federal Government
of Nigeria, developers of N-ATLaS".
"""
import os
import subprocess
import tempfile
import threading
import time
from collections import defaultdict, deque

import numpy as np
from fastapi import FastAPI, File, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

MODELS = {
    "yo": "NCAIR1/Yoruba-ASR",
    "ha": "NCAIR1/Hausa-ASR",
    "ig": "NCAIR1/Igbo-ASR",
    "en": "NCAIR1/NigerianAccentedEnglish",
}
MAX_BYTES = 3 * 1024 * 1024        # ~30 s of compressed audio is far smaller than this
MAX_SECONDS = 30                   # model context limit
RATE_LIMIT = int(os.environ.get("RATE_LIMIT_PER_MIN", "10"))
ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]
FAKE = os.environ.get("ASR_FAKE") == "1"   # tests only: no model download

app = FastAPI(title="AIVD speech-to-text (N-ATLaS)", docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS or ["*"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
    max_age=86400,
)

_pipes = {}
_lock = threading.Lock()


def get_pipe(lang):
    """Load each language model the first time it is needed (keeps start-up fast)."""
    if FAKE:
        return lambda audio: {"text": "[test transcript %s %.1fs]" % (lang, len(audio["raw"]) / 16000)}
    with _lock:
        if lang not in _pipes:
            from transformers import pipeline
            _pipes[lang] = pipeline(
                "automatic-speech-recognition",
                model=MODELS[lang],
                token=os.environ.get("HF_TOKEN"),
                device=-1,
            )
        return _pipes[lang]


def _ffmpeg(src_args, data=None):
    return subprocess.run(
        ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error"] + src_args +
        ["-t", str(MAX_SECONDS), "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1"],
        input=data, capture_output=True, timeout=30,
    )


def decode(data: bytes) -> np.ndarray:
    """Any browser recording (webm/opus, mp4/aac from iPhones, ogg, wav) -> 16 kHz mono float32."""
    proc = _ffmpeg(["-i", "pipe:0"], data)
    if proc.returncode != 0 or not proc.stdout:
        # MP4 keeps its index at the end, so it can't be read from a stream: decode from a
        # temporary file that is deleted as soon as decoding finishes.
        with tempfile.NamedTemporaryFile(suffix=".audio") as f:
            f.write(data)
            f.flush()
            proc = _ffmpeg(["-i", f.name])
    if proc.returncode != 0 or not proc.stdout:
        raise HTTPException(400, "Could not read the recording. Please try again.")
    return np.frombuffer(proc.stdout, dtype=np.float32)


_hits = defaultdict(deque)


def rate_limited(ip: str) -> bool:
    now = time.time()
    q = _hits[ip]
    while q and now - q[0] > 60:
        q.popleft()
    if len(q) >= RATE_LIMIT:
        return True
    q.append(now)
    return False


@app.get("/")
@app.get("/health")
def health():
    return {"ok": True, "service": "AIVD speech-to-text", "models": MODELS, "loaded": sorted(_pipes) if not FAKE else ["fake"],
            "credit": "Awarri Technologies and the Federal Government of Nigeria, developers of N-ATLaS"}


@app.post("/transcribe")
async def transcribe(request: Request, lang: str = Query("en"), audio: UploadFile = File(...)):
    if lang not in MODELS:
        raise HTTPException(400, "Unsupported language. Use one of: " + ", ".join(MODELS))
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "?")).split(",")[0].strip()
    if rate_limited(ip):
        raise HTTPException(429, "Too many recordings in a short time. Please wait a minute.")
    data = await audio.read(MAX_BYTES + 1)
    if not data:
        raise HTTPException(400, "The recording is empty.")
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The recording is too long. Please keep it under 30 seconds.")
    samples = decode(data)
    seconds = len(samples) / 16000
    if seconds < 0.3:
        raise HTTPException(400, "The recording is too short. Hold the button and speak your question.")
    started = time.time()
    result = get_pipe(lang)({"raw": samples, "sampling_rate": 16000})
    text = (result.get("text") or "").strip()
    return {"text": text, "lang": lang, "model": MODELS[lang], "seconds": round(seconds, 1),
            "took": round(time.time() - started, 1)}
