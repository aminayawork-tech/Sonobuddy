# think.py <seconds> <out.wav> : original soft "thinking" bed (felt piano, warm pad, light pluck). Written from scratch, no samples.
import sys,numpy as np,wave
D=float(sys.argv[1]);sr=48000;N=int(D*sr);R=np.random.default_rng(7)
bars=round(D/3.45);bar=D/bars;bt=bar/4
f=lambda m:440*2**((m-69)/12)
def lp(x,fc,o=2):
    X=np.fft.rfft(x,2*len(x));w=np.fft.rfftfreq(2*len(x),1/sr);return np.fft.irfft(X/(1+(w/fc)**(2*o))**.5)[:len(x)]
def hp(x,fc):
    X=np.fft.rfft(x,2*len(x));w=np.fft.rfftfreq(2*len(x),1/sr);return np.fft.irfft(X*(w/fc)**2/(1+(w/fc)**2))[:len(x)]
C={}
def piano(m,v):
    k=(m,round(v,1))
    if k not in C:
        n=int(4.2*sr);t=np.arange(n)/sr;y=np.zeros(n);f0=f(m)
        for h in range(1,9):
            fh=f0*h*(1+.00035*h*h)
            if fh>7000:break
            a=h**-1.75*np.exp(-(h-1)*(1-v)*.35);d=(1.9 if m<60 else 1.35)/(1+.42*(h-1))
            y+=a*(np.sin(2*np.pi*fh*t)+.6*np.sin(2*np.pi*fh*1.0007*t+1))*(.7*np.exp(-t/d*1.6)+.3*np.exp(-t/d*.6))
        y*=1-np.exp(-t/.006);nz=lp(R.standard_normal(n),900)*np.exp(-t/.018);y+=.5*nz;y*=np.minimum(1,(n-np.arange(n))/(.4*sr));C[k]=y/abs(y).max()
    return C[k]*v
L=np.zeros(N+5*sr);Rr=L.copy();PL=L.copy();PR=L.copy()
def put(a,b,y,at,p,g):
    i=max(0,int(at*sr));y=y[:len(a)-i];a[i:i+len(y)]+=y*g*np.cos((p+1)*np.pi/4);b[i:i+len(y)]+=y*g*np.sin((p+1)*np.pi/4)
# Am9, Fmaj9, C/E, Gsus : open, curious, never fully settles until the end
CH=[(45,[60,64,67,71]),(41,[60,64,67,69]),(40,[60,62,67,72]),(43,[60,62,67,69]),(45,[60,64,67,72]),(38,[60,65,69,72]),(41,[57,60,64,67]),(43,[59,62,65,69])]
MEL={0:[(0,76),(1.5,74),(2.5,71)],2:[(0,72),(2,74)],3:[(1,69)],4:[(0,76),(1.5,79),(3,76)],5:[(1,77),(2.5,74)],6:[(0,72),(2,69)],7:[(1,71),(3,74)]}
for b in range(bars):
    end=b>=bars-2;bass,ch=(36,[60,64,67,74]) if end else CH[b%8];t0=b*bar;s=b/bars
    dens=0 if b<2 else 1 if s<.35 else 2 if s<.86 else 1
    put(L,Rr,piano(bass,.62),t0+R.normal(0,.006),-.15,.5)
    if end:
        if b==bars-2:
            for i,m in enumerate(ch):put(L,Rr,piano(m,.5),t0+.09*i,-.2+.15*i,.42)
    else:
        pat=[(0,0),(1,1),(2,2),(3,1)] if dens==0 else [(0,0),(.5,1),(1,2),(1.5,3),(2,2),(2.5,1),(3,2),(3.5,1)]
        for q,i in pat:put(L,Rr,piano(ch[i],.38+.1*(q%2==0)+.05*R.random()),t0+q*bt+R.normal(0,.008),-.35+.22*i,.34)
        if b%16>=2 or b<2:
            for q,m in MEL.get(b%8,[]):
                if (b//8)%2==0 or q!=1.5:put(L,Rr,piano(m,.62),t0+q*bt+R.normal(0,.01),.25,.4)
    # pad
    n=int((bar+1.6)*sr);t=np.arange(n)/sr;env=np.minimum(1,t/1.3)*np.minimum(1,(t[-1]-t)/1.6);gp=(.25 if b<2 else 1)
    for i,m in enumerate([bass+12]+ch[:3]):
        for d,p in((-.0025,-.8),(.0025,.8)):
            w=2*np.pi*f(m)*(1+d)*t;y=sum(np.sin(h*w+h*i)/h**1.9 for h in range(1,6));put(PL,PR,y*env*gp,t0-.15*(b>0),p,.05)
    # soft pluck, like a clock in the background
    if dens==2:
        for q in (0,1,2,3):
            tt=np.arange(int(.35*sr))/sr;m=ch[(q*2)%4]+12;y=np.sin(2*np.pi*f(m)*tt+.6*np.sin(4*np.pi*f(m)*tt)*np.exp(-tt/.03))*np.exp(-tt/.075);put(L,Rr,y,t0+(q+.5)*bt,.6 if q%2 else -.6,.06)
def verb(x,seed):
    r=np.random.default_rng(seed);n=int(2.6*sr);t=np.arange(n)/sr;ir=lp(r.standard_normal(n),3200)*np.exp(-t/.55);ir[:int(.018*sr)]=0;ir/=np.sqrt((ir**2).sum());M=len(x)+n;return np.fft.irfft(np.fft.rfft(x,M)*np.fft.rfft(ir,M))[:len(x)]
o=[]
for a,p,s in((L,PL,1),(Rr,PR,2)):
    dry=lp(a,4200)+p;o.append(hp(dry+.34*verb(dry,s),55)[:N])
x=np.stack(o,1);t=np.arange(N)/sr;x*=(np.minimum(1,t/.5)*np.clip((D-t)/2.2,0,1)**1.2)[:,None];x=np.tanh(x/abs(x).max()*1.1)*.8
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes());print(bars,'bars',round(60/bt),'bpm')
