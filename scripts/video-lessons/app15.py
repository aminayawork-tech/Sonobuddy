# copy finished SPI videos into Registry Prep and list their lengths
import json,shutil,subprocess as sp,re
R='/home/user/sonopass/';V='/tmp/claude-0/s/198637314403/scratchpad/yt/v2/app-'
s=json.load(open(R+'public/lessons/spi.json'));L=[l['id'] for m in s['modules'] for l in m['lessons']];rows=''
for i in L:
    d=float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',V+i+'.mp4']))
    for e in('mp4','jpg'): shutil.copy(f'{V}{i}.{e}',f'{R}public/lesson-videos/{i}-tall.{e}')
    rows+=f"  '{i}': {round(d)},\n"
p=R+'src/lib/lessonVideos.ts';t=open(p).read()
t=re.sub(r"  'spi-[a-z-]+': \d+,\n",'',t);a="  'vasc-tardus-parvus': 121,\n";assert t.count(a)==1
t=t.replace(a,a+rows)
t=t.replace("'vasc-carotid-anatomy']","'vasc-carotid-anatomy', 'spi-sound-wave-basics']").replace("The Doppler equation is the first step of the RVT study path.","The Doppler equation is the first step of the RVT\n// study path, and sound wave basics the first step of the SPI one.")
open(p,'w').write(t);print(len(L),'videos')
