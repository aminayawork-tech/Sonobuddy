# put one re-recorded sentence into the narration without moving anything after it
import json,subprocess,sys,numpy as np
SR=44100;take,t=sys.argv[1:3]
y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'tk41/{take}.mp3','-ar','44100','-ac','1','-f','f32le','-'],capture_output=True).stdout,'f4').copy();x=np.fromfile('tk41/base.f32','f4')
A=json.load(open('au-anhard/all.json'));T=''.join(A['characters']);S=A['character_start_times_seconds'];o=T.index(t);a=S[o];n=S[o+len(t)+1];a0=S[T.index("On your screen")]
j=json.load(open(f'tk41/{take}.json'));s=j['al']['character_start_times_seconds'];e=j['al']['character_end_times_seconds'];k=j['a'];nx=s[k+len(t)+1]
db=lambda u:20*np.log10(np.sqrt((y[int(u*SR):int(u*SR)+441]**2).mean())+1e-6)
b0=s[k]-.05;b1=min(np.arange(e[k+len(t)-1]-.05,nx-.02,.01),key=db)+.01
r=lambda z:np.sqrt((z**2).mean());g=r(x[int(a0*SR):int((a-.85)*SR)])/r(y[int(.05*SR):int((s[k]-.35)*SR)]);assert .5<g<2
c=y[int(b0*SR):int(b1*SR)].copy()*g;f=int(.02*SR);c[:f]*=np.linspace(0,1,f);f2=int(.05*SR);c[-f2:]*=np.linspace(1,0,f2)
p0=int((a-.06)*SR);p1=int((n-.05)*SR);h=int(.01*SR);z=x.copy();z[p0:p1]=0;z[p0-h:p0]*=np.linspace(1,0,h);z[p1:p1+h]*=np.linspace(0,1,h);q=p0+int(.04*SR);assert q+len(c)<p1
z[q:q+len(c)]+=c;z.astype('f4').tofile('tk41/all.f32');print('gain',round(float(g),2),'cut at',round(db(b1)),'dB, line',round(a,2),'to',round(a+len(c)/SR,2),'next',n,'same length',len(z)==len(x))
