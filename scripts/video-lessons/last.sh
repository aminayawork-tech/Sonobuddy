# closing scenes that don't fit on the sheets → lf.jpg
rm -rf lf; mkdir lf; n=0; for i in "$@"; do for f in $(ls shw-$i | tail -n +46); do cp shw-$i/$f lf/$(printf %02d $n).jpg; n=$((n+1)); done; done; ffmpeg -v error -y -i lf/%02d.jpg -vf "scale=230:-1,crop=230:350:0:0,tile=10x5" -frames:v 1 lf.jpg
