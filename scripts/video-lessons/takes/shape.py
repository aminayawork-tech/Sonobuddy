import parselmouth as pm,numpy as np
from parselmouth.praat import call
def show(s):
    p=s.to_pitch(.01,120,420);f=lambda v:0 if v!=v else round(v);return [f(p.get_value_at_time(t)) for t in np.arange(.03,s.duration,.04)]
s=pm.Sound('try/b.wav')
def make(name,peak,stretch):
    m=call(s,'To Manipulation',.01,120,420);t=call('Create PitchTier','p',0,s.duration)
    for x,h in [(.03,205),(.12,224),(.22,222),(.27,peak-45),(.35,peak),(.42,peak-30),(.46,215),(.56,196),(.66,182),(.75,174),(.9,166)]:call(t,'Add point',x,h)
    call([m,t],'Replace pitch tier')
    d=call('Create DurationTier','d',0,s.duration)
    for x,v in [(0,.95),(.24,.95),(.26,stretch),(.41,stretch),(.43,1),(1,1)]:call(d,'Add point',x,v)
    call([m,d],'Replace duration tier');r=call(m,'Get resynthesis (overlap-add)')
    # a touch louder on "you"
    v=r.values[0].copy();sr=r.sampling_frequency;tt=np.arange(len(v))/sr;c=.23+.09*stretch;v*=1+.3*np.exp(-((tt-c)/(.08*stretch))**2);v*=.9/abs(v).max()
    pm.Sound(v,sr).save(f'try/{name}.wav','WAV');print(name,round(r.duration,2),show(r))
make('y1',290,1.35);make('y2',312,1.55)
