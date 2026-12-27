// Draws the Notes cards (lib/social/packs/janNotes.ts) in two sizes and makes
// the Instagram size of the older cards. Run: npx tsx scripts/social/notes.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { JAN_NOTES, noteSlug } = require('../../lib/social/packs/janNotes');
const OUT = path.join(__dirname, '../../public/social');
const BRAND = {
  reference: ['Sono<b style="color:#0EA5E9">Buddy</b>', 'sonobuddy.com'],
  prep: ['Sono<b style="color:#059669">Buddy Registry Prep</b>', 'link in bio'],
  ai: ['Sono<b style="color:#7C3AED">Buddy AI</b>', 'sonobuddyai.com'],
};
const html = (c, tall) => `<style>*{margin:0;box-sizing:border-box}
body{width:1080px;height:${tall ? 1920 : 1350}px;background:#FBF8EF;font-family:Inter;color:#1d1d1f;position:relative;-webkit-font-smoothing:antialiased}
.m{font-family:"JetBrains Mono","DejaVu Sans Mono",monospace}
.top{position:absolute;left:62px;right:80px;top:${tall ? 168 : 62}px;display:flex;justify-content:space-between;align-items:center;font-size:36px;font-weight:600;color:#D9A11E;letter-spacing:-.8px}
.top .m{font-size:24px;font-weight:400;color:#a3a29c;letter-spacing:1px}
.d{position:absolute;top:${tall ? 275 : 152}px;width:100%;text-align:center;font-size:25px;color:#9b9a94}
.b{position:absolute;left:80px;right:80px;top:${tall ? 338 : 212}px}
h1{font-size:${tall ? 64 : 74}px;line-height:1.1;font-weight:800;letter-spacing:-3px;color:#0F172A;text-wrap:balance}
li{list-style:none;display:flex;font-size:${tall ? 35 : 43}px;font-weight:500;letter-spacing:-.6px;line-height:1.3;margin-top:${tall ? 42 : 54}px}
ul{padding:0;margin-top:${tall ? 62 : 68}px}li i{width:18px;height:3px;background:#b4b3ad;margin:${tall ? 22 : 27}px 28px 0 0;flex:none}
.f{position:absolute;left:80px;right:80px;bottom:${tall ? 100 : 62}px;display:flex;justify-content:space-between;align-items:center;font-size:${tall ? 54 : 48}px;font-weight:800;letter-spacing:-2.5px;color:#0F172A}
.f b{font-weight:800}.f .m{font-size:24px;font-weight:400;letter-spacing:0;color:#6b6a65}</style>
<div class=top><span>‹ Notes</span><span class=m>No. ${c.n}</span></div><div class=d>${c.time}</div>
<div class=b><h1>${c.title}</h1><ul>${c.lines.map((l) => `<li><i></i><span>${l}</span></li>`).join('')}</ul></div>
<div class=f><span>${BRAND[c.app][0]}</span><span class=m>${BRAND[c.app][1]}</span></div>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const c of JAN_NOTES) for (const tall of [true, false]) {
    await page.setViewportSize({ width: 1080, height: tall ? 1920 : 1350 });
    await page.setContent(html(c, tall));
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.evaluate(() => document.querySelector('.f').getBoundingClientRect().top - document.querySelector('.b').getBoundingClientRect().bottom);
    if (gap < 40) throw new Error(`${c.title}: text reaches the footer (${gap}px)`);
    await page.screenshot({ path: tall ? `${OUT}/${noteSlug(c)}.jpg` : `${OUT}/notes-ig/${noteSlug(c)}.jpg`, type: 'jpeg', quality: 92 });
  }
  // Older cards: keep the text (rows 120-1270) and the footer (rows 1700-1900) for a 4:5 card.
  await page.setViewportSize({ width: 1080, height: 1350 });
  for (const f of fs.readdirSync(OUT).filter((x) => /^notes-\d+-.*\.png$/.test(x))) {
    const src = `data:image/png;base64,${fs.readFileSync(`${OUT}/${f}`).toString('base64')}`;
    await page.setContent(`<style>*{margin:0}div{width:1080px;background:url(${src})}</style><div style="height:1150px;background-position:0 -120px"></div><div style="height:200px;background-position:0 -1700px"></div>`);
    await page.waitForTimeout(80);
    await page.screenshot({ path: `${OUT}/notes-ig/${f.replace('.png', '.jpg')}`, type: 'jpeg', quality: 92 });
  }
  await browser.close();
})();
