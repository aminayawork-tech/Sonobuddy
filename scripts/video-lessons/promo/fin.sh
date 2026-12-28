cd /tmp/claude-0/s/198637314403/scratchpad/promo
while pgrep -f "rp.js video" >/dev/null; do sleep 2; done
printf "file 'part0.mp4'\nfile 'part1.mp4'\nfile 'part2.mp4'\n" > l.txt; ffmpeg -v error -y -f concat -safe 0 -i l.txt -c copy pic.mp4
ffmpeg -v error -y -i voice.wav vo.wav; bash ../music/song.sh vo.wav pic.mp4 ../music/show.wav SonoBuddy-Registry-Prep-new-video-lessons.mp4 0 -26.5
cat rp?.log; F=SonoBuddy-Registry-Prep-new-video-lessons.mp4; ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 $F; ls -la $F; ffmpeg -i $F -af ebur128=peak=true -vf blackdetect=d=0.1:pix_th=.03 -f null - 2>&1 | grep -E " I:|Peak:|black_start" | tail -3
ffmpeg -v error -y -i $F -vf "fps=1/2.2,scale=200:-1,tile=10x2" -frames:v 1 final.jpg; ffmpeg -v error -y -i $F -ar 16000 -ac 1 f.wav; cd ../tts; ve/bin/python hear.py ../promo/f.wav
