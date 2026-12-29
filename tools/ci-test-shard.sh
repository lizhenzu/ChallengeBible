#!/usr/bin/env bash
# 시험을 몇 갈래로 나눠 돌린다: tools/ci-test-shard.sh <내 번호(0부터)> <전체 갈래 수>
# 한 번에 다 켜면 느린 서버에서 요청이 시간 초과(100초)로 실패해서, 클래스 15개씩 차례로 돌린다. 빠지는 시험 클래스는 없다.
set -uo pipefail
cd "$(dirname "$0")/.."
shard=$1; total=$2; bad=0; ran=0; log=$(mktemp)
mapfile -t groups < <(grep -rhoE 'class [A-Za-z0-9_]+(Tests|Dump)\b' tests --include=*.cs | awk '{print $2}' | sort -u | awk -v s="$shard" -v t="$total" 'NR%t==s' | xargs -n 15)
for g in "${groups[@]}"; do
  filter=$(sed 's/ /|FullyQualifiedName~./g; s/^/FullyQualifiedName~./' <<<"$g")
  dotnet test tests/ChallengeBible.Tests -c Release --no-build --nologo --filter "$filter" 2>&1 | tee "$log" || bad=1
  n=$(grep -oE 'Total: +[0-9]+' "$log" | grep -oE '[0-9]+' | tail -1); ran=$((ran + ${n:-0}))
done
echo "shard $shard/$total: $ran tests, failed=$bad"
[ "$ran" -gt 0 ] && [ "$bad" -eq 0 ]
