import type { SceneSpec } from '@/components/imageGuide/engine';
import { GB, PV, optimizedBMode, type BMode } from '../sim';
import { spectralScene } from '../SpectralLesson';
import type { QuizLessonData } from '../quiz';
import { ARTIFACTS_LESSON } from '../lessons/artifacts';
import { COLOR2_LESSON } from '../lessons/color2';
import { MEASURE2_LESSON } from '../lessons/measure2';
import { OPTIMIZE2_LESSON } from '../lessons/optimize2';
import type { CourseLesson, Visual } from './types';

/*
 * The images are the practice lessons' own, so what someone learns here looks
 * the same when they practice it.
 */

// ── Image helpers ───────────────────────────────────────────────────────────
function pick(data: QuizLessonData, id: string): { before: SceneSpec; after: SceneSpec } {
  const st = data.steps.find((s) => s.id === id);
  if (!st?.scene) throw new Error(`No image for ${data.id}/${id}`);
  return { before: st.scene, after: st.kind === 'choice' && st.reveal ? st.reveal : st.scene };
}
/** Before / after pair from a practice question. */
const pair = (data: QuizLessonData, id: string, a: string, b: string): Visual => {
  const s = pick(data, id);
  return { kind: 'toggle', options: [{ label: a, scene: s.before }, { label: b, scene: s.after }] };
};
/** One labeled image. */
const labeled = (data: QuizLessonData, id: string): Visual => ({ kind: 'toggle', labels: true, options: [{ label: 'Image', scene: pick(data, id).before }] });
/** A measuring question's image with the calipers already in the right place. */
const measured = (id: string, label: string): SceneSpec => {
  const st = MEASURE2_LESSON.steps.find((s) => s.id === id);
  if (st?.kind !== 'measure') throw new Error(`No measurement ${id}`);
  return { ...st.scene, calipers: [{ a: st.a, b: st.b, label, side: st.side }] };
};

const D = 12;
const good = (depth = D, focus: number = GB.r): BMode => optimizedBMode(depth, focus);
const gained = (k: number): BMode => { const o = good(); return { ...o, gain: o.gain * k }; };
const banded = (f: number[], p = 0): BMode => { const o = good(); return { ...o, tgc: o.tgc.map((v, i) => v * (f[i] + (1 - f[i]) * p)) }; };
const DARK_FAR = [1, 1, 0.75, 0.42, 0.22, 0.13];
const STRIPE = [1, 1, 1, 3.4, 1, 1];
const pct = (v: number) => `${Math.round(v)}%`;
const onVein = { r: PV.r, a: PV.a };

