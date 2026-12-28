const fs=require('fs');const S={
prma:[['hook',"Reading the same page three times? And it's still not sticking?"],['new',"Registry Prep just got a big update."],['vid',"Every lesson in R V T, S P I, and Abdomen now has its own video."],['taste',"Here's a taste."]],
prmb:[['plain',"Short videos. Plain English. Things you'll actually remember."],['path',"Follow your study path, one lesson at a time."],['check',"Every lesson ends with a quick check, so you know you've got it."],['mock',"Then take a full mock exam, with the clock running."],['ready',"And watch your readiness climb."],['cta',"The first video is free. SonoBuddy Registry Prep. Start tonight."]]};
for(const k in S)fs.writeFileSync(k+'-script.js','module.exports='+JSON.stringify(S[k].map(([id,text])=>({id,text})),null,1));
