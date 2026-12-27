# clock.py <out.wav>: ticking "something's about to happen" music for marketing videos, made from "Puzzle Pieces"
# (Lee Rosevere, CC BY 3.0; 108.00 bpm, first beat at 0.014 s) as lib/puzzle.wav. puzzle(), clockwork() and countdown() are the other options tried.
import numpy as np,wave,subprocess
SR=48000;rng=np.random.default_rng(7)
def env(n,d):return np.exp(-np.arange(n)/SR/d)
def tick(tock=False,wood=False):
    n=int(.09*SR);t=np.arange(n)/SR;f=1750 if tock else 2350
    s=.55*np.sin(2*np.pi*f*t)*env(n,.007)+.3*np.sin(2*np.pi*f*2.63*t)*env(n,.004)
    z=np.diff(rng.standard_normal(n+1))*env(n,.0022)*.35
    s+=z;s[:20]*=np.linspace(0,1,20);return s
def pluck(m,d=.13,b=.5):  # muted mallet/pizzicato: short, woody, no sustain
    f=440*2**((m-69)/12);n=int(min(.9,d*7)*SR);t=np.arange(n)/SR
    s=np.sin(2*np.pi*f*t)*env(n,d)+b*np.sin(2*np.pi*f*3.93*t)*env(n,d*.28)+.25*b*np.sin(2*np.pi*f*9.2*t)*env(n,d*.1)+.12*rng.standard_normal(n)*env(n,.004)
    s[:40]*=np.linspace(0,1,40);return s*(220/max(f,220))**.25
def thump():
    n=int(.35*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*(58*t+1.4*(1-np.exp(-t/.03))))*env(n,.09)
class Mix:
    def __init__(s,sec):s.x=np.zeros((int(sec*SR)+SR*2,2));s.wet=np.zeros_like(s.x)
    def add(s,t,y,g,pan=0,wet=.15):
        i=int(t*SR);y=y[:max(0,len(s.x)-i)];l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        s.x[i:i+len(y)]+=np.c_[y*l,y*r]*g;s.wet[i:i+len(y)]+=np.c_[y*r,y*l]*g*wet
    def out(s,name,sec):
        n=int(.5*SR);ir=rng.standard_normal((n,2))*env(n,.11)[:,None];ir[:int(.012*SR)]=0;ir/=np.sqrt((ir**2).sum(0))
        N=len(s.x)+n;w=np.fft.irfft(np.fft.rfft(s.wet,N,axis=0)*np.fft.rfft(ir,N,axis=0),N,axis=0)[:len(s.x)]
        y=(s.x+w)[:int(sec*SR)];y=y/abs(y).max()*.8;a=wave.open(name,'wb');a.setnchannels(2);a.setsampwidth(2);a.setframerate(SR);a.writeframes((y*32767).astype('<i2').tobytes());a.close()
def song(tempo,semi):
    r=subprocess.run(['ffmpeg','-v','quiet','-i','lib/puzzle.wav','-af',f'rubberband=tempo={tempo}:pitch={2**(semi/12)}:transients=crisp,aresample={SR}','-ac','2','-f','f32le','-'],stdout=subprocess.PIPE).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).astype(float)
def puzzle(name,tempo,semi,div,low=False):
    y=song(tempo,semi);sec=len(y)/SR;m=Mix(sec);m.x[:len(y)]+=y/np.sqrt((y**2).mean())*.08
    b=60/108/tempo;p0=.014/tempo;k=0;t=p0
    while t<sec-1:
        on=(k%div==0);m.add(t,tick(tock=(k//div)%2==1),.30 if on else .12,.25 if (k//div)%2 else -.25,.25)
        if low and k%(div*8)==0 and k>=div*8:m.add(t,thump(),.28,0,.1)
        t+=b/div;k+=1
    m.out(name,sec)
def clockwork(name,sec=112):   # 104 bpm: tick-tock with a sparse muted figure on open fifths, never resolving
    m=Mix(sec);q=60/104;s=q/4
    A=[(0,62),(3,69),(6,74),(10,69),(14,72)];B=[(0,62),(3,69),(7,76),(11,74)];C=[(0,60),(4,67),(6,74),(11,67),(13,72)]
    bars=int(sec/(q*4));form=[A,A,B,A,C,C,B,A]
    for b in range(bars):
        T=b*q*4;sec8=(b//8)%3;pat=form[b%8]
        for i in range(8):m.add(T+i*q/2,tick(i%2==1),[.30,.13][i%2] if sec8<2 else .26,-.3 if i%2 else .3,.25)
        if not(b%8==7):
            for i,n in pat:m.add(T+i*s,pluck(n,.11),.34,.35*np.sin(i),.3)
        else:                                            # a bar that holds its breath, then a run up
            for j,n in enumerate([62,64,67,69,72,74]):m.add(T+q*2.5+j*s,pluck(n,.09),.2+.03*j,-.4+.15*j,.35)
        if b%8>=4 and b>=4:
            for i in (2,5,8,13):m.add(T+i*s,pluck(86 if i!=8 else 88,.06,.3),.13,.6 if i%2 else -.6,.5)
        if b%4==0 and b:m.add(T,thump(),.3)
    m.out(name,sec)
def countdown(name,sec=112):   # 116 bpm: five-note mallet pattern rolling over a steady clock, so the accent keeps moving
    m=Mix(sec);q=60/116;s=q/4;cell=[65,72,70,77,72];bars=int(sec/(q*4));k=0
    for b in range(bars):
        T=b*q*4;ph=b%16;sh=[0,0,0,0,-2,-2,0,0,3,3,-2,-2,0,0,0,0][ph]
        for i in range(4):m.add(T+i*q,tick(i%2==1),.32,-.25 if i%2 else .25,.25)
        for i in range(0,16,2):
            g=.30 if k%5==0 else .19
            if not(ph in(7,15) and i>=8):m.add(T+i*s,pluck(cell[k%5]+sh,.085),g,.45*np.sin(k*1.3),.3)
            k+=1
        if ph in(7,15):
            for j in range(4):m.add(T+q*2+j*q/2,tick(j%2==1),.2+.05*j,0,.4)
        if ph>=8:
            for i in (3,7,11,14):m.add(T+i*s,pluck(cell[i%5]+sh+12,.05,.3),.11,-.5,.5)
        if ph%8==0 and b:m.add(T,thump(),.32)
    m.out(name,sec)
def show(name,loops=3):   # the marketing-video track: number 2, looped on the bar line (38 bars) so it never winds down
    tempo=1.1;y=song(tempo,2);b=60/108/tempo;p0=.014/tempo;L=int(round(38*4*b*SR));f=int(.03*SR);r=np.linspace(0,1,f)[:,None]
    z=np.zeros((L*loops+f,2))
    for k in range(loops):
        a=y[:L+f].copy();a[-f:]*=1-r
        if k:a[:f]*=r
        z[k*L:k*L+L+f]+=a
    sec=len(z)/SR;m=Mix(sec);m.x[:len(z)]+=z/np.sqrt((z**2).mean())*.08
    k=0
    while p0+k*b/2<sec-.2:m.add(p0+k*b/2,tick(tock=(k//2)%2==1),.30 if k%2==0 else .12,.25 if (k//2)%2 else -.25,.25);k+=1
    m.out(name,sec);print('bar',4*b,'length',sec)
if __name__=='__main__':
    import sys;show(sys.argv[1] if len(sys.argv)>1 else 'show.wav')
