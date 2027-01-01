cd /tmp/claude-0/s/198637314403/scratchpad/yt; mkdir -p ../basics-videos
one(){ k=$1; o=$2; mus=$3; node lesson.js $k video 0 6 v2/$k-pic.mp4 || { echo FAIL $k; return; }
ffmpeg -v error -y -i au-$k/all.mp3 -af "adelay=100:all=1" -ar 48000 v2/$k-vo.wav; bash ../music/song.sh v2/$k-vo.wav v2/$k-pic.mp4 ../music/show.wav ../basics-videos/$o.mp4 $mus -26.5
F=../basics-videos/$o.mp4; echo "$o $(ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 $F|tr '\n' ' ') $(ffmpeg -i $F -af ebur128=peak=true -vf blackdetect=d=0.1:pix_th=.03 -f null - 2>&1 | grep -E ' I:|Peak:|black_start'|tail -3|tr '\n' ' ') $(ls -la $F|awk '{print $5}')"; }
export -f one; printf '%s\n' "basgb 1-gallbladder-ultrasound 0" "basdv 2-leg-vein-ultrasound 0" "basov 3-ovary-ultrasound 0" "baskd 4-kidney-ultrasound 0" "basth 5-thyroid-ultrasound 0" "basao 6-aorta-ultrasound 0" | xargs -P4 -L1 bash -c 'one $0 $1 $2'; echo ALLDONE
