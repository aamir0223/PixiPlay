#!/bin/sh
# Builds preview/index.html from template.html plus the app's real game rules
# (src/logic.js) and save format (src/progress.js), with import/export removed.
cd "$(dirname "$0")"
cat ../src/logic.js ../src/progress.js | grep -v "^import " | sed 's/^export //' > .logic.tmp
awk 'FNR==NR{logic=logic $0 "\n"; next} /\/\*LOGIC\*\//{printf "%s", logic; next} {print}' .logic.tmp template.html > index.html
rm .logic.tmp
