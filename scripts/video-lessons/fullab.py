import json,os,subprocess as sp,re
R='/home/user/sonopass/public/';V='/tmp/claude-0/s/198637314403/scratchpad/yt/v2/app-'
d=json.load(open(R+'lessons/abdomen.json'));M={m['id']:m for m in d['modules']};n=0;tot=0
for i,p in enumerate(d['parts'],1):
    L=[l for m in p['modules'] for l in M[m]['lessons']];lst=[];meta=[';FFMETADATA1',f"title=Abdomen part {i}: {p['title']}"];t=0
    for l in L:
        f=f"{V}{l['id']}.mp4"
        s=float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
        lst.append(f"file '{f}'");meta+=['[CHAPTER]','TIMEBASE=1/1000',f'START={int(t*1000)}',f'END={int((t+s)*1000)}','title='+l['title']]
        print(f"P{i} {int(t//60)}:{int(t%60):02d} {l['title']}");t+=s;n+=1
    open('full/l.txt','w').write('\n'.join(lst));open('full/m.txt','w').write('\n'.join(meta))
    o=f"full/abdomen-part-{i}-{p['id']}.mp4"
    r=sp.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','full/l.txt','-i','full/m.txt','-map','0:v','-map','0:a','-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',o],capture_output=True,text=True)
    got=float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',o]));tot+=t
    print('==',o,round(got),'expected',round(t),os.path.getsize(o)//1000000,'MB',r.stderr[:200])
print('lessons',n,'minutes',round(tot/60))
