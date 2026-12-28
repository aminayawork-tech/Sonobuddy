# copy finished Abdomen videos into Registry Prep and list their lengths
import json,shutil,subprocess as sp,re
R='/home/user/sonopass/';V='/tmp/claude-0/s/198637314403/scratchpad/yt/v2/app-'
s=json.load(open(R+'public/lessons/abdomen.json'));L=[l['id'] for m in s['modules'] for l in m['lessons']];rows=''
for i in L:
    d=float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',V+i+'.mp4']))
    for e in('mp4','jpg'): shutil.copy(f'{V}{i}.{e}',f'{R}public/lesson-videos/{i}-tall.{e}')
    rows+=f"  '{i}': {round(d)},\n"
p=R+'src/lib/lessonVideos.ts';t=open(p).read()
t=re.sub(r"  'ab-[a-z-]+': \d+,\n",'',t);a="  'spi-sensitivity-specificity-predictive-values': 93,\n";assert t.count(a)==1
t=t.replace(a,a+rows)
t=t.replace("'spi-sound-wave-basics']","'spi-sound-wave-basics', 'ab-couinaud-liver-segments']").replace('study path, and sound wave basics the first step of the SPI one.','study path, sound wave basics the first step of the SPI one, and liver segments of the Abdomen one.')
open(p,'w').write(t);print(len(L),'videos')
