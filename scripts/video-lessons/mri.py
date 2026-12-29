import numpy as np,wave,subprocess,onnxruntime as ort,json
from kokoro_onnx import Kokoro
sr=24000
k=Kokoro.from_session(ort.InferenceSession('kokoro-v1.0.onnx',providers=['CPUExecutionProvider']),'voices-v1.0.bin')
V={'A':'ˌɛm ˌɑːɹ ˈaɪ','B':'ˈɛm ˈɑːɹ ˈaɪ','C':'ˌɛm ˈɑːɹ, ˈaɪ','D':'ˌɛmˌɑːɹɹˈaɪ','E':'ˌɛm ˌɑːɹ ˈaɪː'}
S={1:'ðə {} fˈaʊnd sˈʌmθɪŋ nˈoʊbɑːdi ˈɛls sˈɔː.',2:'ɪn ðə {}, ʃiː lˈaɪz ˌɔn hɜː stˈʌmək.',3:'ɪɾ ɡˈɛts ɐ bˈaɪɑːpsi wɪð ðə {}.'}
for v,p in V.items():
    out=[]
    for n,t in S.items():
        a,_=k.create(t.format(p),voice='af_heart',speed=.95,is_phonemes=True,trim=False);a=np.asarray(a,np.float32).ravel();nz=np.where(abs(a)>.01)[0];out+=[a[max(0,nz[0]-700):nz[-1]+2100],np.zeros(sr//2,np.float32)]
    x=(np.concatenate(out)/1.2*32767).clip(-32767,32767).astype(np.int16)
    with wave.open(f'mri-{v}.wav','wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(x.tobytes())
    print(v,round(len(x)/sr,2),flush=True)
