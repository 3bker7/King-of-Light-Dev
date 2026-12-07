#!/bin/bash
# Politics sweep driver: advance the LEAST advanced unfinished kingdom first,
# so every kingdom keeps moving and the slow ones are not starved.
BUDGET=${1:-100}
cd /tmp
START=$(date +%s)
while :; do
  list=""
  for seed in 7 13 17 5 777 4242 20261205; do
    for side in old both; do
      f=/tmp/pol-${side}${seed}.txt
      y=0; [ -f "$f" ] && y=$(tail -1 "$f" | cut -d' ' -f1)
      [ "${y:-0}" -ge 1000 ] && continue
      list="$list ${y:-0}:$side:$seed"
    done
  done
  [ -z "$list" ] && { echo "ALL FOURTEEN AT 1000"; exit 0; }
  entry=$(echo $list | tr ' ' '\n' | sort -t: -k1,1n | head -1)
  y=${entry%%:*}; rest=${entry#*:}; side=${rest%%:*}; seed=${rest#*:}
  NOW=$(date +%s); LEFT=$(( BUDGET - (NOW - START) )); [ $LEFT -le 3 ] && { echo "budget spent"; exit 0; }
  PER=${SLICE:-30}; [ $LEFT -lt $PER ] && PER=$LEFT
  timeout $PER /tmp/devrepo/node_modules/.bin/tsx /tmp/pol${side}.ts $seed 1000 lowertax >/dev/null 2>&1
  ny=0; [ -f "/tmp/pol-${side}${seed}.txt" ] && ny=$(tail -1 "/tmp/pol-${side}${seed}.txt" | cut -d' ' -f1)
  echo "$side seed $seed: $y -> ${ny:-0}"
done
