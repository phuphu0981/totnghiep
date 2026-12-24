"""Thu giọng đọc của /chill bằng VieNeu-TTS chạy tại máy: public/chill/voice/<file>.mp3.

    /var/www/html/muse/vieneu/venv/bin/python scripts/voice.py [phần/tổng]

Câu đã có file thì bỏ qua, file không còn dùng thì báo ra. Chạy hai tiến trình cho nhanh: 0/2 và 1/2.
"""
import json, os, subprocess, sys, tempfile
from pathlib import Path

from vieneu import Vieneu

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/chill/voice"
# giọng miền Bắc, mỗi nhân vật một giọng
VOICE = {
    "tell": "Ngọc Linh", "phu": "Hải Đăng",
    "me-nam": "Quốc Tuấn", "me-nu": "Trúc Ly",
    "p1-nam": "Phạm Tuyên", "p1-nu": "Ngọc Huyền",
    "p2-nam": "Adam bựa", "p2-nu": "Đoan Trang",
    "p3-nam": "Thanh Bình", "p3-nu": "Quỳnh Anh",
}
# cắt khoảng lặng hai đầu, đưa về cùng độ to
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04"
FILTER = f"{TRIM},areverse,{TRIM},areverse,loudnorm=I=-17:TP=-1.5:LRA=11"

part, total = map(int, (sys.argv[1] if len(sys.argv) > 1 else "0/1").split("/"))
jobs = json.loads(subprocess.check_output(["node", "--no-warnings", ROOT / "scripts/voice.mjs"], text=True))
OUT.mkdir(parents=True, exist_ok=True)
if stale := {p.stem for p in OUT.glob("*.mp3")} - {j["file"] for j in jobs}:
    print("không còn dùng:", *sorted(stale))
todo = [j for j in jobs[part::total] if not (OUT / f"{j['file']}.mp3").exists()]
print(len(jobs), "câu, còn phải thu", len(todo), flush=True)
tts = Vieneu() if todo else None
for i, j in enumerate(todo, 1):
    out = OUT / f"{j['file']}.mp3"
    with tempfile.TemporaryDirectory() as tmp:
        wav, mp3 = f"{tmp}/a.wav", f"{tmp}/a.mp3"
        tts.save(tts.infer(j["text"], voice=VOICE[j["role"]]), wav)
        subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-af", FILTER, "-ar", "24000", "-ac", "1", "-b:a", "40k", mp3], check=True)
        half = out.with_suffix(".part")  # đổi tên sau cùng: dừng giữa chừng không để lại file hỏng
        half.write_bytes(Path(mp3).read_bytes()); os.replace(half, out)
    print(f"{i}/{len(todo)} {j['role']}: {j['text']}", flush=True)
