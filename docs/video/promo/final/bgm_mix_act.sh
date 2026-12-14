#!/bin/bash
# 막 영상에 배경음악 입히기 (12-12 사용자: 특별한 말 없으면 항상 음악을 넣어 만든다)
# 사용: ./bgm_mix_act.sh <음악 없는 막 영상 mp4> <음악 mp3> <출력 mp4>
# 음악 -8dB · 목소리 때 눌림(ratio 2, 말할 때 목소리가 음악보다 약 15dB 크게) · 시작 1.2초 페이드인 · 끝 3.5초 페이드아웃 · 전체 -16 LUFS · 48kHz. 영상은 그대로 복사.
V=${1:?}; M=${2:?}; O=${3:?}
# 눌림 설정: 기본값은 2막부터(펌핑 적게). 1막은 ATT=15 REL=500 RATIO=2 로 만들었음
ATT=${ATT:-30}; REL=${REL:-1500}; RATIO=${RATIO:-1.6}
# 음악 시작 늦추기(9단계 12-14 사용자 · 1막: DELAY=7.6 FADEIN=2.5 — 인트로 제목이 펼쳐질 때 서서히). 기본값은 예전과 같음(0초 · 1.2초)
DELAY=${DELAY:-0}; FADEIN=${FADEIN:-1.2}; FCURVE=${FCURVE:-tri}
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); FO=$(python3 -c "print($DUR-3.5)"); MDUR=$(python3 -c "print($DUR-$DELAY)"); DMS=$(python3 -c "print(int(round($DELAY*1000)))")
FC="[1:a]atrim=0:$MDUR,asetpts=PTS-STARTPTS,volume=-8dB,adelay=${DMS}:all=1,afade=t=in:st=$DELAY:d=$FADEIN:curve=$FCURVE,afade=t=out:st=$FO:d=3.5[bg];[0:a]asplit=2[vo][key];[bg][key]sidechaincompress=threshold=0.02:ratio=$RATIO:attack=$ATT:release=$REL:makeup=1[duck];[vo][duck]amix=inputs=2:duration=first:normalize=0,loudnorm"
# LN2=1: 소리 크기 맞추기를 두 번(먼저 재고 → 전체를 같은 만큼 올림, linear). 조용한 인트로가 들썩이며 커지는 것을 막음(9단계 12-14, 1막)
LNX=""
if [ -n "$LN2" ]; then
  J=$(ffmpeg -nostats -i "$V" -i "$M" -filter_complex "${FC%%loudnorm*}loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | python3 -c "import sys,re,json;t=sys.stdin.read();d=json.loads(t[t.rindex('{'):t.rindex('}')+1]);print(':measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true'%(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset']))")
  LNX="$J"
fi
ffmpeg -y -loglevel error -i "$V" -i "$M" -filter_complex "[1:a]atrim=0:$MDUR,asetpts=PTS-STARTPTS,volume=-8dB,adelay=${DMS}:all=1,afade=t=in:st=$DELAY:d=$FADEIN:curve=$FCURVE,afade=t=out:st=$FO:d=3.5[bg];[0:a]asplit=2[vo][key];[bg][key]sidechaincompress=threshold=0.02:ratio=$RATIO:attack=$ATT:release=$REL:makeup=1[duck];[vo][duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11$LNX,alimiter=limit=0.89:level=disabled,aresample=48000[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$O"
