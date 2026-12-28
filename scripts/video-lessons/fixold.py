# live RVT/SPI videos with a strong one-ear pop: same picture, clean one-channel voice
import subprocess as sp,array,os,sys
from concurrent.futures import ThreadPoolExecutor
D='/home/user/sonopass/public/lesson-videos/';V='/tmp/claude-0/s/198637314403/scratchpad/yt/v2/'
def pcm(f):return array.array('h',sp.check_output(['ffmpeg','-v','error','-i',f,'-ar','48000','-ac','2','-f','s16le','-']))
def one(n):
    f=D+n;a=pcm(f);m=max(abs(a[i]-a[i+1]) for i in range(0,len(a)-1,2))
    if m<15000:return
    b=n[:-9];src=V+b+'.mp4';how='master';t=V+'old-'+n
    x=sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]);d=float(x)
    if not os.path.exists(src) or abs(float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',src]))-d)>.15:
        how='quieter ear';c=array.array('h',(a[i] if abs(a[i])<abs(a[i+1]) else a[i+1] for i in range(0,len(a)-1,2)))
        r=t+'.raw';open(r,'wb').write(c.tobytes());A=['-f','s16le','-ar','48000','-ac','1','-i',r]
    else:A=['-i',src]
    sp.check_call(['ffmpeg','-v','error','-y','-i',f]+A+['-map','0:v','-map','1:a','-c:v','copy','-af','pan=mono|c0=c0','-c:a','aac','-b:a','96k','-movflags','+faststart',t])
    p=pcm(t);A1=a[0::2];P1=p[0::2]
    # how alike old and new are, away from the pop
    k=range(0,min(len(A1),len(P1)),37);num=sum(A1[i]*P1[i] for i in k);den=(sum(A1[i]**2 for i in k)*sum(P1[i]**2 for i in k))**.5
    return f'{m} {how} {num/den:.3f} {n}'
with ThreadPoolExecutor(3) as e:
    for r in e.map(one,sorted(x for x in os.listdir(D) if x.endswith('-tall.mp4') and not x.startswith('ab-'))):
        if r:print(r,flush=True)
