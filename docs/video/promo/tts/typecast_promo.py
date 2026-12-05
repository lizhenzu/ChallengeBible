#!/usr/bin/env python3
"""Typecast 음성(TTS) 일괄 생성 — 도전!!!성경미션 영상 2용

사용법 (PC 터미널):
  1) pip install requests
  2) 키를 환경 변수에 넣기 (키는 이 PC에서만 쓰입니다)
       Windows PowerShell:  $env:TYPECAST_API_KEY = "여기에_키"
       Mac / Linux:         export TYPECAST_API_KEY="여기에_키"
  3) python typecast_promo.py voices                 # 쓸 수 있는 목소리 목록 보기
  4) python typecast_promo.py test  VOICE_ID         # 첫 문장만 만들어 목소리 확인 (test.mp3)
  5) python typecast_promo.py make  VOICE_ID         # lines.csv 의 모든 문장을 out/ 폴더에 생성
  옵션:  --tempo 0.9      속도(기본 1.0, 보통의 90%면 0.9)
         --only m02_1     그 파일 한 개만 다시 만들기 (여러 개는 쉼표로: --only m07_0,m07_1)
         --model ssfm-v30 모델 이름 바꾸기(기본 ssfm-v30)
이미 만든 파일은 건너뜁니다. 오류가 나면 서버가 알려 준 글을 그대로 보여 줍니다.
"""
import argparse, csv, os, sys, time
import requests

BASE = "https://api.typecast.ai"
KEY = os.environ.get("TYPECAST_API_KEY", "").strip()
HEAD = {"X-API-KEY": KEY}

def need_key():
    if not KEY:
        sys.exit("환경 변수 TYPECAST_API_KEY 가 비어 있습니다. 위 사용법 2)를 먼저 하세요.")

def list_voices():
    need_key()
    for path in ("/v3/voices", "/v2/voices", "/v1/voices"):
        r = requests.get(BASE + path, headers=HEAD, timeout=30)
        if r.status_code == 200:
            data = r.json()
            items = data if isinstance(data, list) else data.get("result") or data.get("voices") or data.get("items") or []
            print(f"[{path}] {len(items)}개")
            for v in items:
                name = v.get("voice_name") or v.get("name") or ""
                vid = v.get("voice_id") or v.get("id") or ""
                extra = {k: v[k] for k in ("gender", "age", "language", "model", "models") if k in v}
                print(f"- {name}  |  {vid}  |  {extra}")
            return
        print(f"[{path}] {r.status_code} {r.text[:200]}")
    sys.exit("목소리 목록을 불러오지 못했습니다. 위 메시지를 알려 주세요.")

def synth(voice_id, text, model, tempo, out_path):
    body = {"voice_id": voice_id, "text": text, "model": model, "language": "kor",
            "output": {"audio_format": "mp3", "audio_tempo": tempo}}
    for attempt in range(3):
        r = requests.post(BASE + "/v1/text-to-speech", headers={**HEAD, "Content-Type": "application/json"}, json=body, timeout=120)
        if r.status_code == 200:
            with open(out_path, "wb") as f:
                f.write(r.content)
            return True
        if r.status_code == 422 and attempt == 0:   # 필드 이름이 다르면 최소 형태로 재시도
            print("  422 →", r.text[:300], "\n  최소 요청으로 다시 시도")
            body = {"voice_id": voice_id, "text": text, "model": model}
            continue
        if r.status_code in (429, 500, 502, 503):
            time.sleep(2 + attempt * 3); continue
        print(f"  실패 {r.status_code}: {r.text[:400]}")
        return False
    return False

def read_lines(csv_name="promo_lines.csv"):
    p = csv_name if os.path.isabs(csv_name) else os.path.join(os.path.dirname(os.path.abspath(__file__)), csv_name)
    with open(p, encoding="utf-8-sig", newline="") as f:
        return [(r["file"], r["text"]) for r in csv.DictReader(f)]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["voices", "test", "make"])
    ap.add_argument("voice_id", nargs="?")
    ap.add_argument("--tempo", type=float, default=1.0)
    ap.add_argument("--model", default="ssfm-v30")
    ap.add_argument("--only")
    ap.add_argument("--csv", default="promo_lines.csv", help="대본 CSV 파일(기본 promo_lines.csv, 어른용은 promo_lines_adult_v1.csv)")
    ap.add_argument("--out", default="out_promo", help="저장 폴더")
    a = ap.parse_args()
    if a.cmd == "voices":
        return list_voices()
    need_key()
    if not a.voice_id:
        sys.exit("VOICE_ID 를 적어 주세요. (python typecast_promo.py voices 로 확인)")
    lines = read_lines(a.csv)
    if a.cmd == "test":
        name, text = lines[0]
        print("시험 문장:", text)
        ok = synth(a.voice_id, text, a.model, a.tempo, "test.mp3")
        print("test.mp3 생성" if ok else "실패")
        return
    os.makedirs(a.out, exist_ok=True)
    done = fail = 0
    for name, text in lines:
        _only = [x.strip() for x in a.only.split(",")] if a.only else []
        if _only and name not in _only and name.replace(".mp3", "") not in _only:
            continue
        path = os.path.join(a.out, name)
        if os.path.exists(path) and os.path.getsize(path) > 1000 and not a.only:
            continue
        print(name, "→", text)
        if synth(a.voice_id, text, a.model, a.tempo, path):
            done += 1
        else:
            fail += 1
    print(f"\n완료 {done}개, 실패 {fail}개. out_promo/ 폴더를 올려 주세요.")

if __name__ == "__main__":
    main()
