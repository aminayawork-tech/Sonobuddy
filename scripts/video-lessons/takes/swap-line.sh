l=$1;o=$2;at=$3
C=/home/user/Sonobuddy/public/social/course
ffmpeg -v error -y -i au-$l/all.mp3 -ar 44100 -ac 1 ntry/$l.wav; ffmpeg -v error -y -i ../tts/try/y2.wav -ar 44100 -ac 1 ntry/$l-y.wav
python3 - $l $at <<'P'
import sys,wave,numpy as np
l,at=sys.argv[1],float(sys.argv[2])
def rd(f):
    w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)
x=rd(f'ntry/{l}.wav');y=rd(f'ntry/{l}-y.wav');sr=44100;a=int((at-.02)*sr);b=int((at+1.34)*sr)
r=lambda z:np.sqrt((z[abs(z)>300]**2).mean());y=y*r(x[a:b])/r(y)*1.05
n=len(y);f=int(.01*sr);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f)
assert n<b-a;print(l,'gap before Tap next',round((b-a-n)/sr,2),'edges',abs(x[a-200:a]).max(),abs(x[b-200:b]).max(),'peak',abs(y).max())
x[a:b]=0;x[a:a+n]=y;w=wave.open(f'ntry/{l}-n.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(np.clip(x,-32000,32000).astype(np.int16).tobytes())
P
ffmpeg -v error -y -i $C/$o.mp4 -i ntry/$l-n.wav -map 0:v -filter_complex "[1:a]aresample=48000,adelay=100:all=1,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,apad,aformat=channel_layouts=stereo[a]" -map "[a]" -c:v copy -c:a aac -b:a 96k -shortest -movflags +faststart ntry/$o.mp4
