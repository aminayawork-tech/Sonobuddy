# clash.sh <file>: insert, then rename any helper whose name is already taken
for n in $(seq 12); do python3 ins.py; e=$(node --check course.js 2>&1 | grep -oE "Identifier '[A-Za-z0-9]+'" | cut -d"'" -f2); [ -z "$e" ] && break; echo "rename $e"; perl -pi -e "s/(?<![\\w.'\"])$e(?![\\w'\"])/${e}X/g" $1; done; node --check course.js && echo SYNTAX ok
