# batch.sh "<video>|<song>|<start>|<optional: second the song winds down>" : quiet puzzle music under a voice-only video, 2 s held ending. Silent demos get music alone.
IFS='|' read v s o w <<< "$1"; P=${P:-public/social}; I=$P/$v.mp4; O=out/$(basename $v).mp4; S=${SONGS:-songs}/$s.mp3
if ffprobe -v error -show_entries stream=codec_type -of csv=p=0 $I | grep -q audio; then
  ffmpeg -v error -y -i $I -vf tpad=stop_mode=clone:stop_duration=2 -an -c:v libx264 -preset fast -crf 19 -threads 2 -pix_fmt yuv420p out/t-$(basename $v).mp4
  bash song.sh $I out/t-$(basename $v).mp4 $S $O $o -26.5 $w 2>/dev/null; rm out/t-$(basename $v).mp4
else
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $I)
  ffmpeg -v quiet -y -i $I -ss $o -i $S -filter_complex "[1:a]atrim=0:$D,loudnorm=I=-16:TP=-1.5:LRA=8,aresample=48000,alimiter=limit=0.8:level=false,afade=t=in:d=0.3,afade=t=out:st=$(awk "BEGIN{print $D-2.5}"):d=2.4[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart $O
fi; echo done $O $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 $O)