export const COURSE: CourseLesson[] = [
  // ── 1 ─────────────────────────────────────────────────────────────────────
  {
    id: 'probe', title: 'Pick the right probe', blurb: 'Four probes, one question: how deep is it?', mins: '5 min', free: true,
    practice: ['presets'],
    steps: [
      { id: 'watch', title: 'Why one probe *can’t do it all*', visual: { kind: 'video', file: 'pick-the-probe' },
        body: 'Watch this first. It explains why detail and depth are always a trade, and how to choose a probe by asking one question.' },
      { id: 'trade', title: 'Detail or *depth*?', visual: { kind: 'probe', probe: 'linear' },
        when: 'Before every exam, before you pick up a probe.',
        why: 'The wrong probe can’t be fixed with gain. If the sound never gets there, there is no echo to brighten.',
        body: 'Every probe is a trade. High frequency gives fine detail, but the sound fades quickly. Low frequency reaches deep, but with less detail. So before you pick one, ask: how deep is the thing I need to see?' },
      { id: 'curvi', title: 'Deep? *Curvilinear*', visual: { kind: 'probe', probe: 'curvi' },
        when: 'The target is more than about 5 or 6 cm deep, or you need a wide view.',
        why: 'Tissue weakens high frequencies faster. A low frequency still has energy left when it reaches a deep kidney.',
        body: 'Low frequency, about 1 to 6 MHz, with a wide curved view. Use it for the abdomen, the kidneys and OB. It gives up some fine detail to reach organs many centimeters down.' },
      { id: 'linear', title: 'Shallow? *Linear*', visual: { kind: 'probe', probe: 'linear' },
        when: 'The target is within a few centimeters of the skin.',
        why: 'Higher frequency means shorter pulses, and shorter pulses separate two small things that sit close together.',
        body: 'High frequency, about 4 to 15 MHz, with a flat, rectangular view. Use it for the thyroid, carotids, leg veins, breast, scrotum and tendons.' },
      { id: 'phased', title: 'Between ribs? *Phased array*', visual: { kind: 'probe', probe: 'phased' },
        when: 'Bone or a small window is in your way.',
        why: 'Rib blocks sound. A wide probe would sit across the ribs and leave dark stripes over the heart.',
        body: 'A small, flat face that fits between the ribs, and a view that fans out wide below it. That is why it is the heart probe.' },
      { id: 'endo', title: 'Up close? *Endocavitary*', visual: { kind: 'probe', probe: 'endo' },
        when: 'You need detail of the uterus, ovaries or an early pregnancy.',
        why: 'Less tissue to cross means less sound lost, so you can trade depth you don’t need for detail you do.',
        body: 'It sits right next to the uterus and ovaries, so it can use a higher frequency than you could through the belly. Closer means more detail.' },
      { id: 'preset', title: 'Then pick the *preset*', visual: { kind: 'probe', probe: 'linear' },
        body: 'A preset is a starting point: depth, gain, dynamic range and Doppler settings chosen for that exam. The same linear probe needs different settings for a thyroid than for a carotid. Start with the right preset, then fine-tune.',
        check: {
          question: 'You start a leg vein study with the linear probe. The leg is large and you can’t see the deep calf veins. What do you do?',
          options: [{ id: 'curvi', label: 'Switch to the curvilinear' }, { id: 'gain', label: 'Turn the gain all the way up' }, { id: 'freq', label: 'Pick a higher frequency' }],
          answer: 'curvi',
          why: 'Yes. The sound isn’t reaching deep enough, so go to a lower frequency. The curvilinear gives up detail but gets you there.',
          nudge: 'The problem is reach. Which probe sends sound the deepest?',
        } },
    ],
    recap: ['Deep: curvilinear', 'Shallow: linear', 'Between the ribs: phased array', 'Up close inside: endocavitary', 'Then choose the matching preset'],
  },
  // ── 2 ─────────────────────────────────────────────────────────────────────
  {
    id: 'depth', title: 'Depth and focus', blurb: 'Fill the screen, then sharpen what matters.', mins: '5 min',
    practice: ['optimize', 'optimize2'],
    steps: [
      { id: 'watch', title: 'Why deeper is *slower*', visual: { kind: 'video', file: 'depth-and-focus' },
        body: 'Watch this first. It explains why the machine has to wait for deep echoes, and what the focus really does to the beam.' },
      { id: 'small', title: 'Set *depth* first', visual: { kind: 'sim', label: 'ABD · Gallbladder', image: () => ({ b: good(20) }) },
        when: 'First, as soon as you find your target.',
        why: 'A tiny target is hard to judge and hard to measure. A small caliper slip becomes a big error.',
        body: 'The black oval is the gallbladder. It is tiny because the image goes down 20 cm, and nothing you need is down there. Fix depth before anything else, because it changes the whole picture.' },
      { id: 'depth', title: 'Make it *fill the screen*', visual: { kind: 'sim', label: 'ABD · Gallbladder', dial: { label: 'Depth', from: 20, to: 11, min: 7, max: 20, step: 1, format: (v) => `${v} cm`, ends: ['Shallow', 'Deep'] }, image: (v) => ({ b: good(v) }) },
        when: 'Your target fills less than about half of the screen.',
        why: 'A bigger target on screen shows its walls, edges and contents more clearly.',
        body: 'Bring the depth up until your structure sits in the middle of the screen, with a little room below it. Try it: drag the slider.' },
      { id: 'shallow', title: 'Don’t cut off the *back*', visual: { kind: 'sim', label: 'ABD · Gallbladder', dial: { label: 'Depth', from: 11, to: 7, min: 7, max: 20, step: 1, format: (v) => `${v} cm`, ends: ['Shallow', 'Deep'] }, image: (v) => ({ b: good(v) }) },
        when: 'You’re looking at anything that might shadow or enhance.',
        why: 'What happens behind a structure tells you what it’s made of: stone, solid or fluid.',
        body: 'Too shallow is a problem too. The area behind the gallbladder is where a stone’s shadow shows up. Cut it off and you lose the clue.' },
      { id: 'speed', title: 'Deeper is *slower*', visual: { kind: 'sim', label: 'ABD · Gallbladder', dial: { label: 'Depth', from: 11, to: 20, min: 7, max: 20, step: 1, format: (v) => `${v} cm · about ${Math.round(77000 / (v * 128))} frames/s`, ends: ['Faster', 'Slower'] }, image: (v) => ({ b: good(v) }) },
        when: 'The image looks jerky, or you’re imaging something that moves.',
        why: 'A slow frame rate can miss a quick movement, like a valve leaflet or a fetal heartbeat.',
        body: 'Sound needs about 13 microseconds to go down 1 cm and back. The deeper you look, the longer the machine waits on every line, so the frame rate drops. (The numbers here assume 128 lines per image and one focal zone.)' },
      { id: 'focus', title: 'Put the *focus* on it', visual: pair(OPTIMIZE2_LESSON, 'focus', 'Focus too shallow', 'Focus at the lesion'),
        when: 'After depth, and again each time you move to a new target.',
        why: 'Away from the focus the beam is wide, so two small things side by side can blur into one.',
        body: 'The beam is narrowest at the focus, so side-to-side detail is sharpest there. Place the marker at your target or just below it. Switch between the two images and look at the small lesion’s edges.' },
      { id: 'check', title: 'Quick *check*', visual: { kind: 'sim', label: 'ABD · Gallbladder', image: () => ({ b: good(18) }) },
        body: 'Look at this image and think about what is wasting space.',
        check: {
          question: 'The gallbladder is small and the frame rate is low. Which one change helps both?',
          options: [{ id: 'depth', label: 'Decrease the depth' }, { id: 'gain', label: 'Increase the gain' }, { id: 'zones', label: 'Add focal zones' }],
          answer: 'depth',
          why: 'Right. Less depth makes the structure bigger and shortens the wait on every line, so the frame rate goes up too.',
          nudge: 'Extra focal zones slow the frame rate, and gain only changes brightness. What makes the target bigger?',
          after: { kind: 'sim', label: 'ABD · Gallbladder', image: () => ({ b: good(11) }) },
        } },
    ],
    recap: ['Depth first: fill the screen, leave a little room below', 'Less depth means a faster frame rate', 'Focus at your target, or just below it', 'Extra focal zones slow the frame rate'],
  },
  // ── 3 ─────────────────────────────────────────────────────────────────────
  {
    id: 'gain', title: 'Gain vs TGC', blurb: 'Why images go dark, and which control fixes it.', mins: '5 min',
    practice: ['optimize'],
    steps: [
      { id: 'watch', title: 'Why the bottom *goes dark*', visual: { kind: 'video', file: 'gain-vs-tgc' },
        body: 'Watch this first. It explains what happens to the sound on its way down and back, why that changes the image, and when to use each control. Then try them yourself.' },
      { id: 'gain', audio: 'gain-gain', title: 'Gain is the *volume knob*', visual: { kind: 'sim', label: 'ABD · Gallbladder', dial: { label: 'Gain', from: -1, to: 1, min: -1, max: 1, step: 0.05, format: (v) => (v < -0.45 ? 'Too low' : v > 0.4 ? 'Too high' : 'About right'), ends: ['Darker', 'Brighter'] }, image: (v) => ({ b: gained(Math.pow(5, v)) }) },
        when: 'The whole image is too dark or too bright.',
        why: 'Gain boosts every echo by the same amount, because the problem is the same everywhere. It also boosts noise, so more isn’t better.',
        body: 'Turn it up and everything gets brighter, top to bottom. Too much, and the black gallbladder fills with gray, which can look like sludge. Drag it back until fluid is black and the liver is medium gray.' },
      { id: 'tgc', audio: 'gain-tgc', title: 'TGC is the *equalizer*', visual: { kind: 'sim', label: 'ABD · Gallbladder', dial: { label: 'Deep TGC sliders', from: 0, to: 100, min: 0, max: 100, step: 5, format: (v) => (v > 85 ? 'Even' : 'Deep part too dark'), ends: ['Low', 'Set'] }, image: (v) => ({ b: banded(DARK_FAR, v / 100) }) },
        when: 'One depth is darker or brighter than the rest.',
        why: 'The deep echo lost energy on the way down and again on the way back. The machine knows late echoes are deep ones, so it can boost just those.',
        body: 'Sound gets weaker as it travels, so the deep part goes dark. TGC stands for time gain compensation: each slider brightens or darkens one depth and leaves the rest alone.' },
      { id: 'rule', audio: 'gain-rule', title: 'Ask *one question*', visual: { kind: 'toggle', options: [{ label: 'Dark everywhere', sim: gained(0.2) }, { label: 'Dark at the bottom', sim: banded(DARK_FAR) }] },
        when: 'Every time the brightness looks off.',
        why: 'Use gain for a one-depth problem and you fix the bottom but wash out the top.',
        body: 'Is it wrong everywhere, or only at one depth? Wrong everywhere: use gain. Wrong at one depth: use TGC. Switch between the two images to see the difference.' },
      { id: 'power', title: 'Gain before *power*', visual: { kind: 'sim', label: 'ABD · Gallbladder', image: () => ({ b: good() }) },
        when: 'Only after gain and TGC can’t give you a usable image.',
        why: 'Power changes what goes into the patient. Gain only changes what you see on the screen.',
        body: 'Output power can brighten the image too, but it sends more sound into the patient. Keep it as low as reasonably achievable (ALARA). If the image is dark, turn up gain first. Gain only amplifies the echoes that already came back.' },
      { id: 'test', audio: 'gain-test', title: 'Your *turn*', visual: { kind: 'sim', label: 'ABD · Gallbladder', image: () => ({ b: banded(STRIPE) }) },
        body: 'There’s a bright stripe across the middle of this image.',
        check: {
          question: 'Which control fixes it?',
          options: [{ id: 'gain', label: 'Overall gain' }, { id: 'tgc', label: 'One TGC slider' }, { id: 'power', label: 'Output power' }],
          answer: 'tgc', audio: 'gain-answer',
          why: 'TGC. The problem is at one depth, so bring that one slider down. Lowering overall gain would darken the parts that already look right.',
          nudge: 'Is the problem everywhere, or only at one depth?',
          after: { kind: 'sim', label: 'ABD · Gallbladder', dial: { label: 'Middle TGC slider', from: 0, to: 100, min: 0, max: 100, step: 5, format: (v) => (v > 85 ? 'Even' : 'Too high'), ends: ['High', 'Set'] }, image: (v) => ({ b: banded(STRIPE, v / 100) }) },
        } },
    ],
    recap: ['Wrong everywhere: gain', 'Wrong at one depth: TGC', 'Fluid black, liver medium gray', 'Raise gain before output power'],
  },
  // ── 4 ─────────────────────────────────────────────────────────────────────
  {
    id: 'polish', title: 'Clean up the image', blurb: 'Harmonics, compounding, dynamic range, persistence and zoom.', mins: '6 min',
    practice: ['optimize2'],
    steps: [
      { id: 'watch', title: 'Why is there *gray in fluid?*', visual: { kind: 'video', file: 'clean-up-the-image' },
        body: 'Watch this first. It explains where false echoes come from, and why a stone’s shadow can disappear.' },
      { id: 'harmonics', title: 'Haze? *Harmonics*', visual: pair(OPTIMIZE2_LESSON, 'harmonics', 'Harmonics off', 'Harmonics on'),
        when: 'Fluid that should be black looks gray, or the patient is hard to image.',
        why: 'False echoes inside a gallbladder or bladder can look like sludge, debris or a mass.',
        body: 'The machine sends one frequency and listens for echoes at twice that frequency. Those are made inside the tissue, so much of the clutter near the skin drops out and fluid looks cleaner. The cost: a little less reach in deep areas or large patients.' },
      { id: 'compound', title: 'Compounding *smooths*', visual: pair(OPTIMIZE2_LESSON, 'compound', 'Compounding on', 'Compounding off'),
        when: 'Leave it on for most imaging. Turn it off to look for a shadow.',
        why: 'A missing shadow can make a real stone look like a polyp.',
        body: 'Compounding mixes beams from several angles. Speckle drops and edges look smoother. But those extra angles also fill in shadows. If you’re hunting for a stone’s shadow, turn it off and look again.' },
      { id: 'dr', title: 'Dynamic range is *contrast*', visual: pair(OPTIMIZE2_LESSON, 'dr', 'Too high', 'Lowered'),
        when: 'Gain is right, but the image still looks flat, or too harsh.',
        why: 'A lesion that’s nearly the same gray as the organ around it only stands out if the contrast is right.',
        body: 'High dynamic range shows many shades of gray and looks soft. Low dynamic range shows fewer shades and looks more contrasty. If the image is flat and washed out, lower it. Go too low and subtle differences disappear.' },
      { id: 'persist', title: 'Persistence *blends frames*', visual: pair(OPTIMIZE2_LESSON, 'persist', 'Too high', 'Lowered'),
        when: 'Lower it for anything that moves. Raise it a little for still organs.',
        why: 'Blending old frames with new ones can hide a fast-moving valve or blur its edges.',
        body: 'Persistence averages several frames together. Still organs look smoother, but anything that moves gets smeared. Keep it low for the heart and valves. A little more is fine for the liver.' },
      { id: 'zoom', title: 'Zoom *before* you freeze', visual: pair(OPTIMIZE2_LESSON, 'zoom', 'Zoomed after freezing', 'Zoomed live'),
        when: 'You’re about to measure something small.',
        why: 'You can’t get back detail that was never captured. Zoom first and the machine captures more of it.',
        body: 'Live zoom, also called write zoom, rescans the small area with more lines, so you gain real detail. Zooming a frozen image (read zoom) only makes the same pixels bigger.' },
      { id: 'check', title: 'Quick *check*', visual: { kind: 'toggle', options: [{ label: 'Compounding on', scene: pick(OPTIMIZE2_LESSON, 'compound').before }] },
        body: 'Compounding is on. There’s a small bright spot in this gallbladder.',
        check: {
          question: 'You want to know if it casts a shadow. What’s worth trying?',
          options: [{ id: 'off', label: 'Turn compounding off' }, { id: 'persist', label: 'Raise persistence' }, { id: 'dr', label: 'Raise dynamic range' }],
          answer: 'off',
          why: 'Yes. Without the extra angles filling it in, a shadow is easier to see. Put the focus at the same depth as the spot too.',
          nudge: 'Which of these settings fills in shadows?',
          after: { kind: 'toggle', options: [{ label: 'Compounding off', scene: pick(OPTIMIZE2_LESSON, 'compound').after }] },
        } },
    ],
    recap: ['Haze in fluid: harmonics on', 'Looking for a shadow: compounding off', 'Flat and washed out: lower dynamic range', 'Smeared motion: lower persistence', 'Zoom live, then freeze'],
  },
  // ── 5 ─────────────────────────────────────────────────────────────────────
  {
    id: 'color', title: 'Color Doppler', blurb: 'Box, scale, color gain and what the colors mean.', mins: '6 min',
    practice: ['doppler', 'color2'],
    steps: [
      { id: 'watch', title: 'Why is there *no color?*', visual: { kind: 'video', file: 'color-doppler' },
        body: 'Watch this first. It explains why an open vein can show no color, what the scale and angle really do, and what to check before you say there is no flow.' },
      { id: 'bar', title: 'Color means *direction*', visual: { kind: 'sim', label: 'ABD · Portal vein', image: () => ({ b: good(13, PV.r), color: { box: onVein, scale: 30, gain: 2 } }) },
        when: 'Every time you turn color on.',
        why: 'If you assume red means artery, a flipped bar can make normal flow look reversed.',
        body: 'Color doesn’t mean artery or vein. It means toward or away from the probe. The color at the top of the bar is toward. Here that’s red. The bar can be flipped, so read it every time.' },
      { id: 'box', title: 'Keep the *box small*', visual: pair(COLOR2_LESSON, 'box', 'Big box', 'Small box'),
        when: 'The image slows down when you turn on color.',
        why: 'At a low frame rate you can miss a brief jet or a short burst of reversed flow.',
        body: 'Every color line takes several extra pulses. A big box needs many of them, so the frame rate falls and the image gets jerky. Cover the vessel and not much else.' },
      { id: 'scale', title: 'Scale: match the *speed*', visual: { kind: 'sim', label: 'ABD · Portal vein', dial: { label: 'Color scale', from: 8, to: 30, min: 8, max: 60, step: 2, format: (v) => (v < 24 ? `${v} cm/s · aliasing` : v > 44 ? `${v} cm/s · starting to lose slow flow` : `${v} cm/s · good fill`), ends: ['Low', 'High'] }, image: (v) => ({ b: good(13, PV.r), color: { box: onVein, scale: v, gain: 2 } }) },
        when: 'You see a mix of colors, or no color where you expect flow.',
        why: 'Aliasing can look like the fast flow of a narrowing. A scale that’s too high can make an open vein look blocked.',
        body: 'If blood moves faster than the scale can show, the color wraps around to the other side of the bar. That’s aliasing. Raise the scale until it clears. Too high, though, and slow flow disappears.' },
      { id: 'cgain', title: 'Color gain: just *below the noise*', visual: { kind: 'sim', label: 'ABD · Portal vein', dial: { label: 'Color gain', from: 0.6, to: 3, min: 0.6, max: 3, step: 0.1, format: (v) => (v < 1.6 ? 'Too low: gaps at the walls' : v > 2.3 ? 'Too high: speckles in tissue' : 'Fills to the walls'), ends: ['Less', 'More'] }, image: (v) => ({ b: good(13, PV.r), color: { box: onVein, scale: 30, gain: v } }) },
        when: 'After the scale is set.',
        why: 'Both mistakes matter: too little can suggest a clot that isn’t there, and too much can cover one that is.',
        body: 'Turn it up until speckles appear in the tissue, then back off until they just go away. Too low can make an open vein look narrowed or clotted. Too high can cover a small clot with color. Drag it back until the speckles go.' },
      { id: 'angle', title: 'No color at *90 degrees*', visual: pair(COLOR2_LESSON, 'angle', 'Beam at 90°', 'Angled'),
        when: 'A vessel runs straight across the screen and won’t fill.',
        why: 'The machine measures the change in frequency caused by blood moving toward or away. Straight across, there’s almost no change to measure.',
        body: 'Doppler needs flow moving toward or away from the beam. Straight across, there’s almost no signal, even in a healthy vessel. Steer the box or heel-toe the probe before you worry about a blockage.' },
      { id: 'check', title: 'Quick *check*', visual: { kind: 'toggle', options: [{ label: 'Image', scene: pick(COLOR2_LESSON, 'slow').before }] },
        body: 'Color gain is fine and the box is over the vein, but there’s no color.',
        check: {
          question: 'What do you try before calling the flow absent?',
          options: [{ id: 'lower', label: 'Lower the scale' }, { id: 'raise', label: 'Raise the scale' }, { id: 'report', label: 'Report no flow' }],
          answer: 'lower',
          why: 'Right. The scale is set for fast arteries, so slow vein flow gets filtered out. Lower it, keep the wall filter low, and try a calf squeeze.',
          nudge: 'Vein flow is slow. Is this scale set for fast flow or slow flow?',
          after: { kind: 'toggle', options: [{ label: 'Scale lowered', scene: pick(COLOR2_LESSON, 'slow').after }] },
        } },
    ],
    recap: ['Read the color bar: top is toward', 'Small box, faster frames', 'Mosaic of colors: raise the scale', 'No color in a vein: lower the scale', 'Color gain just below the noise'],
  },
  // ── 6 ─────────────────────────────────────────────────────────────────────
  {
    id: 'spectral', title: 'Spectral Doppler', blurb: 'Gate, angle, baseline and scale, in the order you set them.', mins: '6 min',
    practice: ['spectral', 'waveforms'],
    steps: [
      { id: 'watch', title: 'Two sonographers, *two speeds*', visual: { kind: 'video', file: 'spectral-doppler' },
        body: 'Watch this first. It explains why the angle you set changes the speed on the screen, and how to set up a waveform you can trust.' },
      { id: 'what', title: 'Color shows *where*. Spectral shows *how fast*.', visual: { kind: 'scene', dial: { label: 'Gate position', from: 0, to: 1, min: 0, max: 1, step: 0.1, format: (v) => (v > 0.75 ? 'Center of the vessel' : 'On the near wall'), ends: ['Wall', 'Center'] }, scene: (v) => spectralScene({ gate: [0.2, 1.33 + v * 0.58], size: 1.5, cursor: 10, baseline: 0.2, scale: 80 }) },
        when: 'You need a number, not just a picture of flow.',
        why: 'Stenosis is graded by speed. Sample slow flow at the wall and you can underestimate it.',
        body: 'The gate is the small sample where the machine listens. Put it in the center of the vessel, where flow is fastest and smoothest. On the wall you pick up slow flow and wall noise.' },
      { id: 'size', title: 'Keep the *gate small*', visual: { kind: 'scene', dial: { label: 'Gate size', from: 4, to: 1.5, min: 1, max: 5, step: 0.5, format: (v) => `${v.toFixed(1)} mm`, ends: ['Small', 'Wide'] }, scene: (v) => spectralScene({ gate: [0.2, 1.91], size: v, cursor: 10, baseline: 0.2, scale: 80 }) },
        when: 'The space under your waveform is filled in.',
        why: 'That filled-in look is also a sign of disturbed flow. A gate that’s too wide can fake it.',
        body: 'A wide gate also catches slow flow near the walls, which fills in the clear space under the waveform. In a carotid, about 1.5 to 2 mm in midstream keeps it clean.' },
      { id: 'angle', title: 'Line up the *angle*', visual: { kind: 'scene', dial: { label: 'Angle cursor', from: 0, to: 10, min: 0, max: 20, step: 2, format: (v) => (v === 10 ? 'Parallel to the walls' : 'Not lined up'), ends: ['', ''] }, scene: (v) => spectralScene({ gate: [0.2, 1.91], size: 1.5, cursor: v, baseline: 0.2, scale: 90 }) },
        when: 'Before every velocity you measure.',
        why: 'The machine only measures the part of the flow along the beam. It uses your angle to work out the true speed, so a wrong angle gives a wrong speed.',
        body: 'The machine works out velocity from the angle you set. Turn the cursor until it runs parallel to the vessel walls, and keep the angle at 60° or less. Watch the PSV as the cursor moves: same patient, different number.' },
      { id: 'baseline', title: 'Drop the *baseline*', visual: { kind: 'scene', dial: { label: 'Baseline', from: 50, to: 20, min: 10, max: 60, step: 10, format: (v) => (v > 30 ? 'Wasted space below' : 'Room for the peak'), ends: ['Low', 'High'] }, scene: (v) => spectralScene({ gate: [0.2, 1.91], size: 1.5, cursor: 10, baseline: v / 100, scale: 80 }) },
        when: 'Flow goes in one direction and the peak is close to the top.',
        why: 'More room above the baseline lets you show faster flow before it wraps around.',
        body: 'This flow is all toward the probe, so the space under the baseline does nothing. Move the baseline down and the waveform gets more room.' },
      { id: 'scale', title: 'Set the *scale*', visual: { kind: 'scene', dial: { label: 'Scale', from: 150, to: 80, min: 40, max: 150, step: 10, format: (v) => { const top = 2 * v * 0.8; return top < 95 ? 'Too low: peaks wrap around' : top > 160 ? 'Too high: tiny waveform' : 'Fills the display'; }, ends: ['Low', 'High'] }, scene: (v) => spectralScene({ gate: [0.2, 1.91], size: 1.5, cursor: 10, baseline: 0.2, scale: v }) },
        when: 'The waveform is tiny, or its peaks are cut off.',
        why: 'On a tiny waveform a small slip in the caliper is a big change in cm/s. With a cut-off peak, you can’t measure it at all.',
        body: 'Aim for a waveform that fills about two-thirds of the display. Too high and it’s tiny and hard to measure. Too low and the peaks wrap to the bottom: aliasing.' },
      { id: 'check', title: 'Quick *check*', visual: { kind: 'scene', dial: { label: 'Angle cursor', from: 0, to: 0, min: 0, max: 20, step: 2, format: (v) => (v === 10 ? 'Parallel to the walls' : 'Not lined up'), ends: ['', ''] }, scene: (v) => spectralScene({ gate: [0.2, 1.91], size: 1.5, cursor: v, baseline: 0.2, scale: 90 }) },
        body: 'Someone left the cursor flat, so the machine reads 70° when the true angle is 60°. You can move the slider to compare.',
        check: {
          question: 'What happens to the PSV on the screen?',
          options: [{ id: 'high', label: 'It reads too high' }, { id: 'low', label: 'It reads too low' }, { id: 'same', label: 'It doesn’t change' }],
          answer: 'high',
          why: 'It reads too high: about 130 instead of 90 cm/s here. That could change a stenosis grade, so always line up the cursor.',
          nudge: 'Move the slider to line up the cursor and watch the PSV number.',
        } },
    ],
    recap: ['Gate in the center, about 1.5 to 2 mm', 'Cursor parallel to the walls, 60° or less', 'Baseline down when flow is one-way', 'Scale so the waveform fills about two-thirds'],
  },
  // ── 7 ─────────────────────────────────────────────────────────────────────
  {
    id: 'calipers', title: 'Calipers', blurb: 'Where each measurement starts and stops.', mins: '5 min',
    practice: ['measure', 'measure2'],
    steps: [
      { id: 'watch', title: 'One duct, *two sizes*', visual: { kind: 'video', file: 'calipers' },
        body: 'Watch this first. It explains why where you put the calipers changes the number, and why your slice matters.' },
      { id: 'zoom', title: 'Zoom, *then measure*', visual: { kind: 'toggle', options: [{ label: 'Bile duct, zoomed', scene: measured('cbd', 'CBD') }] },
        when: 'The structure is only a few millimeters.',
        why: 'One millimeter off on a 6 mm duct is a big error. The same slip on a kidney barely matters.',
        body: 'A bile duct is only a few millimeters wide, so being off by one millimeter matters. Make it big on the screen first, then freeze, then place your calipers.' },
      { id: 'cbd', title: 'Bile duct: *inner to inner*', visual: { kind: 'toggle', options: [{ label: 'Bile duct', scene: measured('cbd', 'CBD') }] },
        when: 'Every bile duct measurement.',
        why: 'The published normal values were measured inner to inner. Measure another way and you can’t compare with them.',
        body: 'Place both calipers on the inner edges of the walls, straight across at the widest point. Including the walls can add a millimeter or more and make a normal duct look dilated.' },
      { id: 'aorta', title: 'Aorta: *outer to outer*', visual: { kind: 'toggle', options: [{ label: 'Aorta, transverse', scene: measured('aaa', 'AP') }] },
        when: 'Every aortic diameter.',
        why: 'Follow-up and treatment decisions depend on size and growth. A change in method can look like growth.',
        body: 'For the aorta, go from the outer edge of the front wall to the outer edge of the back wall, and include any clot along the wall. Labs can differ, so follow your protocol and do it the same way every time.' },
      { id: 'oblique', title: 'Oval? *Check your plane*', visual: pair(MEASURE2_LESSON, 'oblique', 'Tilted cut', 'True cross-section'),
        when: 'A round vessel looks like an oval.',
        why: 'Overstate the size and a patient may get follow-up they don’t need.',
        body: 'A tilted slice through a round vessel looks oval and measures too wide. Find the long axis, turn exactly 90 degrees to it, and measure again.' },
      { id: 'kidney', title: 'Kidney: *pole to pole*', visual: { kind: 'toggle', options: [{ label: 'Right kidney', scene: measured('kidney', 'L') }] },
        when: 'Every renal exam, and when you compare left with right.',
        why: 'A kidney cut short on the screen can look small, and a small kidney can suggest chronic disease.',
        body: 'Measure the longest length, from the top pole to the bottom pole. If the kidney looks short and round, you may be cutting across it at an angle. Rock the probe to find its full length.',
        check: {
          question: 'A bile duct measures 7 mm, but the calipers sit on the outside of both walls. What do you do?',
          options: [{ id: 'redo', label: 'Remeasure inner to inner' }, { id: 'report', label: 'Report 7 mm' }, { id: 'subtract', label: 'Subtract 1 mm' }],
          answer: 'redo',
          why: 'Right. Measure again on the inner edges. Never adjust a number by guessing.',
          nudge: 'Where do the calipers belong on a bile duct?',
        } },
    ],
    recap: ['Zoom, freeze, then measure', 'Bile duct: inner to inner', 'Aorta: outer to outer (follow your lab)', 'Straight across, never tilted', 'Kidney: longest pole to pole'],
  },
  // ── 8 ─────────────────────────────────────────────────────────────────────
  {
    id: 'artifacts', title: 'Artifacts', blurb: 'When the image shows something that isn’t there.', mins: '5 min', free: true,
    practice: ['artifacts'],
    steps: [
      { id: 'watch', title: 'Why it draws *what isn’t there*', visual: { kind: 'video', file: 'artifacts' },
        body: 'Watch this first. It explains the three things the machine assumes, and what you see when the body breaks one.' },
      { id: 'shadow', title: 'Shadow: sound *can’t get through*', visual: labeled(ARTIFACTS_LESSON, 'shadow'),
        when: 'You see a bright spot and wonder what it is.',
        why: 'The shadow is evidence. It suggests something hard, such as a stone or calcification.',
        body: 'A stone reflects and absorbs nearly all the sound, so everything behind it goes dark. That’s useful: a clean shadow helps tell a stone from a polyp.' },
      { id: 'enhance', title: 'Enhancement: sound *gets through easily*', visual: labeled(ARTIFACTS_LESSON, 'enhance'),
        when: 'You find a dark, round structure.',
        why: 'Dark doesn’t always mean fluid. Brightness behind it supports a cyst over a solid mass.',
        body: 'Fluid barely weakens sound. So the tissue behind a cyst gets more sound than its neighbors and looks brighter. It’s one of the signs of a simple cyst.' },
      { id: 'reverb', title: 'Reverberation: *a ladder*', visual: labeled(ARTIFACTS_LESSON, 'reverb'),
        when: 'Lines show up inside something that should be black.',
        why: 'They can look like a membrane or debris. If they move or vanish when you change angle, they aren’t real.',
        body: 'Sound bounces back and forth between two strong reflectors. The machine thinks each late echo is something deeper, so it draws evenly spaced lines. Change your angle or turn on harmonics.' },
      { id: 'mirror', title: 'Mirror: *a copy* on the other side', visual: labeled(ARTIFACTS_LESSON, 'mirror'),
        when: 'You see tissue where there should be lung.',
        why: 'Knowing the copy is normal keeps you from reporting a mass that isn’t there.',
        body: 'The diaphragm and lung reflect sound like a mirror, so a copy of the liver appears on the far side of the diaphragm, where the lung is. That’s expected. If the copy is missing, check for fluid around the lung.' },
      { id: 'edge', title: 'Edge shadow: *a bend*', visual: labeled(ARTIFACTS_LESSON, 'edge'),
        when: 'Thin dark lines hang from the sides of a round structure.',
        why: 'Mistake one for a stone’s shadow and you could go hunting for a stone that isn’t there.',
        body: 'Sound bends at the sides of something round, leaving thin dark lines below each edge. They start at the edges, not at a bright spot. That helps tell them from a stone’s shadow.' },
      { id: 'check', title: 'Quick *check*', visual: { kind: 'toggle', options: [{ label: 'Bladder', scene: pick(ARTIFACTS_LESSON, 'reverb').before }] },
        body: 'Look at the front of this bladder: the lines are evenly spaced and get fainter as they go down.',
        check: {
          question: 'What are they?',
          options: [{ id: 'reverb', label: 'Reverberation' }, { id: 'mirror', label: 'Mirror image' }, { id: 'edge', label: 'Edge shadow' }],
          answer: 'reverb',
          why: 'Yes. Equal spacing and fading with depth is the giveaway. Try a different angle or harmonics to clear it.',
          nudge: 'Think about the one that looks like a ladder.',
          after: labeled(ARTIFACTS_LESSON, 'reverb'),
        } },
    ],
    recap: ['Dark behind a stone: shadow', 'Bright behind fluid: enhancement', 'Evenly spaced lines: reverberation', 'Copy across the diaphragm: mirror image', 'Thin dark lines at round edges: edge shadow'],
  },
];
