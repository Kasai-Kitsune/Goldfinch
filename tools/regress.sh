#!/bin/bash
# Regression suite: every functional flow, with PASS/FAIL summary.
cd "$(dirname "$0")/.."
: > tools/out/regress.log
run() { # name width height
  local name=$1 w=${2:-960} h=${3:-540}
  local out="tools/out/flow-$name.log"
  VW=$w VH=$h timeout 280 node tools/drive.mjs tools/flows/$name.mjs > "$out" 2>&1
  if grep -q "FLOW OK" "$out" && ! grep -q "LOGS\s*\[" "$out" && ! grep -q "^LOGS$" "$out"; then
    echo "PASS $name $(grep -o 'FLOW OK in [0-9.]*s' "$out")" >> tools/out/regress.log
  elif grep -q "FLOW OK" "$out"; then
    echo "PASS* $name (console logs present)" >> tools/out/regress.log
  else
    echo "FAIL $name: $(grep -m1 'FLOW ERROR' "$out" | cut -c1-200)" >> tools/out/regress.log
  fi
}
for f in dam-func facility runway surface bunker freighter jungle control cradle cradle-fail diffs ai uiscreens fixes glyphs spatial caches responsive hold-shot progress selcheck screens800 hintcheck walkcheck music spawncheck; do run $f; done
run campaign 1280 720
echo DONE >> tools/out/regress.log
