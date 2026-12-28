until grep -q ALLDONE r15.log; do sleep 5; done
printf '%s\n' "swave spi-sound-wave-basics" "attn spi-attenuation" | xargs -P2 -L1 sh -c 'bash one.sh $0 $1 10' > r16.log 2>&1; echo ALLDONE >> r16.log
