import type { PlannedPost } from '../types';
import { APPS, FORMATS } from '../strategy';

/**
 * More SonoBuddy posts for December–January: 25 reference cards (normal values,
 * scanning tips, red flags, image checklists) and 3 Steps & Practice feature posts.
 * Images live with the first pack in public/social/pack-dec-jan/.
 */
// [id, format, title, hook, image files]
const POSTS: [string, string, string, string, string[]][] = [
  ["sb-values-08","values","ICA peak systolic velocity","Carotid velocities, the numbers to know 📈",["sb-values-08-1.jpg"]],
  ["sb-values-09","values","Ankle-brachial index","ABI ranges in one card 🦵",["sb-values-09-1.jpg"]],
  ["sb-values-10","values","Renal resistive index","Renal RI: what’s normal?",["sb-values-10-1.jpg"]],
  ["sb-values-11","values","Pancreatic duct","Pancreatic duct: one number to remember",["sb-values-11-1.jpg"]],
  ["sb-values-12","values","Amniotic fluid index","AFI ranges in one card 💧",["sb-values-12-1.jpg"]],
  ["sb-values-13","values","Nuchal translucency","NT measurement: the cutoff",["sb-values-13-1.jpg"]],
  ["sb-values-14","values","Cervical length","Cervical length numbers 📏",["sb-values-14-1.jpg"]],
  ["sb-values-15","values","LV ejection fraction","EF ranges every echo student needs 🫀",["sb-values-15-1.jpg"]],
  ["sb-values-16","values","Post-void residual","PVR numbers in one card",["sb-values-16-1.jpg"]],
  ["sb-values-17","values","Median nerve area","Carpal tunnel: the median nerve number ✋",["sb-values-17-1.jpg"]],
  ["sb-tip-08","tip","Measure the CBD right","Measuring the CBD? Do it this way 📏",["sb-tip-08-1.jpg"]],
  ["sb-tip-09","tip","Measure the aorta right","Aorta measurements that hold up",["sb-tip-09-1.jpg"]],
  ["sb-tip-10","tip","Cleaner spectral Doppler","Better Doppler traces in 3 steps",["sb-tip-10-1.jpg"]],
  ["sb-tip-11","tip","Set up your color box","Your color box is probably too big 🎨",["sb-tip-11-1.jpg"]],
  ["sb-tip-12","tip","Testicular flow settings","Slow flow needs the right settings",["sb-tip-12-1.jpg"]],
  ["sb-tip-13","tip","Measure a thyroid nodule","Thyroid nodule measurements, step by step",["sb-tip-13-1.jpg"]],
  ["sb-redflag-05","redflag","Pericardial effusion","Echo findings you report right away 🚩",["sb-redflag-05-1.jpg"]],
  ["sb-redflag-06","redflag","Renal transplant scan","Transplant findings to flag 🚩",["sb-redflag-06-1.jpg"]],
  ["sb-redflag-07","redflag","Right upper quadrant","RUQ findings that can’t wait 🚩",["sb-redflag-07-1.jpg"]],
  ["sb-checklist-04","checklist","Aorta images to save","Aorta checklist ✅",["sb-checklist-04-1.jpg"]],
  ["sb-checklist-05","checklist","Thyroid images to save","Thyroid checklist ✅",["sb-checklist-05-1.jpg"]],
  ["sb-checklist-06","checklist","Pelvic images to save","Pelvic ultrasound checklist ✅",["sb-checklist-06-1.jpg"]],
  ["sb-feature-01","demo","Practice every protocol step","New in SonoBuddy: practice the scan, not just read it 🎛️",["sb-feature-01-1.jpg"]],
  ["sb-feature-02","demo","Tap the anatomy","Can you find the right lobe? Try it in SonoBuddy 👆",["sb-feature-02-1.jpg"]],
  ["sb-feature-03","demo","Learn the carotid, marker by marker","Carotid duplex, hands-on 🩺",["sb-feature-03-1.jpg"]],
];

export function sonobuddyMorePosts(now: string): PlannedPost[] {
  return POSTS.map(([id, format, title, hook, files]) => ({
    id: `dj-${id}`,
    title,
    series: FORMATS[format]?.label ?? format,
    app: 'reference' as const,
    format,
    caption: `${hook}\n\n${format === 'demo' ? 'SonoBuddy: the pocket reference for sonographers. Link in bio.' : APPS.reference.cta}\n\n${APPS.reference.tags}`,
    media: files.map((f) => ({ url: `/social/pack-dec-jan/${f}`, type: 'image' as const })),
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  }));
}
