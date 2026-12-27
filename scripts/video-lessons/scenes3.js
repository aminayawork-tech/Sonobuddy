// Three apps, one family: each app owns a colour and a moment. Vertical only.
ACC.three='#0EA5E9';
const APP3={prep:{c:'#12885D',d:'#0C6B49',l:'#D9FBEA',ic:'icPrep',name:'Registry Prep',m:'Studying\nfor boards?',tag:'FOR THE TEST',s:'TEST',shot:'prep',f:['Practice\nquestions','Timed\nmock exams','Study\nguides']},
ref:{c:'#0B8FD0',d:'#0872A8',l:'#DDF3FF',ic:'icRef',name:'SonoBuddy',m:'Standing at\nthe machine?',tag:'FOR THE SCAN',s:'SCAN',shot:'p2n',f:['Step-by-step\nprotocols','Normal\nvalues','Calculators']},
ai:{c:'#7C3AED',d:'#5B21B6',l:'#EDE4FF',ic:'icAi',name:'SonoBuddy AI',m:'Staring at\nan image?',tag:'FOR THE IMAGE',s:'IMAGE',shot:'ai',f:['Structures\nlabeled','What to\nnotice','Study tool, not\na diagnosis']}};
function icn(k,x,y,s){g.save();g.shadowColor='rgba(15,23,42,.25)';g.shadowBlur=s*.16;g.shadowOffsetY=s*.06;rr(x-s/2,y-s/2,s,s,s*.23,'#fff');g.shadowColor='transparent';g.beginPath();g.roundRect(x-s/2,y-s/2,s,s,s*.23);g.clip();g.drawImage(IM[k],x-s/2,y-s/2,s,s);g.restore();g.beginPath();g.roundRect(x-s/2,y-s/2,s,s,s*.23);g.strokeStyle='#fff';g.lineWidth=s*.035;g.stroke()}
const flood=(c,y)=>{g.fillStyle=c;g.fillRect(0,y,W,H-y)};
function panel(k,prev,cues){const a=APP3[k];const w=ease(T/.45);if(w<1){flood(prev,0)}g.save();g.translate(0,(1-w)*H);flood(a.c,0);
  txt('SonoBuddy',540,134,38,{w:800,a:'center',c:'#fff'});txt(a.m,540,265,112,{w:900,a:'center',c:'#fff',ls:-.05});
  al(on(.25,.35)*(1-on(cues.name-.1,.25)),()=>icn(a.ic,540,850+Math.sin(T*3)*10,430));
  pop(cues.name,540,500,()=>{g.font='900 60px Inter';g.letterSpacing='-1.8px';const tw=g.measureText(a.name).width,tot=tw+150+56,x=540-tot/2;rr(x,435,tot,130,65,'#fff');icn(a.ic,x+80,500,96);txt(a.name,x+150,521,60,{w:900,c:a.c,ls:-.03})});
  const p=ease((T-cues.name-.15)/.5);al(p,()=>{g.save();g.translate((1-p)*-160,0);const im=IM[a.shot],h=690,q=im.width/im.height,pw=h*q/(.93+.07*q),x=300,y=955,b=pw*.035;g.translate(x,y);g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=60;g.shadowOffsetY=24;rr(-pw/2,-h/2,pw,h,pw*.15,INK);g.shadowColor='transparent';g.beginPath();g.roundRect(-pw/2+b,-h/2+b,pw-2*b,h-2*b,pw*.12);g.clip();g.drawImage(im,-pw/2+b,-h/2+b,pw-2*b,h-2*b);g.restore()});
  a.f.forEach((s,i)=>rise(cues.f[i],()=>{const y=690+i*150;circ(560,y+6,34,'#fff');path([[545,y+7],[556,y+18],[577,y-6]],a.c,8);const two=s.includes('\n');txt(s,618,two?y-4:y+22,50,{w:800,c:'#fff',ls:-.035,lh:1.05})}));
  pop(cues.tag,680,1215,()=>{g.save();g.translate(680,1215);g.rotate(-.05);g.font='900 58px Inter';g.letterSpacing='-1.2px';const tw=g.measureText(a.tag).width;rr(-tw/2-36,-60,tw+72,118,26,INK);txt(a.tag,0,21,58,{w:900,a:'center',c:'#fff',ls:-.0207});g.restore()});g.restore()}
