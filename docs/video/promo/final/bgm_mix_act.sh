#!/bin/bash
# 막 영상에 배경음악 입히기 (12-12 사용자: 특별한 말 없으면 항상 음악을 넣어 만든다)
# 사용: ./bgm_mix_act.sh <음악 없는 막 영상 mp4> <음악 mp3> <출력 mp4>
# 음악 -8dB · 목소리 때 눌림(ratio 2, 말할 때 목소리가 음악보다 약 15dB 크게) · 시작 1.2초 페이드인 · 끝 3.5초 페이드아웃 · 전체 -16 LUFS · 48kHz. 영상은 그대로 복사.
V=${1:?}; M=${2:?}; O=${3:?}
# 눌림 설정: 기본값은 2막부터(펌핑 적게). 1막은 ATT=15 REL=500 RATIO=2 로 만들었음
ATT=${ATT:-30}; REL=${REL:-1500}; RATIO=${RATIO:-1.6}
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); FO=$(python3 -c "print($DUR-3.5)")
ffmpeg -y -loglevel error -i "$V" -i "$M" -filter_complex "[1:a]atrim=0:$DUR,asetpts=PTS-STARTPTS,volume=-8dB,afade=t=in:st=0:d=1.2,afade=t=out:st=$FO:d=3.5[bg];[0:a]asplit=2[vo][key];[bg][key]sidechaincompress=threshold=0.02:ratio=$RATIO:attack=$ATT:release=$REL:makeup=1[duck];[vo][duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,alimiter=limit=0.89:level=disabled,aresample=48000[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$O"
