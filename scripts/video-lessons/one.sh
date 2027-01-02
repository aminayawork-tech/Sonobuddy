# one.sh <lesson> <outname> <posterSec>: render, add voice, make the app copy
L=$1;O=$2;N=$(node -p "require('./$L-script.js').length")
node lesson.js $L video 0 $N v2/$L-v.mp4 && ffmpeg -v error -y -i v2/$L-v.mp4 -i au-$L/all.mp3 -map 0:v -filter_complex "[1:a]aresample=48000,adelay=100:all=1,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,alimiter=limit=0.8:level=false,apad,aformat=channel_layouts=stereo[a]" -map "[a]" -c:v copy -c:a aac -aac_coder fast -b:a 256k -shortest -movflags +faststart v2/$O.mp4
ffmpeg -v error -y -i v2/$O.mp4 -vf "crop=1080:1660:0:60,scale=720:1106" -c:v libx264 -preset medium -crf 27 -threads 2 -pix_fmt yuv420p -af "pan=mono|c0=c0" -c:a aac -aac_coder fast -b:a 112k -movflags +faststart v2/app-$O.mp4
ffmpeg -v error -y -ss $3 -i v2/app-$O.mp4 -frames:v 1 -q:v 4 v2/app-$O.jpg; echo "$O $(ffprobe -v error -show_entries stream=duration -of csv=p=0 v2/app-$O.mp4|tr '\n' ' ') $(stat -c %s v2/app-$O.mp4)"
