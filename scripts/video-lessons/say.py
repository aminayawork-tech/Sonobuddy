# say.py <lesson> <voice> <speed>: one clip per sentence (cached), exact sentence timings
import sys,json,re,subprocess,os,hashlib,numpy as np,wave
from concurrent.futures import ThreadPoolExecutor
from kokoro_onnx import Kokoro
L,vo,sp=sys.argv[1],sys.argv[2],float(sys.argv[3]);Y='/tmp/claude-0/s/198637314403/scratchpad/yt/'
FIXES=json.load(open('fixes.json')) if os.path.exists('fixes.json') else {}
S=json.loads(subprocess.check_output(['node','-e',f"console.log(JSON.stringify(require('{Y}{L}-script.js')))"]));sr=24000
import onnxruntime as ort;o=ort.SessionOptions();o.intra_op_num_threads=1
k=Kokoro.from_session(ort.InferenceSession('kokoro-v1.0.onnx',o,providers=['CPUExecutionProvider']),'voices-v1.0.bin');os.makedirs('c',exist_ok=True)
def ph(p):
    q=k.tokenizer.phonemize(p,'en-us')
    for a,b in FIXES.items(): q=q.replace(a,b)
    return q
PARTS=[re.findall(r'[^.?!]+[.?!]+\s*',s['text']) for s in S]
for s,p in zip(S,PARTS): assert ''.join(p)==s['text']
def gen(p):
    q=ph(p.strip());f='c/'+hashlib.md5(f'{vo}{sp}{q}'.encode()).hexdigest()+'.npy'
    if not os.path.exists(f):
        a,_=k.create(q,voice=vo,speed=sp,is_phonemes=True,trim=False);np.save(f,np.asarray(a,np.float32).ravel())
    a=np.load(f);nz=np.where(abs(a)>.01)[0];return a[max(0,nz[0]-int(.03*sr)):nz[-1]+int(.09*sr)]
allp=[p for P in PARTS for p in P];phs=[ph(p.strip()) for p in allp]
open(f'ph-{L}.txt','w').write('\n'.join(a.strip()+' | '+b for a,b in zip(allp,phs)))
with ThreadPoolExecutor(4) as ex: clips=iter(list(ex.map(gen,allp)))
out=[];st=[];en=[];now=0
def sil(s):
    global now
    n=int(s*sr);out.append(np.zeros(n,np.float32));now+=n/sr
for i,P in enumerate(PARTS):
    for j,p in enumerate(P):
        a=next(clips);dur=len(a)/sr;w=[1+(5 if c in ',:' else 0) for c in p.rstrip()];tot=sum(w);c=now
        for x in w: st.append(c);c+=dur*x/tot;en.append(c)
        for _ in range(len(p)-len(p.rstrip())): st.append(c);en.append(c)
        out.append(a);now+=dur;sil(.32 if j<len(P)-1 else .6)
    if i<len(S)-1: st.append(now-.01);en.append(now-.01)
x=np.concatenate(out);x=(x/abs(x).max()*.9*32767).astype(np.int16);os.makedirs(Y+f'au-{L}',exist_ok=True)
with wave.open(f'o-{L}.wav','wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(x.tobytes())
subprocess.run(['ffmpeg','-v','error','-y','-i',f'o-{L}.wav','-ar','44100','-b:a','160k',Y+f'au-{L}/all.mp3'],check=True)
json.dump({'character_start_times_seconds':st,'character_end_times_seconds':en},open(Y+f'au-{L}/all.json','w'));print(len(st),round(now,1),'s')
