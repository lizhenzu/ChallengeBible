S=/tmp/claude-0/s/782261908354/scratchpad; V=$S/v8f; cd /home/user/challengebible/docs/video/promo/final
cp $V/timing.js timing.js
while IFS='|' read -r a N EX; do [ $N = c00_intro ] && continue; EXTRA="$EX" python3 sfx.py $N $V/a$a </dev/null >/dev/null || echo SFXFAIL $N; done < $V/jobs_r.txt
one(){ IFS='|' read -r a N EX <<< "$1"; EXTRA="$EX" LOW=1 CRF=20 ./make_scene.sh $N $V/a$a $V/h$a </dev/null | grep -o "errors.*" | sed "s/^/$N /"; [ -f $V/h$a/$N.mp4 ] || echo FAIL $N; }
export -f one; export V
xargs -a $V/jobs_r.txt -d '\n' -P 3 -I{} bash -c 'one "$1"' _ {}
git checkout -q timing.js
echo RENDER_DONE
