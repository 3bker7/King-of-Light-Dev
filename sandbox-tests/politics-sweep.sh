#!/bin/bash
BUDGET=${1:-100}
cd /tmp
START=$(date +%s)
for seed in 7 13 17 5 777 4242 20261205; do
  for side in old both; do
    f=/tmp/pol-${side}${seed}.txt
    y=0; [ -f "$f" ] && y=$(tail -1 "$f" | cut -d' ' -f1)
    [ "${y:-0}" -ge 1000 ] && continue
    NOW=$(date +%s); LEFT=$(( BUDGET - (NOW - START) )); [ $LEFT -le 3 ] && { echo "budget spent"; exit 0; }
    PER=30; [ $LEFT -lt $PER ] && PER=$LEFT
    timeout $PER /tmp/devrepo/node_modules/.bin/tsx /tmp/pol${side}.ts $seed 1000 lowertax >/dev/null 2>&1
    ny=0; [ -f "$f" ] && ny=$(tail -1 "$f" | cut -d' ' -f1)
    echo "$side seed $seed: ${y:-0} -> ${ny:-0}"
  done
done
