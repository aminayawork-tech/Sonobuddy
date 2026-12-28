printf '%s\n' "$@" | xargs -P4 -I{} sh -c 'timeout 90 node lesson.js {} sheet > sh-{}.log 2>&1; echo {} $?; grep -iE "error|missing|throw|FAIL" sh-{}.log | head -3 | cut -c1-220'
