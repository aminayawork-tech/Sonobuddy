# male narration placed sentence by sentence at the promo's original times
import json,re,subprocess,numpy as np
Y='../yt/';sr=48000;out=np.zeros(int(43.58*sr),np.float32)
def load(f,af=None):
    b=subprocess.run(['ffmpeg','-v','error','-i',f]+(['-af',af] if af else [])+['-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(b,np.float32)
def sents(L):
    S=json.loads(subprocess.check_output(['node','-e',f"console.log(JSON.stringify(require('{Y}{L}-script.js')))"]));t=' '.join(s['text'] for s in S);return [(m.start(),m.end()-1) for m in re.finditer(r'[^\s][^.?!]*[.?!]',t)],t
def T(d,L): return json.load(open(f'{Y}{d}{L}/all.json'))
C=load(Y+'au-canat/all.mp3')[:int(5.85*sr)].copy();C[-4800:]*=np.linspace(1,0,4800);
P=[]
for L in('prma','prmb'):
    I,t=sents(L);F,M=T('au-female/',L),T('au-',L);x=load(Y+f'au-{L}/all.mp3');f=load(Y+f'au-female/{L}/all.mp3')
    for n,(a,b) in enumerate(I):
        fs=F['character_start_times_seconds'][a];fe=F['character_start_times_seconds'][I[n+1][0]] if n+1<len(I) else F['character_end_times_seconds'][b]+.6
        if L=='prma':at=fs+.3
        else: at=fs+20.1 if fs<16.55 else fs-16.6+37.45
        ms,me=M['character_start_times_seconds'][a],M['character_end_times_seconds'][b];d=me-ms;room=min(fe-fs-.14,99);r=max(1,d/room)
        c=x[int(max(0,ms-.02)*sr):int((me+.06)*sr)]
        if r>1.01:
            import wave;open('pf.raw','wb').write(c.tobytes());bb=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','pf.raw','-af',f'atempo={r:.3f}','-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True).stdout;c=np.frombuffer(bb,np.float32)
        P.append((at,c,x));print(L,t[a:b+1][:44],round(at,2),'len',round(d,2),'room',round(room,2),'speed',round(r,2))
g=np.sqrt((f**2).mean())/np.sqrt((x**2).mean())
for at,c,_ in P: i=int(at*sr);c=c[:len(out)-i];out[i:i+len(c)]+=c*g
i=int(14.15*sr);out[i:i+len(C)]+=C
out/=max(1,abs(out).max()/.95);open('pf.raw','wb').write(out.tobytes())
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','pf.raw','-ac','2','../promo/vo-male.wav'],check=True)
