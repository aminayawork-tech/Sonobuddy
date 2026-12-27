# Video scripts: draft for your review

The seven Knobology scripts are now videos in the course. The making tools are in `scripts/video-lessons`. **Bold** labels are for planning only; the voice reads just the text beneath. *On screen* is what I'd draw.

Each script follows the same path: the question, why it happens, how to use it, why it matters, when to use it.

Lesson 3, Gain vs TGC, is already finished.

# Knobology course

## 1. Pick the right probe

**Why can’t one probe do everything?** About 75 seconds.

**The question**

Here’s a kidney with a linear probe. You can barely see it. Switch to the curvilinear, and there it is. Same patient, same kidney. So why did the first probe fail?

*On screen: Kidney almost black on linear, then clear on curvilinear.*

**Why it happens**

Because every probe is a trade. High frequency makes short pulses, and short pulses can separate two tiny things sitting close together. That’s detail. But tissue weakens high frequency faster, so it runs out before it gets deep. Low frequency keeps going, but you give up some of that detail.

*On screen: Short and long pulses racing down through tissue.*

**How to use it**

So ask one question first: how deep is it? A few centimeters, like a thyroid or a carotid? Use the linear. Deeper, like a liver or a kidney? Use the curvilinear. Between the ribs? The phased array has a small face that fits the gap, and its view fans out below. And an endocavitary probe gets right up close, so it can use high frequency again.

*On screen: A depth ruler; each probe lights up at its depth.*

**Why it matters**

Why does this matter? Because gain can’t rescue the wrong probe. If the sound never got there, there’s no echo to brighten.

*On screen: Gain knob turned up: only noise appears.*

**When to use it**

So before every exam, think depth first, then probe, then the preset that matches. If you can’t reach it, go to a lower frequency.

*On screen: Three-step card: depth, probe, preset.*

## 2. Depth and focus

**Why does deeper make the image slower?** About 75 seconds.

**The question**

This gallbladder looks tiny, and the image is jerky. It feels like two problems. It’s really one. Why?

*On screen: Small gallbladder at 20 cm, stuttering.*

**Why it happens**

Because the machine has to wait. It sends a pulse, then listens for echoes from all the way down before it sends the next one. That’s about thirteen microseconds for every centimeter. And it does that for every line in the image. So the deeper you set it, the longer each line takes, and the fewer frames you get.

*On screen: One pulse going down and back with a timer, then line by line.*

**How to use it**

Now bring the depth up. The gallbladder fills the screen, and the frame rate climbs. But don’t go too far. Leave a little room below, because that’s where a stone’s shadow would show up.

*On screen: Depth moves from 20 to 11 cm; then too shallow, shadow cut off.*

**Then the focus**

Next, set the focus. The beam is shaped like an hourglass, and it’s narrowest at the focus. Away from it, the beam is wide, so two small things side by side can blur into one.

*On screen: Hourglass beam over two dots that merge, then separate.*

**Why it matters**

Why does this matter? A tiny target is hard to judge and hard to measure. And a slow frame rate can miss something quick, like a moving valve.

*On screen: Caliper slip on a small and a large target.*

**When to use it**

So do it in this order. Find your target. Set the depth. Then put the focus at the target, or just below it. And check the focus again each time you move.

*On screen: Checklist.*

## 4. Clean up the image

**Why is there gray inside something that should be black?** About 75 seconds.

**The question**

This bladder is full of fluid. Fluid should be black. So what’s all this gray?

*On screen: Hazy bladder.*

**Why it happens**

A lot of it is clutter. Sound bounces around in the layers near the skin, and those echoes come back late. The machine thinks late means deep, so it draws them inside the bladder.

*On screen: Echo bouncing near the skin, then drawn in the wrong place.*

**Harmonics**

Harmonics can help. The machine sends one frequency, and listens for twice that frequency. Those echoes are made inside the tissue as the sound travels, so much of the clutter near the skin drops out. The cost is a little less reach.

*On screen: Harmonics on: haze clears.*

**Compounding**

Now a different problem. This bright spot might be a stone, but there’s no shadow. Compounding looks from several angles, which smooths the image. But those extra angles can also see behind the stone, and fill the shadow in. Turn it off, and look again.

*On screen: Angled beams filling a shadow; compounding off, shadow returns.*

**Why it matters**

Why does this matter? Haze can look like sludge or debris. And a missing shadow can make a stone look like a polyp.

*On screen: The two look-alikes side by side.*

**When to use it**

So, haze in fluid? Try harmonics. Hunting for a shadow? Compounding off. Image flat? Lower the dynamic range. Motion smeared? Lower the persistence. And zoom before you freeze, not after.

*On screen: Problem-to-control table, one line at a time.*

