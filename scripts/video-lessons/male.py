import json,sys,numpy as np,wave,onnxruntime as ort
from kokoro_onnx import Kokoro
sr=24000;o=ort.SessionOptions();o.intra_op_num_threads=1
k=Kokoro.from_session(ort.InferenceSession('kokoro-v1.0.onnx',o,providers=['CPUExecutionProvider']),'voices-v1.0.bin')
F=json.load(open('fixes.json'))
T=["There's a barbecue lighter hiding inside your ultrasound probe.","Squeeze a crystal like that, and it makes electricity.","Two brothers figured this out in eighteen eighty.","Jacques and Pierre Curie.","Yes, that Curie.","SonoBuddy explains the whole machine like this."]
for v in sys.argv[1:]:
    out=[]
    for t in T:
        q=k.tokenizer.phonemize(t,'en-gb' if v[0]=='b' else 'en-us')
        for a,b in F.items(): q=q.replace(a,b)
        if 'eighteen' in t:
            print(v,'before',q)
            for a in ('ˌeɪtˈiːn ˈeɪɾi','eɪtˈiːn ˈeɪɾi','ˈeɪtiːn ˈeɪɾi','ˌeɪtˈiːn ˈeɪti','ˈeɪtiːn ˈeɪti'): q=q.replace(a,'ˌeɪtˈiːn ˈeɪti')
            print(v,'after',q)
        a,_=k.create(q,voice=v,speed=.98,is_phonemes=True,trim=False);a=np.asarray(a,np.float32).ravel()
        nz=np.where(abs(a)>.01)[0];out+=[a[max(0,nz[0]-700):nz[-1]+2100],np.zeros(int(.3*sr),np.float32)]
    x=np.concatenate(out);x=(x/abs(x).max()*.9*32767).astype(np.int16)
    with wave.open(f'male/{v}.wav','wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(x.tobytes())