E.three={
hook(){const h=cue("Here's which");flood(BG,0);txt('Sono*Buddy*',540,134,38,{w:800,a:'center'});
  txt('3 SonoBuddy\napps?',540,300,140,{w:900,a:'center',ls:-.055});
  [['prep',220],['ref',540],['ai',860]].forEach(([k,x],i)=>{const a=APP3[k],b=Math.sin(T*3+i*1.1)*12;const at=.12+i*.14,sq=T<at+.5&&T>0?1+.12*Math.sin(clamp((T-at)/.5)*Math.PI):1;g.save();g.translate(x,740+b);g.scale(sq,sq);icn(a.ic,0,0,270);g.restore();
    al(1-on(h,.25),()=>txt('?',x,1010,130,{w:900,a:'center',c:a.c}));pop(h+i*.18,x,980,()=>{rr(x-140,925,280,110,55,a.c);txt(a.s,x,998,54,{w:900,a:'center',c:'#fff'})})});
  rise(h+.55,()=>txt('Which one do *you* need?',540,1180,70,{w:900,a:'center',ls:-.045}))},
prep(){panel('prep',BG,{name:cue('SonoBuddy Registry')-.1,f:[cue('Practice questions'),cue('timed mock'),cue('timed mock')+.8],tag:cue("That's for")})},
ref(){panel('ref',APP3.prep.c,{name:cue('SonoBuddy.')-.1,f:[cue('Protocols'),cue('normal values'),cue('calculators')],tag:cue("That's for")})},
ai(){panel('ai',APP3.ref.c,{name:cue('SonoBuddy AI')-.1,f:[cue('labels the'),cue('so you can'),cue('learn to read')],tag:cue("That's for")})},
recap(){flood(APP3.ai.c,0);const w=ease(T/.4);g.save();g.translate(0,(1-w)*H);flood(BG,0);txt('Sono*Buddy*',540,134,38,{w:800,a:'center'});g.restore();
  [['prep','Green for'],['ref','Blue for'],['ai','Purple for']].forEach(([k,q],i)=>{const a=APP3[k],at=cue(q)-.12,y=190+i*372;const p=ease((T-at)/.4);al(p,()=>{g.save();g.translate((1-p)*(i%2?300:-300),0);rr(50,y,980,346,48,a.c);icn(a.ic,220,y+173,210);txt('for the',370,y+128,54,{w:700,c:'#fff'});txt(a.s.toLowerCase(),366,y+236,136,{w:900,c:'#fff',ls:-.055});txt(a.name,370,y+300,44,{w:800,c:'#fff'});g.restore()})})},
outro(){flood(BG,0);const w=cue('Which one');
  [['prep',250],['ref',540],['ai',830]].forEach(([k,x],i)=>{const a=APP3[k];const b=T>w?Math.sin((T-w)*6-i*.9)*14:0;icn(a.ic,x,470+b,230);rise(.1+i*.08,()=>{rr(x-125,630,250,88,44,a.c);txt(a.s,x,690,46,{w:900,a:'center',c:'#fff'})})});
  rise(.05,()=>txt('Sono*Buddy*',540,960,176,{w:900,a:'center',ls:-.05}));rise(w-.05,()=>txt('Which one are you?',540,1090,82,{w:900,a:'center',ls:-.045}));rise(w+.3,()=>pill('All free to start. Link in bio',540,1220,{sz:50,fill:INK}))}};
const f0=window.frame;window.frame=(i,t,fmt,nocap)=>{if(K!=='three')return f0(i,t,fmt);sc=S[i];T=t;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;flood(BG,0);E.three[sc.id]();const c=!nocap&&sc.caps.find(q=>t>=q.from&&t<q.to);if(c){g.font='800 54px Inter';g.letterSpacing='-0.5px';c.lines.forEach((s,j)=>{const w=g.measureText(s).width;rr(540-w/2-22,1356+j*82,w+44,78,14,INK);txt(s,540,1413+j*82,54,{w:800,a:'center',c:'#fff',ls:-.0093})})}return fmt?cv.toDataURL('image/jpeg',.93):0};