## 5. Color Doppler

**Why is there no color in an open vein?** About 75 seconds.

**The question**

This vein is open. Color is on, and the box is right over it. But there’s no color. Is it blocked?

*On screen: Dark vein inside a color box.*

**Why it happens**

Not necessarily. Color doesn’t show blood. It shows motion toward or away from the probe. And you tell the machine how fast to look, using the scale. Set it for a fast artery, and slow vein flow gets filtered out with the noise. The blood is moving. The machine is ignoring it.

*On screen: Slow blood cells falling below a cutoff line.*

**How to use it: scale**

So lower the scale, and the vein fills in. But go too low for the speed, and the color wraps around to the other end of the bar. That’s called aliasing. Raise the scale until it clears.

*On screen: Scale down: vein fills. Too low: aliasing. Raised: clean.*

**How to use it: angle**

Still nothing? Check your angle. If blood runs straight across the beam, it isn’t moving toward you or away from you, so there’s almost nothing to measure. Steer the box, or tilt the probe.

*On screen: 90 degree beam, then steered.*

**Why it matters**

Why does this matter? The wrong setting can make an open vein look blocked. Or it can make normal flow look like a narrowing.

*On screen: Two mistakes side by side.*

**When to use it**

So before you call flow absent: lower the scale, keep the wall filter low, check your angle, and turn color gain up until it speckles, then back off. In a leg vein, try a calf squeeze.

*On screen: Checklist.*

## 6. Spectral Doppler

**Why did the same artery give two different speeds?** About 80 seconds.

**The question**

Same patient. Same artery. Same heartbeat. One sonographer gets ninety centimeters per second. Another gets a hundred and thirty. Who’s right?

*On screen: Two screens: 90 and 130 cm/s.*

**Why it happens**

The machine can’t measure the full speed directly. It only measures the part of the flow moving along its beam. Then it uses the angle you set to work out the rest. So if your angle is wrong, its math is wrong. Here the true angle is sixty degrees, but the cursor says seventy. That small slip adds about forty centimeters per second.

*On screen: Flow arrow split into the part along the beam; cursor tilts, number climbs.*

**How to use it**

So turn the cursor until it’s parallel to the vessel walls, and stay at sixty degrees or less. Above that, small mistakes grow fast. Then put a small gate in the center of the vessel, where flow is fastest.

*On screen: Cursor lines up; error curve rising past 60 degrees.*

**Baseline and scale**

Next, make room for the waveform. If flow goes one way, drop the baseline. Then set the scale so the waveform fills about two-thirds of the display. Too low, and the peaks wrap around. Too high, and it’s tiny and hard to measure.

*On screen: Baseline drops, scale adjusts.*

**Why it matters**

Why does this matter? Stenosis is graded by speed. A wrong angle can put a patient in the wrong category.

*On screen: Grade line crossed by the wrong number.*

**When to use it**

So check it before every velocity. Gate in the center. Cursor parallel. Sixty or less. Then measure.

*On screen: Checklist.*

## 7. Calipers

**Why can one duct have two sizes?** About 85 seconds.

**The question**

One bile duct. Two sonographers. One says five millimeters. The other says seven. Nobody’s machine is broken. So what happened?

*On screen: Same duct, two caliper placements.*

**Why it happens**

They measured different things. One went from inner wall to inner wall. The other included the walls. On a small duct, that alone can add a millimeter or more. And normal values only work if you measure the same way they were measured. For the bile duct, that’s inner to inner.

*On screen: Walls highlighted, then left out.*

**Other structures**

The aorta is different. Many labs measure outer wall to outer wall, and include any clot along the wall, because you want the size of the whole vessel. Labs differ, so follow your protocol.

*On screen: Aorta with clot, outer to outer.*

**The plane**

Your slice matters too. Cut a round vessel at a tilt, and it looks like an oval. The long side of that oval isn’t the real width. Turn ninety degrees to the vessel, and measure again. For a kidney, it’s the reverse: a tilted cut makes it look too short, so rock the probe until you find the full length.

*On screen: Tilted slice through a tube; kidney cut short, then full.*

**Why it matters**

Why does this matter? Follow-up depends on size and growth. If the method changes, it can look like the patient changed.

*On screen: Two exams, same vessel, false growth.*

**When to use it**

So, every time: zoom in, freeze, find the true plane, then measure the way your lab does. If the calipers are wrong, measure again. Never adjust the number by guessing.

*On screen: Checklist.*

## 8. Artifacts

**Why does the machine draw things that aren’t there?** About 80 seconds.

**The question**

There’s a piece of liver here, on the far side of the diaphragm, where the lung should be. It isn’t really there. So why did the machine draw it?

