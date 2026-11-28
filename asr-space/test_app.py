"""Checks the speech service with a stand-in model (no download, no Hugging Face token needed).
   pip install fastapi==0.115.6 python-multipart==0.0.20 "numpy<2.2" httpx   (and ffmpeg on PATH)
   python asr-space/test_app.py
"""
import os, sys, subprocess, tempfile
os.environ["ASR_FAKE"] = "1"; os.environ["ALLOWED_ORIGINS"] = "https://aivd-five.vercel.app"; os.environ["RATE_LIMIT_PER_MIN"] = "5"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fastapi.testclient import TestClient
import app as asr
c = TestClient(asr.app)
sp = tempfile.mkdtemp()
def tone(name, seconds, codec):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                    "sine=frequency=300:duration=%s" % seconds, "-c:a", codec, os.path.join(sp, name)], check=True)
tone("clip.webm", 4, "libopus"); tone("tiny.webm", 0.1, "libopus"); tone("long.m4a", 45, "aac")
def post(lang, f, ip="1.1.1.1"):
    return c.post("/transcribe?lang=" + lang, files={"audio": (os.path.basename(f), open(f, "rb"))}, headers={"x-forwarded-for": ip, "origin": "https://aivd-five.vercel.app"})
checks = []
r = c.get("/health"); checks.append(("health ok + credit", r.status_code == 200 and "N-ATLaS" in r.json()["credit"]))
r = post("yo", sp + "/clip.webm"); checks.append(("webm/opus Yoruba transcribed (4s)", r.status_code == 200 and r.json()["seconds"] == 4.0 and r.json()["model"] == "NCAIR1/Yoruba-ASR"))
checks.append(("CORS allows the AIVD site", r.headers.get("access-control-allow-origin") == "https://aivd-five.vercel.app"))
r = post("ha", sp + "/long.m4a", "2.2.2.2"); checks.append(("mp4/aac (iPhone) accepted and cut to 30s", r.status_code == 200 and r.json()["seconds"] == 30.0))
r = post("ig", sp + "/tiny.webm", "3.3.3.3"); checks.append(("too-short recording rejected", r.status_code == 400))
r = post("fr", sp + "/clip.webm", "3.3.3.3"); checks.append(("unsupported language rejected", r.status_code == 400))
open(sp + "/junk.webm", "wb").write(b"not audio at all")
r = post("en", sp + "/junk.webm", "3.3.3.3"); checks.append(("non-audio rejected cleanly", r.status_code == 400 and "recording" in r.json()["detail"]))
open(sp + "/big.webm", "wb").write(b"0" * (3 * 1024 * 1024 + 10))
r = post("en", sp + "/big.webm", "4.4.4.4"); checks.append(("oversized upload rejected", r.status_code == 413))
codes = [post("en", sp + "/clip.webm", "9.9.9.9").status_code for _ in range(7)]
checks.append(("rate limit after 5 per minute", codes[:5] == [200] * 5 and codes[5] == 429))
r = c.options("/transcribe", headers={"origin": "https://evil.example", "access-control-request-method": "POST"})
checks.append(("other websites refused by CORS", r.headers.get("access-control-allow-origin") is None))
for n, ok in checks: print(("PASS  " if ok else "FAIL  ") + n)
print("ASR service checks: %d/%d" % (sum(ok for _, ok in checks), len(checks)))
sys.exit(0 if all(ok for _, ok in checks) else 1)
