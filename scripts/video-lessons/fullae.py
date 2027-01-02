import json,os,subprocess as sp
V='/tmp/claude-0/s/198637314403/scratchpad/yt/v2/app-'
P=[('heart-basics','Heart basics'),('measuring','Measuring the heart'),('tight-valves','Tight valves'),('leaking-valves','Leaking valves'),('muscle','Heart muscle'),('arteries','Heart arteries'),('fluid-lumps','Fluid and lumps'),('holes-aorta','Holes and the aorta'),('machine-tee','The machine and TEE')]
d=json.load(open('/home/user/sonopass/public/lessons/cardiac.json'));mods=d['modules'];full=[];fm=[';FFMETADATA1','title=SonoBuddy Registry Prep: Adult Echo'];T=0
dur=lambda f:float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
def join(o,l,m):
    b=f'full/{o}';open(b+'.l','w').write('\n'.join(l));open(b+'.m','w').write('\n'.join(m))
    r=sp.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',b+'.l','-i',b+'.m','-map','0:v','-map','0:a','-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',b+'.mp4'],capture_output=True,text=True)
    print('==',o,round(dur(b+'.mp4')),os.path.getsize(b+'.mp4')//1000000,'MB',r.stderr[:200])
for i,(m,(pid,t)) in enumerate(zip(mods,P),1):
    l=[];me=[';FFMETADATA1',f'title=Adult Echo part {i}: {t}'];x=0
    for s in m['lessons']:
        f=f"{V}{s['id']}.mp4"; k=dur(f);l.append(f"file '{f}'")
        me+=['[CHAPTER]','TIMEBASE=1/1000',f'START={int(x*1000)}',f'END={int((x+k)*1000)}','title='+s['title']]
        fm+=['[CHAPTER]','TIMEBASE=1/1000',f'START={int(T*1000)}',f'END={int((T+k)*1000)}','title='+s['title']]
        x+=k;T+=k
    full+=l;join(f'echo-part-{i}-{pid}',l,me)
print('lessons',len(full),'expected',round(T));join('echo-full-course',full,fm)