*On screen: Mirror image across the diaphragm.*

**Why it happens**

Because the machine makes assumptions. It assumes sound travels in a straight line. It assumes each echo bounced once. And it assumes sound weakens evenly. When the body breaks one of those rules, you get an artifact.

*On screen: Three rules appear as cards.*

**Rule one: straight lines, one bounce**

The diaphragm acts like a mirror. Sound takes a detour, comes back late, and the machine draws a copy deeper. Reverberation is similar: sound bounces back and forth, and each late echo becomes another evenly spaced line. And at the edge of something round, sound bends away, leaving a thin dark line.

*On screen: Detour path; ladder of lines; bent beam.*

**Rule two: even weakening**

A stone stops nearly all the sound, so everything behind it goes dark. That’s a shadow. Fluid barely weakens it, so the tissue behind looks brighter. That’s enhancement.

*On screen: Stone with shadow; cyst with bright tissue behind.*

**Why it matters**

Why does this matter? Some artifacts fool you. A mirror copy can look like a mass. But others help you. A shadow suggests a stone. Enhancement supports a cyst.

*On screen: Fools you / helps you columns.*

**When to use it**

So when something looks odd, change your angle. If it moves or disappears, think artifact. And before you dismiss a shadow or a bright area, ask what caused it.

*On screen: Probe tilts: ladder vanishes, shadow stays.*

# Registry Prep

## RVT sample: Tardus parvus

**Why does the waveform look slow and small?** About 130 seconds.

**The question**

This femoral waveform should shoot up. Instead, it climbs slowly and barely gets anywhere. But this part of the artery looks clean. So where’s the problem?

*On screen: Normal and tardus parvus waveforms side by side.*

**Why it happens**

It’s upstream. Two things happen. First, a tight narrowing only lets so much blood through with each heartbeat, so the peak is small. That’s parvus. Second, healthy arteries stretch. As that weakened pulse arrives, the walls beyond the narrowing give a little and soak up the sharp rise, like a soft spring. So instead of shooting up, the waveform climbs. That’s tardus.

*On screen: A pulse hits a narrowing and comes out low and wide; the wall beyond it stretches.*

**Why diastole stays**

But look at the bottom of the waveform. Diastolic flow is relatively preserved. Why? Because the tissue downstream isn’t getting enough blood, so its small vessels open up. That lowers the resistance, and blood keeps moving forward between beats.

*On screen: Small vessels open; diastolic flow highlighted.*

**How to use it**

Now you can find disease you can’t see. If the common femoral is dampened, look above it, at the aorta and iliacs. If the femoral is normal but the popliteal is dampened, the problem is between them. In the kidney, a slow upstroke in the segmental arteries suggests a narrowing in the main renal artery. The time cutoff is about seventy to a hundred milliseconds, and labs vary.

*On screen: Leg map: normal and dampened sites light up; then the kidney.*

**Why it matters**

Why does this matter? Bowel gas can hide an iliac or renal artery completely. The waveform downstream can still give it away.

*On screen: Gas covers the iliac; femoral waveform still abnormal.*

**Exam traps**

Now the traps. One: the bad waveform is downstream of the lesion, not at it. Two: if both carotids look like this, think of something they share, like aortic valve stenosis or low cardiac output. Three: just before an occlusion, you see the opposite, a high-resistance thump with little or no diastolic flow. Four: a high angle or a heavy wall filter can blunt a waveform too, so check your settings.

*On screen: Four trap cards.*

**Remember**

Here’s the line to remember. The bad waveform is downstream. Look upstream for the lesion. Now try the quick check at the end of this lesson.

*On screen: Closing card.*

### New facts to approve in the RVT sample

These go beyond the current lesson text:

1. **The narrowing limits how much blood gets through, so the peak is small.** Standard teaching. The "soft spring" comparison is mine.
2. **The stretchy artery beyond the narrowing slows the upstroke.** Two lab studies by Bude and colleagues found this: [Radiology, 1994](https://pubmed.ncbi.nlm.nih.gov/8115627/) and [Angiology, 1994](https://pubmed.ncbi.nlm.nih.gov/8024159/). One later [lab study from 2017](https://pubmed.ncbi.nlm.nih.gov/27784154/) saw the pattern however stretchy the tubing was, but agreed stretch affects it.

Everything else in the sample comes from the lesson already in the app, including the reason diastolic flow is preserved.

### New explanations to check in the Knobology scripts

- **Clean up the image:** haze comes from sound bouncing in the layers near the skin.
- **Artifacts:** the machine assumes straight paths, one bounce and even weakening.
- **Spectral Doppler:** errors grow quickly above 60 degrees.
- **Calipers:** the 5 mm and 7 mm duct readings are a made-up example.
