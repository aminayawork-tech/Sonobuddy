# phon.py <ids>: list how each sentence will be said, without recording
import sys,json,re,subprocess
from kokoro_onnx.tokenizer import Tokenizer
t=Tokenizer();F=json.load(open('fixes.json'))
for L in sys.argv[1:]:
    S=json.loads(subprocess.check_output(['node','-e',f"console.log(JSON.stringify(require('../yt/{L}-script.js')))"]))
    print('##',L)
    for s in S:
        for p in re.findall(r'[^.?!]+[.?!]+\s*',s['text']):
            q=t.phonemize(p.strip(),'en-us')
            for a,b in F.items(): q=q.replace(a,b)
            print(p.strip(),'|',q)
