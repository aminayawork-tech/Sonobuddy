// "<Body part> ultrasound basics": normal, how to scan, when to call. Same recipe as the scrotal video.
const fs=require('fs');const V={
basov:['Ovary','ultrasound','ovarian-ultrasound-normal-values-pcos',
 ['The normal <span class="blue">ovary</span>',['About 6 to 10 mL in adults','Smaller after menopause','Small follicles are normal'],"A normal adult ovary is about six to ten milliliters. After menopause, it gets smaller. Small follicles are normal."],
 ['How to <span class="blue">scan it</span>',['Measure in three directions','Color and spectral Doppler','Always compare both sides'],"Measure it in three directions. Use color and spectral Doppler. And always compare both sides."],
 ['Report <span class="blue">right away</span>',['Sudden pain, one big ovary','Follicles pushed to the edge',"Flow doesn't rule out torsion"],"Sudden pain with one big, swollen ovary is concerning for torsion. And be careful. Seeing flow does not rule it out."]],
basgb:['Gallbladder','ultrasound','gallbladder-ultrasound-normal-measurements',
 ['The normal <span class="blue">gallbladder</span>',['Patient fasting','Wall 3 mm or less','Duct 6 mm or less'],"When the patient is fasting, the wall is three millimeters or less. The common bile duct is usually six or less."],
 ['How to <span class="blue">scan it</span>',['Measure the front wall','Scan in two positions','Stones roll, polyps stay'],"Measure the front wall. Then roll the patient and look again. Stones usually move. Polyps stay put."],
 ['Report <span class="blue">right away</span>',['Stone plus a thick wall','Pain right under the probe','Fluid around it'],"Stones with a thick wall, fluid around it, and pain right under your probe are concerning for acute cholecystitis. Report it right away."]],
basdv:['Leg vein','ultrasound','dvt-protocol-lower-extremity',
 ['The normal <span class="blue">vein</span>',['Squeezes completely flat','No echoes inside','Flow changes with breathing'],"Press on a normal vein, and it squeezes completely flat. Inside, it looks black. And the flow changes as the patient breathes."],
 ['How to <span class="blue">scan it</span>',['Start at the groin','Press every 2 cm','Go all the way down'],"Start at the groin. Press, let go, and move down two centimeters. Then do it again, all the way down the leg."],
 ['Report <span class="blue">right away</span>',["The vein won't close",'Something inside it','Loose clot? Stop pressing'],"A vein that won't close is concerning for a clot. If part of it is floating loose, stop pressing there. Report it right away."]],
baskd:['Kidney','ultrasound','renal-ultrasound-normal-values',
 ['The normal <span class="blue">kidney</span>',['9 to 12 cm long','Both sides close in size','Over 2 cm difference? Note it'],"A normal adult kidney is nine to twelve centimeters long. If one is more than two centimeters longer than the other, make a note of it."],
 ['How to <span class="blue">scan it</span>',['Get the longest length','Sweep all the way through','Always check the bladder'],"Find the longest length. Sweep all the way through, both ways. And always check the bladder too."],
 ['Report <span class="blue">right away</span>',['Swollen kidney plus fever','Swelling in an only kidney','No flow in a transplant'],"A blocked, swollen kidney with a fever is urgent. So is swelling in someone's only kidney, or no flow in a transplant."]],
basth:['Thyroid','ultrasound','normal-thyroid-ultrasound-measurements',
 ['The normal <span class="blue">thyroid</span>',['Middle bridge under 5 mm','Smooth and even gray','Brighter than the neck muscles'],"The bridge in the middle is thin, usually under five millimeters. The thyroid looks smooth and even, and brighter than the muscles around it."],
 ['How to <span class="blue">scan it</span>',['Measure each side 3 ways','Measure every nodule 3 ways','Check the neck nodes'],"Measure each side in three directions. Do the same for any nodule. Then check the lymph nodes in the neck."],
 ['Point these <span class="blue">out</span>',['Taller than wide','Tiny bright dots','Jagged edges'],"Point out any nodule that's taller than it is wide, has tiny bright dots, or has jagged edges. Those features raise concern."]],
basao:['Aorta','ultrasound','abdominal-aorta-ultrasound-normal-values',
 ['The normal <span class="blue">aorta</span>',['Less than 3 cm','3 cm or more: aneurysm','5.5 cm: surgical range'],"A normal aorta is less than three centimeters across. Three or more is an aneurysm. At five and a half, surgeons start planning."],
 ['How to <span class="blue">scan it</span>',['Outer wall to outer wall','Front to back','Top to bottom, every time'],"Measure from outer wall to outer wall, front to back. Keep it straight, not tilted. And follow it from top to bottom."],
 ['Report <span class="blue">right away</span>',['Aneurysm plus sudden pain','Fluid around the aorta','A moving flap inside'],"An aneurysm with sudden belly or back pain is an emergency. So is fluid around it, or a flap moving inside. Get help right away."]]};
const ic=[undefined,undefined,'!'];for(const[k,[a,b,slug,...S]]of Object.entries(V)){const end=k==='basth'?'what to point out':'when to call right away';
const s=[{id:'hook',type:'hook',big:`${a} ${b}`,vbig:`${a}<br>${b}`,sub:k==='basth'?'Normal size, scanning and warning signs':'Normal size, scanning and red flags',text:`${a} ${b}: what's normal, how to scan it, and ${end}.`},
...S.map(([title,items,text],i)=>({id:['normal','scan','urgent'][i],type:'list',...(ic[i]?{icon:ic[i]}:{}),title,items,text})),
{id:'guide',type:'feature',chip:'Full guide',title:'Read the <span class="blue">full guide</span>',slug,text:'The full guide is on the SonoBuddy blog.'},
{id:'outro',type:'outro',line:'Every normal value, in your pocket',text:'SonoBuddy. Free on iPhone and Android.'}];
fs.writeFileSync(`${k}-script.js`,'module.exports = '+JSON.stringify(s,null,2)+';\n')}
console.log(Object.keys(V).join(' '));
