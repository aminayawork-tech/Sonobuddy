(()=>{
// Knobology course lessons, using the trainer's own simulator.
ACC.gain='#0EA5E9';
const UW=490,UH=350;let us=null,uc=null,MAPS=null;
const DEEP=12;const OPT=()=>SIM.optimizedBMode(DEEP,6.4);
function usImg(b,x,y,w){if(!us){us=document.createElement('canvas');us.width=UW*2;us.height=UH*2;uc=us.getContext('2d');MAPS=SIM.getMaps()}
  SIM.renderImage(uc,UW,UH,MAPS,b,{tick:Math.floor((T+S.slice(0,S.indexOf(sc)).reduce((n,s)=>n+s.dur,0))*8)});const h=w*(UH-24)/UW;g.save();g.beginPath();g.roundRect(x,y,w,h,20);g.clip();g.fillStyle='#000';g.fillRect(x,y,w,h);g.drawImage(us,0,48,UW*2,UH*2-48,x,y,w,h);g.restore();return h}
const mix=(a,b,p)=>({...a,gain:lerp(a.gain,b.gain,p),tgc:a.tgc.map((v,i)=>lerp(v,b.tgc[i],p))});
function knob(x,y,r,v,hot){ // v 0..1
  if(hot)circ(x,y,r+30,'rgba(14,165,233,.22)');g.beginPath();g.arc(x,y,r+16,Math.PI*.75,Math.PI*2.25);g.strokeStyle='#334155';g.lineWidth=12;g.lineCap='round';g.stroke();
  g.beginPath();g.arc(x,y,r+16,Math.PI*.75,Math.PI*(.75+1.5*clamp(v,.01,1)));g.strokeStyle=hot?'#38BDF8':'#64748B';g.stroke();circ(x,y,r,hot?'#F8FAFC':'#94A3B8');const a=Math.PI*(.75+1.5*v);path([[x+Math.cos(a)*r*.35,y+Math.sin(a)*r*.35],[x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8]],INK,11)}
function sliders(x,y,w,tgc,hot,mark){tgc.forEach((v,i)=>{const yy=y+i*33,h=mark==null?hot:mark===i;rr(x,yy-5,w,10,5,'#334155');const p=clamp((v-.15)/2.6),px=x+p*w;rr(x,yy-5,Math.max(10,p*w),10,5,h?'#38BDF8':'#64748B');rr(px-17,yy-15,34,30,10,h?'#F8FAFC':'#94A3B8')})}
/** The machine: image on top, Gain knob and TGC sliders below. hot: 'gain' | 'tgc' | null */
function mach(b,hot,kv,mark){rr(40,372,1000,948,44,INK);const h=usImg(b,66,398,948);
  const y=398+h+22;const gd=hot==='tgc'?.35:1,td=hot==='gain'?.35:1;
  al(gd,()=>{knob(225,y+122,66,kv,hot==='gain');txt('GAIN',225,y+252,38,{w:900,a:'center',c:hot==='gain'?'#7DD3FC':'#CBD5E1',ls:.02})});
  al(td,()=>{sliders(470,y+22,480,b.tgc,hot==='tgc',mark);txt('TGC',710,y+252,38,{w:900,a:'center',c:hot==='tgc'?'#7DD3FC':'#CBD5E1',ls:.02})})}
const kv=b=>clamp((Math.log(b.gain/OPT().gain)/Math.log(5)+1)/2);
const G=k=>{const o=OPT();return{...o,gain:o.gain*k}}, TG=f=>{const o=OPT();return{...o,tgc:o.tgc.map((v,i)=>v*f[i])}};
const FAR=[1,1,.75,.42,.22,.13],STR=[1,1,1,3.4,1,1];
const top=(s,at=0)=>rise(at,()=>txt(s,540,256,82,{w:900,a:'center',ls:-.05,lh:1.04}));
const swap=(list)=>{const i=list.reduce((n,q,j)=>T>=q[1]?j:n,0);const [s,at]=list[i];top(s,at)};
const tag3=()=>{txt('Sono*Buddy*',60,134,38,{w:800});pill('KNOBOLOGY',1020,122,{sz:30,fill:A,a:'right'})};
E.gain={
hook(){tag3();const w=cue('But which');txt('One knob\nis *wrong*.',540,232,96,{w:900,a:'center',ls:-.05,lh:1.02});const b=TG(FAR);mach(b,null,kv(b));
  [[225,1040],[710,1040]].forEach(([x,y],i)=>pop(w+i*.2,x,1130,()=>{circ(x,1140,62,A);txt('?',x,1174,96,{w:900,a:'center',c:'#fff'})}))},
gain(){tag3();const up=cue('Turn it up'),tm=cue('Too much');const k=T<tm?lerp(.22,1,io((T-up)/1.6)):lerp(1,5,io((T-tm)/1.3));const b=G(k);
  swap([['Gain is the\n*volume knob*',0],['Gain is the\n*volume knob*',0]]);mach(b,'gain',kv(b));
  const e=cue('everything');al(on(e,.3)*(1-on(tm-.2,.2)),()=>{path([[985,450],[985,950]],'#38BDF8',12);path([[965,475],[985,448],[1005,475]],'#38BDF8',12);path([[965,925],[985,952],[1005,925]],'#38BDF8',12);});
  pop(cue('fills with'),540,960,()=>pill('Too much gain',540,968,{sz:50,fill:RED}))},
tgc(){tag3();const w=cue('Sound gets'),e=cue('Each slider');const n=6;const f=FAR.map((v,i)=>{const p=io((T-e-.1-i*.27)/.45);const q=lerp(1,v,io((T-w-.4)/1.5));return lerp(q,1,p)});const b=TG(f);const m=T>e+.1?Math.min(5,Math.floor((T-e-.1)/.27)):null;
  top('TGC is the\n*equalizer*');mach(b,'tgc',.5,T>e+1.9?null:m);
  // a pulse weakening as it travels
  const p=((T-w)%1.5)/1.5;if(T>w&&T<e-.1){const y=430+p*560;g.save();g.beginPath();g.roundRect(66,398,948,630,20);g.clip();g.beginPath();g.arc(540,240,y-240,Math.PI*.5-.5,Math.PI*.5+.5);g.strokeStyle='#38BDF8';g.globalAlpha=(1-p)*.95;g.lineWidth=18*(1-p)+3;g.lineCap='round';g.stroke();g.restore()}
  if(m!=null&&T<e+1.9){const y=398+(m+.5)*105;al(.3,()=>{g.save();g.beginPath();g.roundRect(66,398,948,630,20);g.clip();g.beginPath();g.arc(540,398-168,168+(m+.5)*105,Math.PI*.5-.62,Math.PI*.5+.62);g.strokeStyle='#38BDF8';g.lineWidth=96;g.stroke();g.restore()})}},
rule(){tag3();const d=cue('Dark everywhere'),u=cue('Use gain'),d2=cue('Dark only'),u2=cue('Use TGC');top('Ask one\n*question*');
  const row=(y,at,ua,b,q,r,q0)=>rise(at,()=>{rr(40,y,1000,455,40,T>=q0?'#0B4A6B':INK);const w=560,h=w*(UH-24)/UW;usImg(b,62,y+(455-h)/2,w);txt(q,660,y+130,58,{w:900,c:'#fff',ls:-.04});pop(ua,825,y+320,()=>{rr(655,y+255,345,130,65,'#0EA5E9');txt(r,827,y+345,72,{w:900,a:'center',c:'#fff'})})});
  row(372,.05,u,G(.2),'Dark\neverywhere?','Gain',d-.1);row(850,.2,u2,TG(FAR),'Dark at\nthe bottom?','TGC',d2-.1)},
test(){tag3();const q=cue('Which knob'),a=cue('TGC.'),br=cue('Bring that');const p=io((T-br-.2)/1.2);const b=TG(STR.map(v=>lerp(v,1,p)));
  if(T<a)top('Your turn:\nwhich *knob?*');else top('*TGC.* One slider,\none depth.',a);mach(b,T<a?null:'tgc',.5,T<a?null:3);
  if(T>q&&T<a){const n=clamp((T-q)/(a-q));rr(66,1040,948*(1-n),10,5,'#38BDF8')}
  pop(br+1.5,540,960,()=>pill('Even, top to bottom',540,968,{sz:50,fill:'#059669'}))},
outro(){txt('Sono*Buddy*',540,134,38,{w:800,a:'center'});rise(.05,()=>txt('Now *you* try it',540,300,116,{w:900,a:'center',ls:-.05}));
  phone('kn',540,850,960,.15,0);pop(cue('Knobology Trainer')-.1,540,1330,()=>pill('Knobology Trainer',540,1300,{sz:58,fill:A}));rise(cue('Knobology Trainer')+.7,()=>pill('In the SonoBuddy app. Link in bio',540,1420,{sz:42,fill:INK}))}};

ACC.why='#0EA5E9';
const darkG=k=>{const b=TG(FAR);return{...b,gain:b.gain*k}};
const lab=(s,x,y,c,at,a='center')=>pop(at,x,y,()=>pill(s,x,y,{sz:46,fill:c,a}));
const bigImg=b=>{rr(40,372,1000,948,44,INK);usImg(b,66,520,948)};
E.why={
problem(){tag3();const f=cue('looks fine'),d=cue('almost black'),sl=cue('Same liver'),w=cue('So why');
  swap([['Same liver.\n*Two* brightnesses.',0],['Why does the\nbottom go *dark?*',w]]);bigImg(TG(FAR));
  lab('Looks fine',300,640,'#059669',f);lab('Almost black',760,1100,RED,d);
  rise(sl,()=>txt('Same liver. Same patient.',540,1240,58,{w:800,a:'center',c:'#fff'}));al(1-on(sl,.2),()=>{})},
why(){tag3();const dn=.25,ab=cue('absorbs'),sca=cue('scatters'),bk=cue('Then the echo'),so=cue('So an echo'),li=cue("The liver didn't");
  swap([['Sound *runs out*\nof energy',0],['The echo makes\nthe trip *twice*',bk],['Deep echoes come\nback *weaker*',so],['The liver didn’t\nchange. The *echo* did.',li]]);
  rr(40,372,1000,948,44,INK);
  // tissue column
  g.save();g.beginPath();g.roundRect(70,470,560,820,24);g.clip();const gr=g.createLinearGradient(0,470,0,1290);gr.addColorStop(0,'#5B3A3A');gr.addColorStop(1,'#3A2430');g.fillStyle=gr;g.fillRect(70,470,560,820);const R=rnd(71);for(let i=0;i<420;i++){circ(70+R()*560,470+R()*820,2+R()*3,'rgba(255,255,255,.09)')}g.restore();
  rr(270,392,160,84,20,'#CBD5E1');rr(255,462,190,26,10,'#F8FAFC');txt('probe',465,450,38,{w:800,c:'#94A3B8'});
  const D=[620,880,1190];D.forEach((y,i)=>{rr(215,y,270,20,10,'#F8D7B5')});
  const E0=[1,.55,.2];
  // pulse down, fading with depth
  const cyc=2.6;if(T>dn){const p=((T-dn)%cyc)/cyc;const down=T<bk||T>=so;const yy=488+p*(1190-488);const amp=Math.exp(-2.1*p);if(T<bk){for(let k=0;k<3;k++){const y=yy-k*26;if(y>488)al((.4+.6*amp)*(1-k*.25)*clamp((1-p)/.06),()=>{path([[350-150*amp-24,y],[350+150*amp+24,y]],'#38BDF8',5+19*amp)})}
    al(on(.3)*(1-on(bk-.3,.25)),()=>{txt('ENERGY\nLEFT',670,520,36,{w:900,c:'#94A3B8',ls:.01});rr(720,640,200,560,24,'#1E293B');const h=Math.max(24,560*amp);rr(720,1200-h,200,h,24,amp>.5?'#38BDF8':amp>.25?'#FBBF24':'#F87171')});
    if(T>ab)[[-1,.1],[1,.35],[-1,.6],[1,.8]].forEach(([sd,q],k)=>{const z=clamp((p-q)/.16);if(z>0&&z<1)al((1-z)*Math.exp(-1.5*q),()=>path([[350+sd*(70+z*90),488+q*702-z*20],[350+sd*(100+z*110),488+q*702-z*46]],T>sca?'#FBBF24':'#38BDF8',9))})}}
  if(T>=bk){D.forEach((y,i)=>{const p=clamp((T-bk-.1-i*.45)/1.5);if(p<=0||p>=1)return;const a=lerp(Math.sqrt(E0[i]),E0[i],p);const yy=lerp(y,488,p);for(let k=0;k<2;k++)al(a,()=>path([[350-90*a-14,yy+k*24],[350+90*a+14,yy+k*24]],'#4ADE80',4+13*a))})}
  // echo strength bars
  al(on(bk+.3),()=>txt('ECHO THAT\nCOMES BACK',670,520,36,{w:900,c:'#94A3B8',ls:.01}));
  D.forEach((y,i)=>{const p=on(bk+1.3+i*.5,.5);if(p<=0)return;rr(670,y-22,320,64,14,'#1E293B');rr(670,y-22,Math.max(28,320*E0[i]*p),64,14,'#4ADE80')});
  rise(so+.2,()=>{txt('near the skin: strong',670,D[0]+92,33,{w:800,c:'#E2E8F0',ls:-.02});txt('deep: weak',670,D[2]+88,38,{w:800,c:'#E2E8F0',ls:-.02})})},
gain(){tag3();const am=cue('It amplifies'),us=cue('So use it'),wa=cue('But watch'),ra=cue('Raise the gain'),no=cue('and now'),th=cue("That's the reason");
  swap([['Gain: every echo,\n*same* boost',0],['Use it when it’s\nwrong *everywhere*',us],['But if only the\n*bottom* is dark...',wa],['Fix the bottom,\n*lose the top*',no],['That’s why we\nhave *TGC*',th]]);
  let b;if(T<wa){const k=T<us?lerp(.2,1,io((T-am)/1.8)):T<us+1.2?1:lerp(1,.25,io((T-us-1.2)/.6))*1;const k2=T>us+1.8?lerp(.25,1,io((T-us-2)/1.2)):k;b=G(T>us+1.8?k2:k)}else b=darkG(lerp(1,5.2,io((T-ra)/2.2)));
  mach(b,'gain',kv(b));
  if(T<us&&T>am)[470,640,810,980].forEach((y,i)=>al(on(am+.2+i*.1,.3),()=>{txt('+',966,y,84,{w:900,a:'center',c:'#38BDF8'})}));
  lab('Washed out',540,560,RED,no);if(T>no)lab('OK now',760,980,'#059669',no+.3)},
tgc(){tag3();const kn=cue('The machine knows'),bo=cue('So it can boost'),e=cue('Each slider'),n=cue('Now the same');
  swap([['TGC: *time* gain\ncompensation',0],['Later echo =\n*deeper* echo',kn],['Boost the *late*\nones more',bo],['Each slider,\n*one depth*',e],['Same tissue,\n*same gray*',n]]);
  const f=FAR.map((v,i)=>{const at=T<e?bo+.2+i*.32:0;const p=io((T-(bo+.2+i*.34))/.5);return lerp(v,1,p)});const b=TG(f);const m=T>bo&&T<bo+2.4?clamp(Math.floor((T-bo-.2)/.34),0,5):null;
  mach(b,'tgc',.5,T>e?(Math.floor((T-e)/.33)%6):m);
  if(T>kn&&T<bo+.3){al(on(kn,.3)*(1-on(bo,.3)),()=>{const p=clamp((T-kn)/2.2);path([[968,440],[968,985]],'#64748B',8);txt('early',930,470,40,{w:900,a:'right',c:'#4ADE80'});txt('late',930,995,40,{w:900,a:'right',c:'#FBBF24'});circ(968,lerp(440,985,p),20,p<.5?'#4ADE80':'#FBBF24')})}
  if(T>e&&T<n){const k=Math.floor((T-e)/.33)%6;al(.28,()=>{g.save();g.beginPath();g.roundRect(66,398,948,630,20);g.clip();g.beginPath();g.arc(540,230,168+(k+.5)*105,Math.PI*.5-.62,Math.PI*.5+.62);g.strokeStyle='#38BDF8';g.lineWidth=96;g.stroke();g.restore()})}
  lab('Even, top to bottom',540,968,'#059669',n+.3)},
matters(){tag3();const hi=cue('Too much'),sl=cue('look like sludge'),lo=cue('Too little');swap([['*Brightness* is how\nyou judge tissue',0],['Too much gain\n*fakes* a finding',hi],['Too little gain\n*hides* one',lo]]);
  const k=T<lo?lerp(1,6,io((T-hi-.1)/1)):lerp(6,.13,io((T-lo)/.8));bigImg(G(k));
  if(T<lo){if(T>hi+.8){const p=on(hi+.8);al(p,()=>{g.beginPath();g.ellipse(565,853,165,128,0,0,7);g.strokeStyle=RED;g.lineWidth=10;g.stroke()})}lab('Not really sludge',540,1240,RED,sl)}else lab('What are you missing?',540,1240,RED,lo+.6)},
when(){tag3();const ev=cue('is it wrong everywhere'),od=cue('only at one depth'),u=cue('Everywhere, use'),u2=cue('One depth, use'),fl=cue('Then check');
  if(T<fl){swap([['Before you touch\na control, *ask*',0]]);
   const row=(y,at,ua,b,q,r)=>rise(at,()=>{rr(40,y,1000,455,40,T>=ua?'#0B4A6B':INK);const w=560,h=w*(UH-24)/UW;usImg(b,62,y+(455-h)/2,w);txt(q,660,y+130,58,{w:900,c:'#fff',ls:-.04});pop(ua,825,y+320,()=>{rr(655,y+255,345,130,65,'#0EA5E9');txt(r,827,y+345,72,{w:900,a:'center',c:'#fff'})})});
   row(372,Math.min(.3,ev),u,G(.2),'Wrong\neverywhere?','Gain');row(850,Math.min(.5,od),u2,TG(FAR),'Wrong at\none depth?','TGC')}
  else{top('Then check\nyour *fluid*',fl);bigImg(OPT());const bl=cue('It should be');pop(bl,565,853,()=>txt('Black',565,878,76,{w:900,a:'center',c:'#4ADE80'}));lab('Liver: medium gray',540,1240,'#059669',bl+.7)}}};

// ── Color Doppler, on the app's own vessel images ──
ACC.color='#0EA5E9';
const skin=(fat=.7)=>[{kind:'layer',top:0,bottom:.12,echo:1},{kind:'layer',top:.12,bottom:fat,echo:.26,texture:'coarse'},{kind:'layer',top:fat,bottom:fat+.07,echo:.95}];
const tube=(y0,y1,r,o={})=>({kind:'tube',pts:[[-3,y0],[3,y1]],radius:r,echo:.02,...o});
const VW={echo:.75,width:.05},AW={echo:1,width:.08},ART=tube(2.75,2.6,.3,{wall:AW});
const vs=(shapes,color,note)=>({probe:'linear',depth:4,width:4,annotation:note||'LEG VEIN LONG',shapes:[...skin(),...shapes],color});
const VB=[-1.1,.95,1.1,2.4],vc=(o={})=>({box:VB,steer:-20,...o});
const SCN={
 none:vs([tube(1.75,1.6,.42,{wall:VW}),ART],vc()),
 fill:vs([tube(1.75,1.6,.42,{wall:VW,flow:{dir:-1}}),ART],vc()),
 alias:vs([tube(1.75,1.6,.42,{wall:VW,flow:{dir:-1}}),tube(1.75,1.6,.25,{flow:{dir:1}}),ART],vc()),
 noisy:vs([tube(1.75,1.6,.42,{wall:VW,flow:{dir:-1}}),ART],vc({noise:.8})),
 flat:vs([tube(1.7,1.7,.42,{wall:VW}),ART],{box:[-1.1,.95,1.1,2.4],steer:0}),
 steer:vs([tube(1.7,1.7,.42,{wall:VW,flow:{dir:-1}}),ART],{box:[-1.1,.95,1.1,2.4],steer:-20}),
 cca:{probe:'linear',depth:4,width:4,annotation:'CAROTID LONG',shapes:[...skin(.45),{kind:'layer',top:.52,bottom:.75,echo:.36,texture:'striated'},tube(2.25,2.05,.36,{wall:AW,flow:{dir:1}}),tube(2.25,2.05,.21,{flow:{dir:-1}})],color:{box:[-1.2,1.4,1.2,2.8],steer:20}}};
const CC={};
const scn=k=>{if(!CC[k]){const c=document.createElement('canvas');c.width=1200;c.height=900;const x=c.getContext('2d');x.scale(3,3);ENG.renderScene(x,SCN[k],{labels:false});CC[k]=c}return CC[k]};
function vim(k,x,y,w,k2,p=0){const h=w*.75;g.save();g.beginPath();g.roundRect(x,y,w,h,20);g.clip();g.drawImage(scn(k),x,y,w,h);if(k2&&p>0){al(p,()=>g.drawImage(scn(k2),x,y,w,h))}g.restore();return h}
const pt=(k,at,x,y,w)=>{const q=ENG.scenePx(SCN[k],at);return[x+q[0]*w/400,y+q[1]*w/400]};
/** Blood cells drifting along the vein. */
function cells(k,x,y,w,y0,y1,n,c,v=.22){const Q=rnd(29);for(let i=0;i<n;i++){const j=Q(),z=Q(),u=(j+T*v/3.8*(.8+.4*z)*1.3)%1,dy=(Q()-.5)*.6;const X=1.75-u*3.5,Y=y0+(y1-y0)*(X+3)/6+dy;const [a,b]=pt(k,[X,Y],x,y,w);const e=Math.min(1,u*8,(1-u)*8);al(e,()=>circ(a,b,9,c))}}
const IX=66,IY=396,IW=948;
function bar(x,y,h){const q=g.createLinearGradient(0,y,0,y+h);[['0','#FDE047'],['.25','#EF4444'],['.49','#7F1D1D'],['.51','#1E3A8A'],['.75','#2563EB'],['1','#67E8F9']].forEach(([a,c])=>q.addColorStop(+a,c));g.fillStyle=q;g.beginPath();g.roundRect(x,y,40,h,8);g.fill();rr(x,y+h/2-3,40,6,3,'#000')}
function scaleUi(v,hot){const y=1112;txt('COLOR SCALE',66,y+62,38,{w:900,c:hot?'#7DD3FC':'#CBD5E1',ls:.02});txt('±'+Math.round(v)+' cm/s',1014,y+64,50,{w:900,a:'right',c:'#fff'});const p=clamp(Math.log(v/2.2)/Math.log(60/2.2));rr(66,y+112,948,14,7,'#334155');rr(66,y+112,Math.max(14,948*p),14,7,hot?'#38BDF8':'#64748B');circ(66+948*p,y+119,28,'#F8FAFC');txt('Low: slow flow',66,y+178,32,{w:700,c:'#94A3B8'});txt('High: fast flow',1014,y+178,32,{w:700,a:'right',c:'#94A3B8'})}
const cardBg=()=>rr(40,372,1000,948,44,INK);
E.color={
problem(){tag3();const n=cue("But there's"),q=cue('Is it blocked');swap([['Color is on.\nThe vein is *open.*',0],['So where’s\nthe *color?*',n]]);cardBg();vim('none',IX,IY,IW);
  {const p=on(cue('the box is'),.35)*(T<n?1:.45);if(p>0)al(p,()=>{const t=Math.tan(20*Math.PI/180),c=[[-1.1,.95],[1.1,.95],[1.1,2.4],[-1.1,2.4]].map(([x,y])=>pt('none',[x-t*(y-.95),y],IX,IY,IW));path([...c,c[0]],'#38BDF8',9)})}lab('Color box',540,470,'#475569',cue('the box is'));lab('No color',540,1190,'#475569',n);if(T>q)lab('Blocked?',540,1190,RED,q)},
why(){tag3();const m=cue('It shows motion'),y=cue('And you tell'),s=cue('Set it for'),sl=cue('and slow vein'),bm=cue('The blood is moving'),ig=cue('The machine is ignoring');
  swap([['Color doesn’t\nshow *blood*',0],['It shows *motion*,\ntoward or away',m],['You set *how fast*\nto look',y],['Slow flow gets\n*filtered out*',sl],['The blood is moving.\n*It’s being ignored.*',bm]]);cardBg();
  if(T<y){ // probe, beam, blood toward and away
    rr(440,410,200,96,22,'#CBD5E1');rr(422,496,236,28,10,'#F8FAFC');al(.22,()=>{g.beginPath();g.moveTo(440,524);g.lineTo(640,524);g.lineTo(640,1290);g.lineTo(440,1290);g.closePath();g.fillStyle='#38BDF8';g.fill()});
    const A1=on(m);const ph=T*.35%1;[['TOWARD',250,'#EF4444',-1],['AWAY',830,'#3B82F6',1]].forEach(([t,x,c,d],i)=>al(Math.max(.0,on(m+.5+i*.55)),()=>{for(let k=0;k<4;k++){const u=(k/4+ph)%1;const yy=d<0?lerp(1130,640,u):lerp(640,1130,u);al(Math.min(1,u*5,(1-u)*5),()=>circ(x,yy,26,c))}path(d<0?[[x+90,1130],[x+90,650]]:[[x-90,640],[x-90,1120]],c,14);const e=d<0?650:1120,X=x-d*90;path([[X-26,e-d*30],[X,e],[X+26,e-d*30]],c,14);txt(t,x,1240,50,{w:900,a:'center',c:'#fff'})}));
    al(1-A1,()=>{const Q=rnd(13);for(let i=0;i<22;i++)circ(90+((Q()*900+T*50)%900),600+Q()*620,20,'#64748B');});
  }else if(T<bm){ // speeds against the cutoff
    const X=80,Wd=900,cut=lerp(.14,.42,io((T-s-.2)/1.1));txt('HOW FAST THE BLOOD MOVES',X,470,38,{w:900,c:'#94A3B8',ls:.01});
    [['Artery',.86,600,'#EF4444'],['Vein',.17,860,'#3B82F6']].forEach(([t,v,yy,c],i)=>{const hid=v<cut;txt(t,X,yy,54,{w:900,c:hid?'#64748B':'#fff'});rr(X,yy+26,Wd,96,20,'#1E293B');al(hid?.35:1,()=>{rr(X,yy+26,Wd*v,96,20,c);for(let k=0;k<4;k++){const u=(k/4+T*v*.8)%1;al(Math.min(1,u*6,(1-u)*6)*.8,()=>circ(X+24+u*(Wd*v-48),yy+74,13,'#fff'))}});if(hid)pop(sl,X+470,yy+74,()=>pill('Too slow: not shown',X+650,yy+88,{sz:42,fill:'#475569'}))});
    const cx=X+Wd*cut;g.setLineDash([22,16]);path([[cx,612],[cx,1040]],'#FBBF24',9);g.setLineDash([]);
    txt('The scale moves this line',clamp(cx,330,760),1120,42,{w:800,a:'center',c:'#FBBF24'});
    rise(s+.3,()=>txt('Set for a fast artery',540,1220,52,{w:900,a:'center',c:'#fff'}));
  }else{vim('none',IX,IY,IW);al(on(bm),()=>cells('none',IX,IY,IW,1.75,1.6,22,'#93C5FD'));scaleUi(50,false);lab('Ignored',540,1020,'#475569',ig)}},
scale(){tag3();const f=cue('and the vein'),lo=cue('But go too low'),w=cue('and the color wraps'),n=cue("That's called"),r=cue('Raise the scale'),cl=cue('until it clears');
  swap([['Lower the scale,\nthe vein *fills in*',0],['Too low, and the\ncolor *wraps*',lo],['That’s\n*aliasing*',n],['Raise it until\nit *clears*',r]]);cardBg();
  let v=50*Math.pow(8/50,io((T-.15)/Math.max(.6,f-.1)));if(T>lo)v=8*Math.pow(3/8,io((T-lo-.3)/1.1));if(T>r)v=3*Math.pow(8/3,io((T-r-.2)/1));
  const a=v>12?0:clamp((12-v)/4),al2=clamp((5.4-v)/1.6);if(al2>0)vim('fill',IX,IY,IW,'alias',al2);else vim('none',IX,IY,IW,'fill',a);
  bar(IX+26,IY+130,230);scaleUi(v,true);
  if(T>w&&T<r){const p=on(w,.5);al(p,()=>{const x=IX+46+44,t=IY+140,b=IY+350;path([[x,b],[x+44,b-40],[x+44,t+40],[x,t]],'#fff',9);path([[x+24,t-16],[x,t],[x+16,t+26]],'#fff',9)});lab('Wrapped to the other color',560,1040,RED,w+.3)}
  if(T>=r)lab('Clean fill',540,1040,'#059669',cl)},
angle(){tag3();const c=cue('Check your'),s=cue('If blood runs'),n=cue("it isn't moving"),m=cue("so there's almost"),st=cue('Steer the box');
  swap([['Still nothing?\nCheck your *angle*',0],['Straight across =\n*nothing to measure*',s],['*Steer* the box, or\ntilt the probe',st]]);cardBg();
  const p=on(st+.5,.6);vim('flat',IX,IY,IW,'steer',p);
  if(T<st+.5)cells('flat',IX,IY,IW,1.7,1.7,18,'#93C5FD');
  // beam and flow arrows
  const k='flat',tl=io((T-st-.1)/.8)*20*Math.PI/180;const [bx,by]=pt(k,[0,1.7],IX,IY,IW);const L=250;const ux=Math.sin(tl)*(1),uy=Math.cos(tl);al(on(c),()=>{path([[bx+ux*L,by-uy*L],[bx,by]],'#FBBF24',12);path([[bx-26+ux*30,by-46],[bx,by-6],[bx+30+ux*30,by-42]],'#FBBF24',12);pill('Beam',bx+ux*L+(20+90),by-L+30,{sz:40,fill:'#B45309'})});
  al(on(s),()=>{const fy=by+86;path([[bx+230,fy],[bx-230,fy]],'#fff',12);path([[bx-196,fy-28],[bx-232,fy],[bx-196,fy+28]],'#fff',12)});
  const good=T>st+.5;rise(s+.2,()=>{txt(good?'Beam at an angle':'Beam at 90°',66,1205,54,{w:900,c:'#fff'});txt('Toward or away:',66,1278,42,{w:700,c:'#94A3B8'});rr(420,1240,594,48,14,'#1E293B');rr(420,1240,Math.max(16,594*lerp(.02,.6,p)),48,14,good?'#4ADE80':'#F87171')})},
matters(){tag3();const a=cue('The wrong setting'),b=cue('Or it can');top('The wrong setting\n*fools* you');
  const row=(y,at,k,t1,t2)=>rise(at,()=>{rr(40,y,1000,455,40,INK);vim(k,62,y+22,548);txt(t1,646,y+120,50,{w:800,c:'#CBD5E1',ls:-.03});txt(t2,646,y+262,62,{w:900,c:'#F87171',ls:-.04})});
  row(372,Math.min(a,.5),'none','Open vein','Looks\nblocked');row(850,b,'cca','Normal flow','Looks like a\nnarrowing')},
when(){tag3();const L=[['Lower the scale','lower the scale'],['Wall filter low','keep the wall'],['Check your angle','check your angle'],['Gain: speckles, then back off','and turn color'],['Leg vein: squeeze the calf','In a leg vein']].map(([t,q])=>[t,cue(q)]);const sp=cue('until it speckles'),bo=cue('then back off');
  top('Before you say\n*no flow*');cardBg();const w=640,x=220,y=392;const k=T<L[0][1]+.5?['none']:T>sp&&T<bo+.3?['fill','noisy',on(sp,.4)]:['none','fill',T>bo?1:on(L[0][1]+.5,.6)];vim(k[0],x,y,w,k[1],k[2]);
  L.forEach(([t,at],i)=>{const yy=898+i*83,d=T>=at;rr(66,yy,948,72,20,d?'#0B4A6B':'#1E293B');const p=on(at,.3);circ(112,yy+36,24,d?'#22C55E':'#334155');if(p>0)al(p,()=>path([[101,yy+36],[109,yy+45],[124,yy+27]],'#fff',7));txt(t,160,yy+52,46,{w:800,c:d?'#fff':'#94A3B8',ls:-.02})})}};

// ── Registry Prep: tardus parvus ──
ACC.tardus='#059669';
const GR='#34D399',tagR=()=>{txt('Sono*Buddy* Registry Prep',60,134,38,{w:800});pill('RVT',1020,122,{sz:30,fill:A,a:'right'})};
const gs=(p,c,w)=>Math.exp(-(((p-c)/w)**2));
const wN=p=>gs(p,.13,.055)-.26*gs(p,.3,.06)+.12*gs(p,.47,.08);
const wT=p=>.13+.25*(p<.36?Math.sin(Math.PI/2*p/.36)**2:Math.cos(Math.PI/2*Math.min(1,(p-.36)/.52))**2);
const wS=p=>.36*gs(p,.13,.05)+.03*gs(p,.3,.1); // small but still sharp
const wH=p=>.34*gs(p,.12,.04);
const wmix=(a,b,k)=>p=>lerp(a(p),b(p),k);
/** Spectral trace on a black screen. o: n beats, dia highlight 0..1, col */
function wv(x,y,w,h,f,o={}){const n=o.n||2,bl=y+h*(o.bl||.8),A0=h*(o.amp||.66);g.save();g.beginPath();g.roundRect(x,y,w,h,20);g.clip();g.fillStyle='#000';g.fillRect(x,y,w,h);
  const sw=o.still?1:clamp((T-(o.at||0))/(o.sweep||1.6));const R=rnd(5);const st=5;
  for(let i=0;i<w;i+=st){const u=i/w,p=(u*n)%1,v=f(p),a=.35+.5*R(),z=R();if(u>sw)continue;const hi=o.dia&&p>.55?o.dia:0;g.fillStyle=hi?`rgba(52,211,153,${lerp(a,.95,hi)})`:`rgba(226,232,240,${a})`;const top=bl-v*A0*(.96+.06*z);g.fillRect(x+i,Math.min(top,bl),st-1,Math.max(3,Math.abs(bl-top)))}
  g.fillStyle='#64748B';g.fillRect(x,bl-1,w,3);g.beginPath();let first=true;for(let i=0;i<=w*sw;i+=3){const p=((i/w)*n)%1;const Y=bl-f(p)*A0-3;first?g.moveTo(x+i,Y):g.lineTo(x+i,Y);first=false}g.strokeStyle=o.col||'#fff';g.lineWidth=5;g.lineJoin='round';g.stroke();g.restore();return{bl,A0}}
// vessel with a narrowing
const VX0=66,VX1=1014,NX=400,VY=640,VR=92;
const nar=x=>1-.74*gs(x,NX,62);
const TAB=(()=>{const n=300,a=[0];for(let i=1;i<=n;i++){const x=VX0+(VX1-VX0)*i/n;a.push(a[i-1]+nar(x)**1.6)}return a.map(v=>v/a[n])})();
const xOf=u=>{let i=TAB.findIndex(v=>v>=u);if(i<1)i=1;const q=(u-TAB[i-1])/(TAB[i]-TAB[i-1]);return VX0+(VX1-VX0)*(i-1+q)/300};
function vessel(k){const per=1.9,ph=(T%per)/per;const front=lerp(VX0-150,VX1+260,ph);
  const rad=x=>{let r=VR*nar(x);if(x>NX+90)r+=k*34*gs(x,front,170)*clamp((x-NX-90)/90);return r};
  g.save();g.beginPath();for(let x=VX0;x<=VX1;x+=6)x===VX0?g.moveTo(x,VY-rad(x)):g.lineTo(x,VY-rad(x));for(let x=VX1;x>=VX0;x-=6)g.lineTo(x,VY+rad(x));g.closePath();g.fillStyle='#7F1D1D';g.fill();g.clip();
  // pulse: tall and tight before, low and wide after
  const past=front>NX,pw=past?lerp(90,210,k):70;const gr=g.createLinearGradient(front-pw*1.6,0,front+pw*1.6,0);const c=past?.45:.95;gr.addColorStop(0,'rgba(248,113,113,0)');gr.addColorStop(.5,`rgba(248,113,113,${c})`);gr.addColorStop(1,'rgba(248,113,113,0)');g.fillStyle=gr;g.fillRect(VX0,VY-200,VX1-VX0,400);
  const Q=rnd(31),s=T*.11+.02*Math.sin(T/per*2*Math.PI);for(let i=0;i<46;i++){const u=(Q()+s)%1,q=Q()*2-1,x=xOf(u);circ(x,VY+q*rad(x)*.78,10,'#FECACA')}g.restore();
  // plaque + wall
  for(const d of [-1,1]){g.beginPath();g.moveTo(NX-150,VY+d*VR);for(let x=NX-150;x<=NX+150;x+=6)g.lineTo(x,VY+d*VR*nar(x));g.lineTo(NX+150,VY+d*VR);g.closePath();g.fillStyle='#FCD34D';g.fill();
    g.beginPath();for(let x=VX0;x<=VX1;x+=6){const y=VY+d*(Math.max(VR,x>NX+90?rad(x):0)+9);x===VX0?g.moveTo(x,y):g.lineTo(x,y)}g.strokeStyle='#F8D7B5';g.lineWidth=18;g.stroke();
    al(k,()=>{g.beginPath();let f=1;for(let x=NX+130;x<=VX1;x+=6){const y=VY+d*(rad(x)+9);f?g.moveTo(x,y):g.lineTo(x,y);f=0}g.strokeStyle=GR;g.lineWidth=18;g.stroke()})}}
const probeAt=(x,y)=>{rr(x-60,y-120,120,86,20,'#CBD5E1');rr(x-74,y-44,148,28,10,'#F8FAFC')};
// leg map
const LEG={ao:[300,440],bif:[300,560],cfa:[210,740],pop:[190,1060],end:[190,1270]};
function leg(hot){const seg=(a,b,w,c)=>path([a,b],c,w);const base='#EF4444';al(.35,()=>path([LEG.bif,[390,740],[410,1060],[410,1270]],base,26));
  seg(LEG.ao,LEG.bif,46,base);seg(LEG.bif,LEG.cfa,34,base);seg(LEG.cfa,LEG.pop,30,base);seg(LEG.pop,LEG.end,22,base);
  if(hot){const [a,b]=hot;const pu=.55+.45*Math.sin(T*6);al(.35+.4*pu,()=>path(a,'#FBBF24',b))}}
const site=(p,c)=>{circ(p[0],p[1],30,'#0F172A');circ(p[0],p[1],22,c)};
const wcard=(x,y,w,h,t,f,o,bad)=>{txt(t,x,y-18,40,{w:900,c:bad?'#FCA5A5':'#fff',ls:-.02});wv(x,y,w,h,f,o)};
E.tardus={
question(){tagR();const c=cue('Instead'),k=cue('But this part'),q=cue("So where's");
  swap([['This should\n*shoot up*',0],['Instead, it’s\n*slow and small*',c],['The artery here\nlooks *clean*',k],['So *where’s*\nthe problem?',q]]);
  if(T<k){rr(40,372,1000,460,44,INK);wcard(66,450,948,356,'Normal femoral',wN,{at:.1,sweep:1.5,amp:.7,bl:.76});rise(c-.1,()=>{rr(40,852,1000,460,44,INK);wcard(66,930,948,356,'This patient',wT,{at:c+.1,sweep:1.8,amp:.7,bl:.76},true)})}
  else{cardBg();vim('clean',IX,IY,IW);wv(66,1124,948,176,wT,{still:1,n:3,amp:.9,bl:.88});lab('No plaque here',540,1010,'#059669',k+.5);if(T>q){const p=on(q);al(p,()=>{circ(130,640,58,A);txt('?',130,674,92,{w:900,a:'center',c:'#fff'})})}}},
why(){tagR();const f=cue('First, a tight'),p1=cue("so the peak"),pv=cue("That's parvus"),s=cue('Second, healthy'),g1=cue('the walls beyond'),so=cue('So instead'),td=cue("That's tardus");
  swap([['The problem\nis *upstream*',0],['Less blood\n*gets through*',f],['*Parvus*\n= small',pv],['Healthy arteries\n*stretch*',s],['The walls *soak up*\nthe sharp rise',g1],['*Tardus*\n= slow',td]]);cardBg();
  const k=on(g1,1);vessel(k);probeAt(830,VY-VR-14);
  rise(.15,()=>txt('Narrowing',NX,456,46,{w:900,a:'center',c:'#FCD34D'}));al(on(.3),()=>path([[NX,474],[NX,526]],'#FCD34D',9));
  const m=io((T-so)/1.6);
  al(on(f+.2),()=>wcard(66,900,450,350,'Before it',wN,{still:1,n:2,amp:.72,bl:.78}));
  al(on(p1-.2),()=>{wcard(564,900,450,350,'Beyond it',wmix(wS,wT,m),{still:1,n:2,amp:.72,bl:.78,col:T>so?GR:'#fff'},true)});
  if(T>p1&&T<s)lab('Small peak',790,1215,RED,pv);if(T>so+1)lab('Slow climb',790,1215,'#059669',td);
  if(T>g1&&T<so+.5)lab('Stretches',760,810,'#059669',g1+.4)},
diastole(){tagR();const d=cue('Diastolic flow'),w=cue('Because the tissue'),o=cue('its small vessels'),l=cue('That lowers');
  swap([['Diastolic flow\n*holds up*',0],['The tissue *needs*\nmore blood',w],['Small vessels\n*open up*',o],['Lower resistance,\n*steady flow*',l]]);cardBg();
  wv(66,398,948,360,wT,{still:1,n:2,amp:.95,bl:.86,dia:on(d,.5)});if(T>d)rise(d+.1,()=>txt('Diastole',800,470,46,{w:900,a:'center',c:GR}));
  const p=io((T-o)/1.3);const Y=1030,X0=112,X1=360,X2=1014;const ys=[-190,-95,0,95,190];
  path([[X0,Y],[X1,Y]],'#EF4444',84);ys.forEach(q=>{g.beginPath();g.moveTo(X1-20,Y+q*.12);g.bezierCurveTo(X1+130,Y+q*.2,X1+120,Y+q,X1+280,Y+q);g.lineTo(X2-20,Y+q);g.strokeStyle='#EF4444';g.lineWidth=lerp(13,56,p);g.lineCap='round';g.stroke()});
  const sp=lerp(.05,.17,p);ys.forEach((q,j)=>{for(let i=0;i<5;i++){const u=((i/5+j*.07+T*sp)%1);const x=lerp(X1+290,X2-20,u);al(Math.min(1,u*6,(1-u)*6),()=>circ(x,Y+q,lerp(5,13,p),'#FECACA'))}});
  for(let i=0;i<5;i++){const u=(i/5+T*sp*1.3)%1;circ(lerp(X0,X1,u),Y+((i*37)%50)-25,13,'#FECACA')}
  if(T>w&&T<o)lab('Not enough blood',700,1030,'#B45309',w+.2);if(T>l)lab('Resistance drops',700,1030,'#059669',l)},
use(){tagR();const a=cue('If the common'),b=cue('If the femoral is normal'),c=cue('In the kidney'),tm=cue('The time cutoff'),lk=cue('look above'),bt=cue('the problem is between');
  swap([['Find disease you\n*can’t see*',0],['Bad at the groin?\n*Look above*',a],['Bad at the knee?\n*Look between*',b],['Same idea in\nthe *kidney*',c],['Time the\n*upstroke*',tm]]);cardBg();
  if(T<c){const B=T>=b;leg(B?(T>bt-.3?[[[204,775],[192,1025]],58]:null):(T>lk?[[LEG.ao,LEG.bif,[222,718]],74]:null));
    txt('Aorta',350,470,38,{w:800,c:'#CBD5E1'});txt('Iliac',378,620,38,{w:800,c:'#CBD5E1'});
    al(on(a-.1),()=>{site(LEG.cfa,B?GR:'#F87171');path([[250,740],[500,640]],'#64748B',6);wcard(510,500,504,290,'Common femoral',B?wN:wT,{still:1,n:2,amp:.68,bl:.78},!B)});
    al(on(b),()=>{site(LEG.pop,'#F87171');path([[230,1060],[500,1060]],'#64748B',6);wcard(510,920,504,290,'Popliteal',wT,{still:1,n:2,amp:.68,bl:.78},true)});
    if(B&&T>bt)lab('Look here',330,900,'#B45309',bt)}
  else{ // kidney
    path([[170,410],[170,800]],'#EF4444',74);path([[190,600],[560,600]],'#EF4444',44);for(const d of[-1,1]){g.beginPath();g.moveTo(300,600+d*24);g.quadraticCurveTo(345,600-d*14,390,600+d*24);g.closePath();g.fillStyle='#FCD34D';g.fill()}
    g.beginPath();g.moveTo(640,560);g.bezierCurveTo(600,380,960,360,960,600);g.bezierCurveTo(960,840,600,820,640,640);g.bezierCurveTo(690,620,690,580,640,560);g.fillStyle='#9A4B3C';g.fill();[[-1,.9],[-.35,1.2],[.35,1.2],[1,.9]].forEach(([q,r])=>path([[560,600],[660,600+q*40],[660+r*110,600+q*130]],'#EF4444',16));
    txt('Main renal artery',410,510,38,{w:800,a:'center',c:'#FCD34D'});site([775,556],'#F87171');txt('Segmental artery',800,850,38,{w:800,a:'center',c:'#FCA5A5'});
    const W=wv(66,880,948,380,wT,{at:c+.4,sweep:1.4,n:1,amp:1.5,bl:.88});al(on(tm),()=>{const x0=70,x1=66+948*.36,yy=918;path([[x0,yy],[x1,yy]],'#FBBF24',9);path([[x0,yy-24],[x0,W.bl]],'#FBBF24',6);path([[x1,yy-24],[x1,W.bl]],'#FBBF24',6);txt('Upstroke time',(x0+x1)/2+6,yy+54,40,{w:900,a:'center',c:'#FBBF24'})});
    if(T>tm)rise(tm+.4,()=>{txt('Over ~70–100 ms',730,956,54,{w:900,a:'center',c:'#fff'});txt('Labs vary',730,1012,40,{w:700,a:'center',c:'#CBD5E1'})})}},
matters(){tagR();const b=cue('Bowel gas'),w=cue('The waveform downstream');swap([['Gas can *hide*\nthe artery',0],['The waveform\n*gives it away*',w]]);cardBg();leg(null);
  txt('Iliac',378,660,38,{w:800,c:'#CBD5E1'});const p=on(b,.7);al(p*.97,()=>{const Q=rnd(8);for(let i=0;i<26;i++)circ(150+Q()*300+Math.sin(T*.8+i)*5,472+Q()*170,44+Q()*32,['#94A3B8','#CBD5E1','#B6C2D1'][i%3])});if(T>b)lab('Bowel gas',300,540,'#475569',b+.4);
  al(on(.2),()=>{site(LEG.cfa,'#F87171');path([[250,740],[500,800]],'#64748B',6)});al(on(w-.2),()=>wcard(510,690,504,320,'Common femoral',wT,{at:w,sweep:1.5,n:2,amp:.68,bl:.78},true));if(T>w)lab('Still abnormal',762,1090,RED,w+.8);if(T>b&&T<w)rise(b+.6,()=>txt('Can’t see\nthe iliac',762,520,60,{w:900,a:'center',c:'#fff',ls:-.04}))},
traps(){tagR();const L=[['One: the','Bad waveform is\n*downstream* of the lesion',wT],['Two: if','Both sides? Think heart:\n*aortic stenosis or low output*',wT],['Three: just','Just *before* an occlusion:\nthe opposite, a *thump*',wH],['Four: a high','High angle or heavy wall\nfilter can *fake* it',wT]];top('Exam *traps*');
  L.forEach(([q,t,f],i)=>{const at=cue(q),y=330+i*248;rise(at-.1,()=>{const now=T>=at&&(i===3||T<cue(L[i+1]?.[0]));rr(40,y,1000,232,36,now?'#064E3B':INK);
    if(i===1){wv(62,y+22,148,188,f,{still:1,n:1,amp:1.5,bl:.86});wv(220,y+22,148,188,f,{still:1,n:1,amp:1.5,bl:.86})}else if(i===3){rr(62,y+22,306,188,20,'#000');path([[92,y+150],[338,y+150]],'#EF4444',44);path([[215,y+150],[290,y+40]],'#FBBF24',9);txt('?',130,y+100,72,{w:900,a:'center',c:'#FBBF24'})}else wv(62,y+22,306,188,f,{still:1,n:2,amp:i===2?1.7:1.5,bl:.86});
    txt(t.replace(/\*/g,''),398,y+(108),i===1?41:45,{w:800,c:'#fff',ls:-.035,lh:1.25})})})},
remember(){tagR();const a=cue('The bad'),b=cue('Look upstream'),q=cue('Now try');top('Remember *this*');rr(40,372,1000,948,44,'#064E3B');rise(a,()=>txt('The bad waveform\nis downstream.',540,560,88,{w:900,a:'center',c:'#fff',ls:-.05,lh:1.08}));rise(b,()=>txt('Look upstream\nfor the lesion.',540,850,88,{w:900,a:'center',c:GR,ls:-.05,lh:1.08}));
  if(T>q)pop(q,540,1180,()=>pill('Quick check: end of this lesson',540,1180,{sz:46,fill:'#fff',c:INK}))}};
SCN.clean={probe:'linear',depth:4,width:4,annotation:'FEMORAL ARTERY LONG',shapes:[...skin(),tube(1.9,1.75,.42,{wall:AW,flow:{dir:-1}})],color:{box:[-1.2,1.1,1.2,2.6],steer:-20}};
/*KNOB*/// ── Remaining Knobology lessons ── (inserted into course.js)
for(const k of ['probe','depth','polish','spectral','calipers','artifacts'])ACC[k]='#0EA5E9';
for(const [k,L] of Object.entries({A:LES.A,O:LES.O,M:LES.M}))for(const s of L.steps){if(s.scene)SCN[k+'.'+s.id]=s.scene;if(s.reveal)SCN[k+'.'+s.id+'.r']=s.reveal}
const MS=id=>LES.M.steps.find(s=>s.id===id);
SCN.klin={...SCN['M.kidney'],probe:'linear',depth:12,width:5.2,annotation:'KIDNEY, LINEAR PROBE'};
SCN.duct={probe:'linear',depth:3,width:4,annotation:'BILE DUCT',shapes:[{kind:'layer',top:0,bottom:3,echo:.42,texture:'tissue'},{kind:'tube',pts:[[-3,1.4],[3,1.4]],radius:.25,echo:.02,wall:{echo:.95,width:.1}}]};
SCN.bclean={...SCN['O.harmonics.r'],readouts:[]};
/** 'sp:cursor:size:baseline:scale' */
const sp=(c,z,b,s)=>{const k=`sp:${Math.round(c)}:${(Math.round(z*2)/2)}:${(Math.round(b*50)/50)}:${Math.round(s/2)*2}`;if(!SCN[k])SCN[k]=LES.spectralScene({gate:[.2,1.91],size:Math.round(z*2)/2,cursor:Math.round(c),baseline:Math.round(b*50)/50,scale:Math.round(s/2)*2});return k};
const P0=(x,y,w=IW,X=IX,Y=IY)=>[X+x/320*w,Y+y/320*w]; // a point on a 320-wide thumbnail of the scene
const full=(k,k2,p)=>{cardBg();vim(k,IX,IY,IW,k2,p)};
const cap2=(s,y=1214,c='#fff')=>txt(s,540,y,50,{w:900,a:'center',c,ls:-.03});
const arrow=(a,b,c,w=12)=>{path([a,b],c,w);const t=Math.atan2(b[1]-a[1],b[0]-a[0]);path([[b[0]-34*Math.cos(t-.5),b[1]-34*Math.sin(t-.5)],b,[b[0]-34*Math.cos(t+.5),b[1]-34*Math.sin(t+.5)]],c,w)};
const ring=(x,y,r,c,at)=>pop(at,x,y,()=>{g.beginPath();g.arc(x,y,r,0,7);g.strokeStyle=c;g.lineWidth=10;g.stroke()});
const plus=(x,y,c='#FACC15',s=24)=>{path([[x-s,y],[x+s,y]],c,7);path([[x,y-s],[x,y+s]],c,7)};
const cal=(a,b,p=1,c='#FACC15')=>{const e=[lerp(a[0],b[0],p),lerp(a[1],b[1],p)];g.setLineDash([12,12]);path([a,e],c,5);g.setLineDash([]);plus(...a,c);plus(...e,c)};
const two=(y,at,k,t1,t2,c='#F87171',ex)=>rise(at,()=>{rr(40,y,1000,455,40,INK);vim(k,62,y+22,548);ex&&ex(62,y+22,548);txt(t1,642,y+120,48,{w:800,c:'#CBD5E1',ls:-.03});txt(t2,642,y+256,60,{w:900,c,ls:-.045})});
/** Checklist with a picture above; imgs[i] shows from item i on. */
const list=(title,items,pic)=>{const L=items.map(([t,q])=>[t,cue(q)]);top(title);cardBg();const h=Math.min(83,430/L.length),w=640;const cur=L.reduce((n,q,i)=>T>=q[1]?i:n,-1);if(pic)pic(cur,220,392,w);const y0=896;
  L.forEach(([t,at],i)=>{const hh=Math.min(100,430/L.length),yy=y0+i*hh,d=T>=at;rr(66,yy,948,hh-11,20,d?'#0B4A6B':'#1E293B');const m=yy+(hh-11)/2;circ(112,m,24,d?'#22C55E':'#334155');al(on(at,.3),()=>path([[101,m],[109,m+9],[124,m-9]],'#fff',7));txt(t,160,m+16,45,{w:800,c:d?'#fff':'#94A3B8',ls:-.02})})};
const slid=(label,val,p,l,r)=>{const y=1112;txt(label,66,y+62,38,{w:900,c:'#7DD3FC',ls:.02});txt(val,1014,y+64,46,{w:900,a:'right',c:'#fff'});rr(66,y+112,948,14,7,'#334155');rr(66,y+112,Math.max(14,948*p),14,7,'#38BDF8');circ(66+948*p,y+119,28,'#F8FAFC');txt(l,66,y+178,32,{w:700,c:'#94A3B8'});txt(r,1014,y+178,32,{w:700,a:'right',c:'#94A3B8'})};
const dark=(x,y,w,k)=>{const h=w*.75;const q=g.createLinearGradient(0,y+h*.12,0,y+h);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.45,`rgba(0,0,0,${.86*k})`);q.addColorStop(1,`rgba(0,0,0,${.97*k})`);g.fillStyle=q;g.fillRect(x,y+h*.1,w,h*.9)};
const prb=(x,y)=>{rr(x-80,y-112,160,84,20,'#CBD5E1');rr(x-95,y-40,190,26,10,'#F8FAFC')};
const tissue=(x,y,w,h,s=71)=>{g.save();g.beginPath();g.roundRect(x,y,w,h,24);g.clip();const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#5B3A3A');q.addColorStop(1,'#3A2430');g.fillStyle=q;g.fillRect(x,y,w,h);const R=rnd(s);for(let i=0;i<w*h/1100;i++)circ(x+R()*w,y+R()*h,2+R()*3,'rgba(255,255,255,.08)');g.restore()};
const sq=(list)=>swap(list);

E.probe={
question(){tag3();const s=cue('Switch to'),q=cue('So why did');sq([['Linear probe:\n*almost nothing*',0],['Curvilinear:\n*there it is*',s],['Same kidney.\nWhy did it *fail?*',q]]);cardBg();const p=on(s,.6);al(1-p,()=>{vim('klin',IX,IY,IW);g.save();g.beginPath();g.roundRect(IX,IY,IW,711,20);g.clip();dark(IX,IY,IW,1);g.restore()});al(p,()=>vim('M.kidney',IX,IY,IW));
  if(T<s)lab('Linear',540,1210,'#475569',.3);else lab('Curvilinear',540,1210,'#059669',s)},
why(){tag3();const h=cue('High frequency makes'),d=cue("That's detail"),w=cue('But tissue weakens'),l=cue('Low frequency keeps');sq([['Every probe\nis a *trade*',0],['High frequency:\n*more detail*',h],['...but it *runs out*\nbefore it gets deep',w],['Low frequency\n*goes deeper*',l]]);cardBg();
  [['HIGH',66,h,26,70,'#38BDF8',1],['LOW',550,Math.min(l,w),74,190,'#FBBF24',0]].forEach(([t,x,at,lam,len,c,hi])=>al(Math.max(.25,on(at-.2)),()=>{const cx=x+232;tissue(x,540,464,750,hi?71:72);prb(cx,540);txt(t,x+24,460,46,{w:900,c});if(T<at)return;const cyc=2.3,p=((T-at)%cyc)/cyc,Y=560+p*720,am=hi?(p<.27?1:Math.exp(-6*(p-.27))):Math.exp(-1.1*p);
    const f=on(hi?h+.8:l+.6);al(f,()=>{const yy=hi?700:1180;if(hi){circ(cx,yy-32,18,'#fff');circ(cx,yy+32,18,'#fff')}else{g.beginPath();g.ellipse(cx,yy,32,68,0,0,7);g.fillStyle='rgba(255,255,255,.75)';g.fill()}});
    al(clamp(am*1.25)*clamp((1-p)/.08),()=>{g.save();g.beginPath();g.rect(x,540,464,750);g.clip();const q=[];for(let i=-len;i<=len;i+=3){const e=Math.exp(-((i/(len*.5))**2));q.push([cx+130*am*e*Math.sin(i/lam*2*Math.PI),Y+i])}path(q,c,10);g.restore()});
    if(hi){if(T>d)lab('Seen as two',cx,830,'#0369A1',d);if(T>w+.6)lab('Too weak',cx,1160,RED,w+.6)}else if(T>l+1.2)lab('Seen as one',cx,1040,'#B45309',l+1.2)}))},
how(){tag3();top('Ask first:\n*how deep* is it?');const R=[['A few centimeters','Linear','Within a few cm: thyroid,\ncarotid, leg veins','lin'],['Deeper, like','Curvilinear','Deep: liver, kidney, OB','cur'],['Between the ribs','Phased array','Between the ribs: heart','pha'],['And an endocavitary','Endocavitary','Right up close: uterus,\novaries','end']];
  R.forEach(([q,n,u,k],i)=>{const at=cue(q),y=372+i*237;rise(Math.min(at,.1+i*.12),()=>{const d=T>=at;rr(40,y,1000,222,36,d?'#0B4A6B':INK);rr(62,y+20,270,182,18,'#000');g.save();g.beginPath();g.rect(62,y+20,270,182);g.clip();const cx=197,ty=y+34;g.beginPath();if(k==='lin')g.rect(cx-70,ty,140,154);else{const [o,ha]={cur:[60,.55],pha:[3,.7],end:[26,1.12]}[k];const r=k==='end'?110:150;g.arc(cx,ty-o*Math.cos(ha)*.9,o,Math.PI/2-ha,Math.PI/2+ha);g.arc(cx,ty-o*Math.cos(ha)*.9,o+r,Math.PI/2+ha,Math.PI/2-ha,true);g.closePath()}g.clip();g.fillStyle='#475569';g.fillRect(62,y,270,230);const Q=rnd(i+3);for(let j=0;j<900;j++){g.fillStyle=`rgba(226,232,240,${Q()*.55})`;g.fillRect(62+Q()*270,y+Q()*222,5,3)}g.restore();
    al(d?1:.45,()=>{txt(n,362,y+88,60,{w:900,c:'#fff',ls:-.04});txt(u,362,y+(u.includes('\n')?138:146),38,{w:700,c:'#CBD5E1',ls:-.02,lh:1.2})})})})},
matters(){tag3();const c=cue("Because gain"),n=cue('If the sound never');sq([['Can’t you just\nturn up the *gain?*',0],['No echo,\n*nothing to boost*',n]]);cardBg();const k=io((T-c-.2)/1.6);g.save();g.beginPath();g.roundRect(IX,IY,IW,711,20);g.clip();vim('klin',IX,IY,IW);dark(IX,IY,IW,1);const w=711*.92/12*5.2,x0=540-w/2;const Q=rnd(Math.floor(T*8)+1);for(let i=0;i<5200*k;i++){g.fillStyle=`rgba(226,232,240,${.15+Q()*.5})`;g.fillRect(x0+Q()*w,IY+52+Q()*650,5,3)}g.restore();
  knob(190,1212,52,lerp(.35,1,k),true);txt('GAIN',300,1228,46,{w:900,c:'#7DD3FC'});if(k>.6)lab('Only noise',740,1212,RED,c+1.4)},
when(){tag3();list('Before *every* exam',[['1. Depth: how deep is it?','think depth first'],['2. Probe: match the depth','then probe'],['3. Preset: match the exam','then the preset'],['Can’t reach it? Lower frequency',"If you can't reach"]],(i,x,y,w)=>vim('M.kidney',x,y,w))}};

const simAt=(d,x,y,w,step)=>{const t=T;if(step)T=Math.floor(T/step)*step;usImg(SIM.optimizedBMode(d,6.4),x,y,w);T=t};
E.depth={
question(){tag3();const j=cue('and the image'),o=cue("It's really one");sq([['A tiny image\nand a *jerky* one',0],['Two problems,\n*one cause*',o]]);cardBg();simAt(20,IX,420,IW,.45);lab('Tiny',330,1170,'#475569',.5);lab('Jerky',740,1170,'#475569',j)},
why(){tag3();const l=cue('then listens'),th=cue("That's about"),ev=cue('And it does that'),de=cue('So the deeper');sq([['The machine\nhas to *wait*',0],['13 microseconds\nper *centimeter*',th],['For *every line*\nin the image',ev],['Deeper means\n*fewer frames*',de]]);cardBg();
  if(T<ev){tissue(90,540,420,740);prb(300,540);for(let i=0;i<=4;i++){txt(i*5+' cm',530,566+i*176,36,{w:800,c:'#94A3B8'})}const cy=3.2,p=((T-.2)%cy)/cy,dn=p<.5,f=dn?p*2:2-p*2,Y=556+f*706;const c=dn?'#38BDF8':'#4ADE80';for(let k=0;k<3;k++)al(1-k*.3,()=>path([[190,Y+(dn?-1:1)*k*22],[410,Y+(dn?-1:1)*k*22]],c,13-k*3));
    txt(dn?'Pulse going down':'Echo coming back',690,640,38,{w:800,c,ls:-.03});if(T>1)rise(1,()=>{txt(String(Math.round((dn?f:2-f)*130)),845,850,150,{w:900,a:'center',c:'#fff',ls:-.05});txt('microseconds',845,920,42,{w:800,a:'center',c:'#94A3B8'})});if(T>th)rise(th,()=>txt('20 cm: about 260\nfor one line',845,1050,40,{w:800,a:'center',c:'#FBBF24',ls:-.02}))}
  else [[66,11,'11 cm','55'],[550,20,'20 cm','30']].forEach(([x,d,t,fps],i)=>{txt(t,x+232,450,54,{w:900,a:'center',c:'#fff'});const h=i?640:352;rr(x,480,464,660,18,'#000');const n=32,rate=26*11/d,q=(T-ev)*rate,ln=Math.floor(q%n),fr=Math.floor(q/n);const Q=rnd(9);for(let j=0;j<n;j++){for(let y=0;y<h;y+=9){const v=Q();if(fr===0&&j>ln)continue;g.fillStyle=`rgba(226,232,240,${(.15+v*.5)*(j<=ln?1:.55)})`;g.fillRect(x+j*14.5,490+y,12,7)}}g.fillStyle='#38BDF8';g.fillRect(x+ln*14.5,490,12,h);if(T>de)rise(de+i*.4,()=>txt('~'+fps+' frames/s',x+232,1230,58,{w:900,a:'center',c:i?'#F87171':'#4ADE80',ls:-.03}))})},
how(){tag3();const f=cue('The gallbladder fills'),d=cue("But don't go"),l=cue('Leave a little');sq([['Bring the\ndepth *up*',0],['Bigger image,\n*faster* frames',f],['Too shallow *cuts\noff* the back',d],['Leave a little\n*room below*',l]]);cardBg();let v=lerp(20,11,io((T-.4)/1.8));if(T>d)v=lerp(11,7,io((T-d-.2)/1.1));if(T>l)v=lerp(7,11,io((T-l-.1)/1));const D=Math.round(v*2)/2;simAt(D,IX,420,IW);slid('DEPTH',Math.round(D)+' cm · ~'+Math.round(77000/(D*128))+' frames/s',(D-6)/15,'Shallow','Deep');if(T>d+.9&&T<l)lab('Can’t see behind it',540,1010,RED,d+.9);if(T>l+1)lab('Shadow would show here',600,1010,'#059669',l+1)},
focus(){tag3();const n=cue("and it's narrowest"),a=cue('Away from it'),s=cue('so two small');sq([['The beam is shaped\nlike an *hourglass*',0],['Narrowest at\nthe *focus*',n],['Away from it,\nthings *blur*',a]]);cardBg();const p=io((T-a-.1)/1.1);const F=lerp(1010,700,p),dy=1010,cx=330;tissue(66,540,560,750);prb(cx,540);const bw=y=>24+Math.abs(y-F)*.42;g.beginPath();for(let y=548;y<=1280;y+=8)y===548?g.moveTo(cx-Math.min(140,bw(y)),y):g.lineTo(cx-Math.min(140,bw(y)),y);for(let y=1280;y>=548;y-=8)g.lineTo(cx+Math.min(140,bw(y)),y);g.closePath();al(.4,()=>{g.fillStyle='#38BDF8';g.fill()});circ(cx-34,dy,17,'#fff');circ(cx+34,dy,17,'#fff');
  al(on(n),()=>{g.beginPath();g.moveTo(600,F);g.lineTo(560,F-22);g.lineTo(560,F+22);g.closePath();g.fillStyle='#FACC15';g.fill();txt('Focus',548,F+15,42,{w:900,a:'right',c:'#FACC15'})});
  txt('ON SCREEN',834,600,36,{w:900,a:'center',c:'#94A3B8'});rr(664,630,350,350,20,'#000');const sp2=lerp(40,14,p),bl=lerp(30,92,p);for(const q of[-1,1]){const x=839+q*52,y=805;const gr=g.createRadialGradient(x,y,0,x,y,bl);gr.addColorStop(0,`rgba(255,255,255,${lerp(1,.75,p)})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,bl,0,7);g.fill()}
  if(T<a)lab('Two dots',839,1050,'#059669',n+.5);else lab('One blur',839,1050,RED,s)},
matters(){tag3();const b=cue('And a slow');top('*Small* and *slow*\nhide things');rise(.05,()=>{rr(40,372,1000,455,40,INK);simAt(20,62,412,548);txt('Tiny target',642,492,48,{w:800,c:'#CBD5E1',ls:-.03});txt('Hard to\nmeasure',642,628,60,{w:900,c:'#F87171',ls:-.045})});two(850,b,'O.persist.r','Slow frames','Can miss a\nmoving valve')},
when(){tag3();const a=cue('Find your'),b=cue('Set the depth');list('Do it in\n*this order*',[['Find your target','Find your'],['Set the depth','Set the depth'],['Focus at it, or just below','Then put the focus'],['Moved? Check focus again','And check']],(i,x,y,w)=>simAt(Math.round(lerp(20,11,io((T-b)/1))*2)/2,x,y+10,w))}};

E.polish={
question(){tag3();const s=cue('Fluid should'),q=cue('So what');sq([['This bladder is\nfull of *fluid*',0],['Fluid should\nbe *black*',s],['So what’s all\nthis *gray?*',q]]);full('O.harmonics');lab('Should be black',540,1210,'#475569',s)},
why(){tag3();const b=cue('Sound bounces'),l=cue('and those echoes'),m=cue('The machine thinks'),d=cue('so it draws');sq([['A lot of it\nis *clutter*',0],['Sound *bounces*\nnear the skin',b],['It comes\nback *late*',l],['Late = deep,\nso it’s drawn *here*',m]]);cardBg();tissue(66,500,948,790);prb(540,500);for(const [y,h]of[[600,14],[690,20]])rr(66,y,948,h,6,'#F8D7B5');txt('Layers near the skin',90,585,36,{w:800,c:'#F8D7B5'});g.beginPath();g.ellipse(540,1010,330,205,0,0,7);g.fillStyle='#000';g.fill();g.strokeStyle='#E2E8F0';g.lineWidth=12;g.stroke();txt('Bladder',540,1262,42,{w:800,a:'center',c:'#CBD5E1'});
  if(T>b){const u=((T-b)*1.15)%4,seg=Math.floor(u),f=u-seg;const pts=[[455,510],[490,685],[525,510],[560,685],[595,510]];const q=pts.slice(0,seg+1);q.push([lerp(pts[seg][0],pts[seg+1][0],f),lerp(pts[seg][1],pts[seg+1][1],f)]);path(q,'#38BDF8',11);circ(...q.at(-1),18,'#fff')}
  if(T>d-.3){const p=on(d-.3,1);g.save();g.beginPath();g.ellipse(540,1010,322,197,0,0,7);g.clip();al(p,()=>{const Q=rnd(4);for(let i=0;i<2600;i++){g.fillStyle=`rgba(203,213,225,${Q()*.4})`;g.fillRect(210+Q()*660,800+Q()*420,7,4)}for(let k=0;k<3;k++){g.beginPath();g.arc(540,560,300+k*46,Math.PI*.25,Math.PI*.75);g.strokeStyle=`rgba(226,232,240,${.75-k*.2})`;g.lineWidth=11;g.stroke()}});g.restore();lab('Not really there',540,1080,RED,d+.4)}},
harm(){tag3();const tw=cue('and listens'),mt=cue('Those echoes'),so=cue('so much of'),c=cue('The cost');sq([['*Harmonics*\ncan help',0],['Send one,\nlisten for *double*',tw],['Clutter\n*drops out*',so],['The cost: a little\n*less reach*',c]]);full('O.harmonics','O.harmonics.r',on(so,1));const wv2=(x,n,c)=>{const q=[];for(let i=0;i<=330;i+=3)q.push([x+i,1190+44*Math.sin(i/330*n*2*Math.PI-T*6)]);path(q,c,9)};al(on(.4),()=>{wv2(90,3,'#38BDF8');txt('Send',255,1292,40,{w:900,a:'center',c:'#38BDF8'})});al(on(tw),()=>{wv2(660,6,'#4ADE80');txt('Listen: 2×',825,1292,40,{w:900,a:'center',c:'#4ADE80'})})},
comp(){tag3();const st=cue('This bright spot'),no=cue("but there's no"),c=cue('Compounding looks'),bt=cue('But those extra'),fi=cue('and fill'),of=cue('Turn it off');sq([['Stone or\n*polyp?*',0],['Compounding looks\nfrom *several angles*',c],['...so it *fills in*\nthe shadow',bt],['Turn it *off*,\nand look again',of]]);full('O.compound','O.compound.r',on(of+.2,.6));const [sx,sy]=P0(153,140);if(T<c)ring(sx,sy,44,'#FACC15',st);
  if(T>c&&T<of+.2){[-1,0,1].forEach((k,i)=>al(on(c+.2+i*.25)*.42*(1-on(of,.2)),()=>{const tx=sx+k*230,ty=IY+70,bx=sx-k*70,by=IY+650;g.beginPath();g.moveTo(tx-46,ty);g.lineTo(tx+46,ty);g.lineTo(bx+46,by);g.lineTo(bx-46,by);g.closePath();g.fillStyle=['#38BDF8','#A78BFA','#4ADE80'][i];g.fill()}))}
  if(T<c)lab('No shadow?',540,1210,'#475569',no);else if(T<of)lab('Compounding on',540,1210,'#475569',c);else lab('Off: there’s the shadow',540,1210,'#059669',of+.6)},
matters(){tag3();const a=cue('Haze can'),b=cue('And a missing');top('Both can\n*fool* you');two(372,Math.min(a,.6),'O.harmonics','Haze','Looks like\nsludge');two(850,b,'O.compound','Stone,\nno shadow','\nLooks like\na polyp')},
when(){tag3();const im=['O.harmonics.r','O.compound.r','O.dr.r','O.persist.r','O.zoom.r'];list('Problem?\n*Pick the control*',[['Haze in fluid: harmonics on','So, haze'],['Need a shadow: compounding off','Hunting for'],['Flat: lower dynamic range','Image flat'],['Smeared: lower persistence','Motion smeared'],['Zoom first, then freeze','And zoom']],(i,x,y,w)=>vim(i<0?'O.harmonics':im[i],x,y,w))}};

E.spectral={
question(){tag3();const a=cue('One sonographer'),b=cue('Another gets'),w=cue("Who's right");sq([['Same artery.\nSame *heartbeat.*',0],['*Two* different\nspeeds',b],['Who’s\n*right?*',w]]);const r=(y,at,k,n)=>rise(at,()=>{rr(40,y,1000,455,40,INK);vim(k,62,y+22,548);txt(n,825,y+240,150,{w:900,a:'center',c:'#fff',ls:-.05});if(n)txt('cm/s',825,y+310,48,{w:800,a:'center',c:'#94A3B8'})});r(372,.1,sp(10,1.5,.2,90),T>=a?'90':'');r(850,Math.min(b,1.2),sp(0,1.5,.2,90),T>=b?'~130':'')},
why(){tag3();const o=cue('It only measures'),u=cue('Then it uses'),i=cue('So if your angle'),h=cue('Here the true'),c=cue('but the cursor'),s=cue('That small slip');sq([['The machine can’t see\nthe *full speed*',0],['Only the part\n*along the beam*',o],['Your *angle*\nfills in the rest',u],['Wrong angle,\n*wrong math*',i],['10 degrees off =\n*about 40 cm/s* more',s]]);cardBg();
  const cx=470,cy=790,rad=Math.PI/180,A0=60*rad;const dir=a=>[Math.sin(a),-Math.cos(a)];const V=dir(A0); // flow direction, 60° from the beam
  g.save();g.beginPath();g.roundRect(66,398,948,640,20);g.clip();g.fillStyle='#1E1B2E';g.fillRect(66,398,948,640);path([[cx-V[0]*800,cy-V[1]*800],[cx+V[0]*800,cy+V[1]*800]],'#F8D7B5',216);path([[cx-V[0]*800,cy-V[1]*800],[cx+V[0]*800,cy+V[1]*800]],'#7F1D1D',184);const Q=rnd(3);for(let k=0;k<26;k++){const t=((Q()+T*.13)%1)*1500-750,z=(Q()-.5)*150;circ(cx+V[0]*t-V[1]*z,cy+V[1]*t+V[0]*z,11,'#FECACA')}g.restore();
  prb(cx,450+62);al(.55,()=>path([[cx,500],[cx,1036]],'#38BDF8',12));const L=330;arrow([cx,cy],[cx+V[0]*L,cy+V[1]*L],'#fff',14);txt('White: real flow',985,980,42,{w:900,a:'right',c:'#fff'});
  al(on(o),()=>{const py=cy+V[1]*L;arrow([cx,cy],[cx,py],'#4ADE80',20);g.setLineDash([12,14]);path([[cx,py],[cx+V[0]*L,py]],'#4ADE80',5);g.setLineDash([]);txt('Green: what\nit measures',92,500,42,{w:900,c:'#4ADE80'})});
  const th=lerp(60,70,io((T-c)/1.1)),W=dir(th*rad);al(on(u),()=>{path([[cx-W[0]*250,cy-W[1]*250],[cx+W[0]*430,cy+W[1]*430]],'#FACC15',10)});
  if(T>u)rise(u,()=>{txt('Angle set',300,1120,40,{w:800,a:'center',c:'#94A3B8'});txt(Math.round(th)+'°',300,1230,104,{w:900,a:'center',c:'#FACC15'});txt('Speed shown',760,1120,40,{w:800,a:'center',c:'#94A3B8'});txt(Math.round(45/Math.cos(th*rad))+' cm/s',760,1230,96,{w:900,a:'center',c:th>62?'#F87171':'#4ADE80',ls:-.04});if(T>h)txt('True angle: 60°',300,1288,36,{w:800,a:'center',c:'#CBD5E1'})})},
how(){tag3();const st=cue('and stay at'),ab=cue('Above that'),ga=cue('Then put a small');sq([['Cursor *parallel*\nto the walls',0],['Stay at *60°*\nor less',st],['Past 60°, errors\n*grow fast*',ab],['Small gate,\n*center* of the vessel',ga]]);
  if(T>=ab&&T<ga){cardBg();txt('Error from a 5° slip',100,470,46,{w:900,c:'#fff'});const X=d=>150+d/80*830,Y=e=>1190-e*640;path([[150,530],[150,1190],[1000,1190]],'#64748B',7);[0,20,40,60,80].forEach(d=>txt(d+'°',X(d),1250,38,{w:800,a:'center',c:'#94A3B8'}));[.25,.5,.75,1].forEach(e=>{al(.3,()=>path([[150,Y(e)],[1000,Y(e)]],'#64748B',3));txt(e*100+'%',140,Y(e)+12,30,{w:700,a:'right',c:'#94A3B8'})});const p=io((T-ab)/1.6),q=[];for(let d=0;d<=80*p;d++)q.push([X(d),Y(Math.cos(d*Math.PI/180)/Math.cos((d+5)*Math.PI/180)-1)]);al(.14,()=>{g.fillStyle='#F87171';g.fillRect(X(60),530,X(80)-X(60),660)});if(q.length>1)path(q,'#FACC15',13);g.setLineDash([14,14]);path([[X(60),530],[X(60),1190]],'#F87171',6);g.setLineDash([]);return}
  const c=lerp(0,10,io((T-.3)/1.8)),z=T>ga?lerp(4,1.5,io((T-ga-.5)/1.2)):1.5;full(sp(T>ab?10:c,z,.2,90));const cc=T>ab?10:c;if(T<ga)slid('ANGLE CURSOR',cc>9.5?'Parallel · 60°':'Not lined up · '+Math.round(70-cc)+'°',.15+cc/14,'','');else slid('GATE SIZE',(Math.round(z*2)/2).toFixed(1)+' mm',z/5,'Small','Wide')},
base(){tag3();const b=cue('If flow goes'),s=cue('Then set the scale'),lo=cue('Too low'),hi=cue('Too high');sq([['Make room for\nthe *waveform*',0],['One-way flow?\n*Drop the baseline*',b],['Fill about\n*two-thirds*',s],['Too low:\npeaks *wrap*',lo],['Too high:\n*tiny*',hi]]);const B=lerp(.5,.2,io((T-b-.4)/1.2));let S0=110;if(T>s)S0=lerp(110,80,io((T-s-.2)/1));if(T>lo)S0=lerp(80,44,io((T-lo)/.7));if(T>hi)S0=lerp(44,150,io((T-hi)/.8));full(sp(10,1.5,B,S0));if(T<s)slid('BASELINE',B>.3?'Wasted space below':'Room for the peak',B*1.3,'Low','High');else slid('SCALE',S0<60?'Too low':S0>120?'Too high':'About two-thirds',(S0-30)/130,'Low','High')},
matters(){tag3();const w=cue('A wrong angle');top('Stenosis is\n*graded by speed*');cardBg();const X=v=>110+v/160*860;txt('ICA peak speed, cm/s',100,470,44,{w:900,c:'#94A3B8'});g.setLineDash([18,14]);path([[X(125),520],[X(125),1110]],'#FACC15',8);g.setLineDash([]);txt('125: next category',X(125)+30,1170,44,{w:900,a:'right',c:'#FACC15'});txt('SRU criteria for the internal carotid',540,1262,36,{w:700,a:'center',c:'#94A3B8'});
  [['Correct angle',90,600,'#22C55E',.2],['Wrong angle',130,850,'#EF4444',w]].forEach(([t,v,y,c,at])=>rise(at,()=>{const p=io((T-at)/1.1);txt(t,110,y,50,{w:900,c:'#fff'});rr(110,y+26,860,110,20,'#1E293B');rr(110,y+26,Math.max(24,(X(v)-110)*p),110,20,c);txt(String(Math.round(v*p)),140,y+104,66,{w:900,c:'#fff'})}))},
when(){tag3();list('Before *every*\nvelocity',[['Gate in the center','Gate in the'],['Cursor parallel to the walls','Cursor parallel'],['60 degrees or less','Sixty or less'],['Then measure','Then measure']],(i,x,y,w)=>vim(sp(i<1?0:10,1.5,.2,90),x,y,w))}};

const dY=(k,y,x=0,X=IX,Y=IY,w=IW)=>pt(k,[x,y],X,Y,w);
E.calipers={
question(){tag3();const a=cue('One says'),b=cue('The other says'),n=cue("Nobody's");sq([['One duct.\nTwo *sonographers.*',0],['*5* or *7*\nmillimeters?',b],['So what\n*happened?*',n]]);full('duct');if(T>a){cal(dY('duct',1.15,-.7),dY('duct',1.65,-.7),on(a,.4));lab('5 mm',300,1210,'#059669',a)}if(T>b){cal(dY('duct',1.05,.7),dY('duct',1.75,.7),on(b,.4),'#FB923C');lab('7 mm',780,1210,'#C2410C',b)}},
why(){tag3();const a=cue('One went'),b=cue('The other included'),c=cue('On a small duct'),d=cue('And normal values'),e=cue('For the bile duct');sq([['They measured\n*different things*',0],['Inner wall to\n*inner wall*',a],['This one *included*\nthe walls',b],['Normal values need\nthe *same method*',d],['Bile duct:\n*inner to inner*',e]]);full('duct');const x=T<b?-.4:T<e?.4:0;
  const wl=T>b&&T<e?on(b):0;al(wl*.75,()=>{for(const y of[1.05,1.65]){const [x0,y0]=dY('duct',y,-1.98),[x1,y1]=dY('duct',y+.1,1.98);g.fillStyle='#FB923C';g.fillRect(x0,y0,x1-x0,y1-y0)}});
  if(T>a&&T<b||T>=e)cal(dY('duct',1.15,x),dY('duct',1.65,x));else if(T>=b)cal(dY('duct',1.05,x),dY('duct',1.75,x),1,'#FACC15');
  if(T>a){const o=T>=b&&T<e,mm=o?lerp(5,7,on(b,.5)):5;rr(66,1160,948,60,14,'#1E293B');rr(66,1160,948*mm/8,60,14,o?'#FB923C':'#4ADE80');if(o)rr(66,1160,948*5/8,60,14,'#4ADE80');txt(mm.toFixed(0)+' mm'+(o?': duct plus walls':': just the duct'),540,1280,46,{w:900,a:'center',c:'#fff'})}},
others(){tag3();const o=cue('Many labs'),c=cue('and include any clot'),l=cue('Labs differ');sq([['The aorta\nis *different*',0],['*Outer* wall to\n*outer* wall',o],['*Include* any\nclot',c],['Follow *your lab’s*\nprotocol',l]]);full('M.aaa');const s=MS('aaa');if(T>o)cal(pt('M.aaa',s.a,IX,IY,IW),pt('M.aaa',s.b,IX,IY,IW),on(o+.3,.6));if(T>c&&T<l){const [ax,ay]=P0(171,146),[bx,by]=P0(166,139);al(.45+.25*Math.sin(T*5),()=>{g.beginPath();g.arc(ax,ay,35/320*IW,0,7);g.arc(bx,by,26/320*IW,0,7);g.fillStyle='#FB923C';g.fill('evenodd')});cal(pt('M.aaa',s.a,IX,IY,IW),pt('M.aaa',s.b,IX,IY,IW));lab('Clot counts too',540,1210,'#C2410C',c)}if(T>l)lab('Same way, every time',540,1210,'#059669',l+.3)},
plane(){tag3();const c=cue('Cut a round'),n=cue("The long side"),t=cue('Turn ninety'),k=cue('For a kidney'),r=cue('so rock');sq([['Your *slice*\nmatters too',0],['Tilted cut:\n*fake oval*',c],['Turn *90 degrees*\nto the vessel',t],['Kidney: tilted\nlooks *too short*',k],['Rock to the\n*full length*',r]]);cardBg();
  if(T<k){const a=(T<t?50*io((T-c)/1):50*(1-io((T-t-.2)/1.1)))*Math.PI/180,R=95,cy=570;rr(90,cy-R,900,2*R,R,'#B91C1C');g.beginPath();g.ellipse(990-R*.35,cy,R*.4,R,0,0,7);g.fillStyle='#7F1D1D';g.fill();const L=170;path([[540-Math.sin(a)*L,cy-Math.cos(a)*L],[540+Math.sin(a)*L,cy+Math.cos(a)*L]],'#FACC15',14);txt('Your slice',560+Math.sin(a)*0,cy-R-52,42,{w:900,a:'left',c:'#FACC15'});
    txt('ON SCREEN',540,830,38,{w:900,a:'center',c:'#94A3B8'});rr(190,860,700,330,20,'#000');const rx=118/Math.cos(a);g.beginPath();g.ellipse(540,1025,rx,118,0,0,7);g.fillStyle='#7F1D1D';g.fill();g.strokeStyle='#E2E8F0';g.lineWidth=14;g.stroke();cal([540-rx,1025],[540+rx,1025]);const bad=a>.3;txt(bad?'Too wide':'True width',540,1270,54,{w:900,a:'center',c:bad?'#F87171':'#4ADE80'})}
  else{const a=lerp(62,0,io((T-r-.1)/1.4))*Math.PI/180,A1=390,B=185,cx=540,cy=700;g.beginPath();g.ellipse(cx,cy,A1,B,0,0,7);g.fillStyle='#9A4B3C';g.fill();g.beginPath();g.ellipse(cx,cy,A1*.6,B*.38,0,0,7);g.fillStyle='#F3D9B1';g.fill();const q=1/Math.sqrt((Math.cos(a)/A1)**2+(Math.sin(a)/B)**2);path([[cx-Math.cos(a)*(q+70),cy-Math.sin(a)*(q+70)],[cx+Math.cos(a)*(q+70),cy+Math.sin(a)*(q+70)]],'#FACC15',9);plus(cx-Math.cos(a)*q,cy-Math.sin(a)*q);plus(cx+Math.cos(a)*q,cy+Math.sin(a)*q);txt('Length you’d measure',140,1010,44,{w:900,c:'#94A3B8'});rr(140,1040,800,90,18,'#1E293B');rr(140,1040,800*q/A1,90,18,q<A1*.95?'#F87171':'#4ADE80');txt(q<A1*.95?'Too short':'Full length',540,1240,54,{w:900,a:'center',c:q<A1*.95?'#F87171':'#4ADE80'})}},
matters(){tag3();const f=cue('If the method');top('Did the patient\nchange, or the *method?*');const s=MS('aaa');const mk=(o)=>(x,y,w)=>{const a=s.a,b=s.b,m=[(a[0]+b[0])/2,(a[1]+b[1])/2],k=o?1:4/4.28;cal(...[a,b].map(p=>pt('M.aaa',[m[0]+(p[0]-m[0])*k,m[1]+(p[1]-m[1])*k],x,y,w)))};two(372,.1,'M.aaa','Last year:\ninner to inner','\n4.0 cm','#4ADE80',mk(0));two(850,Math.min(f,1.6),'M.aaa','This year:\nouter to outer','\n4.3 cm','#FB923C',mk(1));if(T>f)lab('Looks like growth. It isn’t.',540,838,RED,f+.8)},
when(){tag3();const s=MS('aaa');list('*Every* time',[['Zoom in','zoom in'],['Freeze','freeze'],['Find the true plane','find the true'],['Measure the way your lab does','then measure'],['Wrong? Measure again. Don’t guess.','If the calipers']],(i,x,y,w)=>{vim('M.aaa',x,y,w);if(i>=3)cal(pt('M.aaa',s.a,x,y,w),pt('M.aaa',s.b,x,y,w),on(cue('then measure')))})}};

E.artifacts={
question(){tag3();const n=cue("It isn't really"),w=cue('So why did');sq([['What’s this doing\nin the *lung?*',0],['It *isn’t*\nreally there',n],['So why did the\nmachine *draw it?*',w]]);full('A.mirror');const [x,y]=P0(179,217);ring(x,y,46,'#FACC15',.6);if(T>n)lab('Not real',540,1210,RED,n)},
why(){tag3();const b=cue('When the body');sq([['The machine follows\n*three rules*',0],['*Break one*, and you\nget an artifact',b]]);[['It assumes sound','Sound travels\nin a straight line'],['It assumes each','Each echo\nbounced once'],['And it assumes','Sound weakens\nevenly']].forEach(([q,t],i)=>{const at=cue(q),y=372+i*318;rise(at-.15,()=>{const br=on(b+.2+i*.25);rr(40,y,1000,300,40,INK);rr(66,y+24,300,252,22,'#1E293B');const u=(T*.6)%1;
    if(i===0){path([[110,y+150],[110+210*Math.min(1,u*1.4),y+150]],'#38BDF8',14);circ(110+210*Math.min(1,u*1.4),y+150,18,'#fff')}if(i===1){rr(300,y+60,18,180,8,'#F8D7B5');const x=u<.5?lerp(110,290,u*2):lerp(290,110,u*2-1);circ(x,y+150,20,'#38BDF8')}if(i===2)for(let k=0;k<5;k++)rr(100+k*48,y+150-(5-k)*17,32,(5-k)*34,8,'#38BDF8');
    txt(t,400,y+136,58,{w:900,c:'#fff',ls:-.04});al(br,()=>path([[96,y+246],[96+240*br,y+246-190*br]],'#F87171',18))})})},
rule1(){tag3();const s=cue('Sound takes'),d=cue('and the machine draws'),r=cue('Reverberation'),e=cue('And at the edge');sq([['Diaphragm =\na *mirror*',0],['A *detour*, so it’s\ndrawn deeper',s],['Reverberation:\na *ladder*',r],['Edge shadow:\na *bend*',e]]);
  if(T<r){full('A.mirror');const R=[[160,18],[150,186],[179,172]].map(q=>P0(...q));if(T>s){const p=clamp((T-s)/1.6)*2,sg=Math.min(1,Math.floor(p)),f=p-sg;const q=R.slice(0,sg+1);q.push([lerp(R[sg][0],R[sg+1][0],Math.min(1,f)),lerp(R[sg][1],R[sg+1][1],Math.min(1,f))]);path(q,'#38BDF8',11);circ(...q.at(-1),16,'#fff')}if(T>d){const c=P0(179,217);g.setLineDash([14,14]);path([P0(160,18),c],'#FACC15',7);g.setLineDash([]);ring(...c,44,'#FACC15',d)}lab(T>d?'Yellow: where it’s drawn':'Mirror',540,1210,T>d?'#A16207':'#475569',T>d?d:.4)}
  else if(T<e){full('A.reverb');[70,79,89].forEach((y,i)=>{const [a,b]=P0(218,y);al(on(r+1+i*.5),()=>{path([[a+90,b],[a+20,b]],'#FACC15',7)})});lab('Evenly spaced',540,1210,'#475569',cue('and each late'))}
  else{full('A.edge');const l=P0(70,105),q=P0(156,105);[[-1,l],[1,P0(151,105)]].forEach(([k])=>{const X=IX+(160+k*41)/320*IW;al(on(e+.6),()=>path([[X,IY+60],[X,IY+290],[X+k*90,IY+560]],'#38BDF8',11))});lab('Sound bends away',540,1210,'#475569',cue('sound bends'))}},
rule2(){tag3();const d=cue('so everything'),f=cue('Fluid barely'),b=cue('so the tissue');sq([['A stone *stops*\nthe sound',0],['Dark behind it:\n*shadow*',d],['Fluid *lets it*\nthrough',f],['Bright behind it:\n*enhancement*',b]]);const F=T>=f;full(F?'A.enhance':'A.shadow');const [x,y]=F?P0(162,126):P0(144,140);const st=F?f:0;const p=((T-st)%1.5)/1.5,Y=lerp(IY+60,F?IY+680:y-20,p);al(.95*(1-p*.3),()=>{for(let k=0;k<3;k++)path([[x-46,Y-k*24],[x+46,Y-k*24]],'#38BDF8',12-k*3)});if(!F&&T>d)lab('Shadow',540,1210,'#475569',d);if(F&&T>b)lab('Enhancement',540,1210,'#475569',b)},
matters(){tag3();const m=cue('A mirror copy'),h=cue('But others'),s=cue('A shadow suggests'),e=cue('Enhancement supports');swap([['Some artifacts\n*fool* you',0],['Others\n*help* you',h]]);two(372,Math.min(m,1),'A.mirror','Mirror copy','Can look\nlike a mass');const E2=T>=e;two(850,h,E2?'A.enhance':'A.shadow',E2?'Enhancement':'Shadow',E2?'Supports\na cyst':'Suggests\na stone','#4ADE80')},
when(){tag3();const c=cue('change your angle'),m=cue('If it moves'),b=cue('And before'),a=cue('ask what');sq([['Looks odd?\n*Change your angle*',0],['It moves or vanishes?\nThink *artifact*',m],['Before you ignore it,\nask *what caused it*',b]]);if(T<b){full('A.reverb','bclean',on(m,.9));const t=io((T-c)/1)*.32;g.save();g.translate(540,1235);g.rotate(t*Math.sin(Math.min(1,(T-c)/1)*Math.PI/2));rr(-70,-62,140,80,20,'#CBD5E1');rr(-84,10,168,26,10,'#F8FAFC');g.restore();if(T>m+.6)lab('Gone: artifact',820,1210,'#059669',m+.6)}else{full('A.shadow');lab('A stone made this shadow',540,1210,'#059669',a)}}};
/*KNOB*/const f1=window.frame;window.frame=(i,t,fmt)=>{if(!['gain','why','color','tardus','probe','depth','polish','spectral','calipers','artifacts'].includes(K))return f1(i,t,fmt);sc=S[i];T=t;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=BG;g.fillRect(0,0,W,H);E[K][sc.id]();const c=sc.id!=='outro'&&sc.caps.find(q=>t>=q.from&&t<q.to);if(c){g.font='800 54px Inter';g.letterSpacing='-0.5px';c.lines.forEach((s,j)=>{const w=g.measureText(s).width;rr(540-w/2-22,1356+j*82,w+44,78,14,INK);txt(s,540,1413+j*82,54,{w:800,a:'center',c:'#fff',ls:-.0093})})}return fmt?cv.toDataURL('image/jpeg',.93):0};
})();
