import sherpa_onnx as so,numpy as np,wave,glob,sys
d=glob.glob('w/*')[0]+'/base.en-';r=so.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=4)
f=wave.open(sys.argv[1]);sr=f.getframerate();x=np.frombuffer(f.readframes(f.getnframes()),np.int16)/32768
i=0
while i<len(x):
    e=min(len(x),i+int(24*sr))
    if e<len(x):
        w=int(.1*sr);c=[(abs(x[j:j+w]).mean(),j) for j in range(e-6*sr,e,w)];e=min(c)[1]
    s=r.create_stream();s.accept_waveform(sr,x[i:e].astype(np.float32));r.decode_stream(s);print(s.result.text.strip());i=e
