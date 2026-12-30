set -e
S=/tmp/claude-0/s/782261908354/scratchpad; V=$S/v8f; F=/home/user/challengebible/docs/video/promo/final; B=$F/확인본/서연/v31/백업; cd $F
for a in 1 2 3 4; do NO_NUM=1 TIMF=$V/timing.js python3 $S/v3/mk.py $a $V/h$a $V/out/제${a}막_합체본.mp4 | tail -2
  if [ $a = 1 ]; then DELAY=7.6 FADEIN=2.5 ATT=15 REL=500 RATIO=2 LN2=1 ./bgm_mix_act.sh $V/out/제1막_최종.mp4 ../bgm/1막.mp3 $V/out/act1.mp4; else ./bgm_mix_act.sh $V/out/제${a}막_최종.mp4 $( [ $a = 2 ] && echo $V/bgm2.mp3 || echo ../bgm/${a}막.mp3 ) $V/out/act$a.mp4; fi
done
A="aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS"; P="setsar=1,fps=30,format=yuv420p,setpts=PTS-STARTPTS"
d(){ ffprobe -v error -select_streams v:0 -show_entries stream=duration -of csv=p=0 "$1"; }
T="$B/서연_제0막_타이머_v2_저해상도.mp4"; O=$V/out
ffmpeg -nostdin -v error -y -i "$T" -i $O/act1.mp4 -i $O/act2.mp4 -i $O/act3.mp4 -i $O/act4.mp4 -filter_complex "[0:v]$P[v0];[1:v]$P[v1];[2:v]$P[v2];[3:v]$P[v3];[4:v]$P[v4];[0:a]$A,apad,atrim=0:5[a0];[1:a]$A,apad,atrim=0:$(d $O/act1.mp4)[a1];[2:a]$A,apad,atrim=0:$(d $O/act2.mp4)[a2];[3:a]$A,apad,atrim=0:$(d $O/act3.mp4)[a3];[4:a]$A,apad,atrim=0:$(d $O/act4.mp4)[a4];[v0][a0][v1][a1][v2][a2][v3][a3][v4][a4]concat=n=5:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 8 -preset veryfast -g 15 -c:a aac -b:a 192k $O/base6.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 $O/base6.mp4
