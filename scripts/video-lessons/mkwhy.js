// "Why is it so hard" marketing videos (style of the best performing post)
const fs=require('fs');const S={
whqui:[['hook',"Your sonographer just went quiet. Did they find something bad?"],
['intro',"Most of the time, quiet just means busy. Here are three reasons we stop talking."],
['one',"One. We're keeping track. One exam can be dozens of pictures. Miss one, and you might have to come back."],
['two',"Two. We're hunting. Your body doesn't look like the textbook. There's gas in the way. There's a rib in the way. So we tilt, and we press, and we wait for you to breathe."],
['three',"Three. We're not allowed to say. A doctor reads the pictures, and gives you the answer. So when you ask, is it bad, we say, your doctor will go over it with you. We say that to everybody."],
['pay',"So quiet isn't an answer. It's somebody giving you their full attention."],
['app',"And if you're the quiet one, holding the probe? SonoBuddy keeps the steps, and the normal values, right in your pocket."],
['outro',"SonoBuddy. Free to download on iPhone and Android."]],
whphy:[['hook',"You can find a gallbladder in ten seconds. So why does the physics exam make you want to cry?"],
['intro',"It's not because you're bad at math. There are three real reasons."],
['one',"One. You can't see it. A liver has a picture. A kidney has a picture. But nobody has ever pointed at a wavelength."],
['two',"Two. Everything is connected. Raise the frequency, and the picture gets sharper. But now you can't see as deep. Change one thing, and something else moves."],
['three',"Three. You memorized it. And a formula you don't understand is gone the second you see the clock."],
['pay',"So stop memorizing. Start picturing. Sound fading as it goes deeper? That's a flashlight in the fog. Now try to forget that."],
['app',"That's how SonoBuddy Registry Prep teaches it. Short videos, plain English, and pictures that stick."],
['outro',"SonoBuddy Registry Prep. Start free on iPhone and Android."]]};
for(const k in S){fs.writeFileSync(k+'-script.js','module.exports='+JSON.stringify(S[k].map(([id,text])=>({id,text})),null,1));console.log(k,S[k].map(x=>x[1]).join(' ').split(/\s+/).length)}
