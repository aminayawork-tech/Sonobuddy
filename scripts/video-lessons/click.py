# left and right should be the same voice; a big difference is an encoder click
import sys,array,subprocess as sp
for f in sys.argv[1:]:
    a=array.array('h',sp.check_output(['ffmpeg','-v','error','-i',f,'-ar','48000','-ac','2','-f','s16le','-']))
    m,i=max((abs(a[i]-a[i+1]),i) for i in range(0,len(a)-1,2))
    print(m,round(i/96000,2),f.split('/')[-1])
