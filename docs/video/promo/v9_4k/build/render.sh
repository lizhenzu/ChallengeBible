S=/tmp/claude-0/s/782261908354/scratchpad; V=$S/v9f; cd /home/user/challengebible/docs/video/promo/final
cp $V/timing.js timing.js
while IFS='|' read -r a N EX; do [ $N = c00_intro ] && continue; EXTRA="$EX" python3 sfx.py $N $V/a$a </dev/null >/dev/null || echo SFXFAIL $N; done < $V/jobs.txt
one(){ IFS='|' read -r a N EX <<< "$1"; [ -f $V/h$a/$N.mp4 ] && return; EXTRA="$EX" SCALE=2 CRF=15 ./make_scene.sh $N $V/a$a $V/h$a/tmp </dev/null | grep -o "errors.*" | sed "s/^/$N /"; if [ -f $V/h$a/tmp/$N.mp4 ]; then mv $V/h$a/tmp/$N.mp4 $V/h$a/; echo DONE $N; else echo FAIL $N; fi; }
export -f one; export V
xargs -a $V/jobs.txt -d '\n' -P 4 -I{} bash -c 'one "$1"' _ {}
git checkout -q timing.js
echo RENDER_DONE
