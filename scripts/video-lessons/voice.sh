# voice.sh <outname>: same picture, voice from the master, one channel, so the encoder cannot make one-ear pops
n=$1; [ -f v2/$n.mp4 ] || { echo "NOMASTER $n"; exit; }
ffmpeg -v error -y -i v2/app-$n.mp4 -i v2/$n.mp4 -map 0:v -map 1:a -c:v copy -af "pan=mono|c0=c0" -c:a aac -b:a 96k -movflags +faststart v2/tmp-$n.mp4 && mv v2/tmp-$n.mp4 v2/app-$n.mp4
