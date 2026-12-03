// Keep — benefit-led App Store screenshots (6.9", 1320×2868) built from real app captures.
// Run: node benefit.mjs [light|bold] [only-slide-id]   → final-<theme>/01…08.png and _sheet.png
// Each slide pairs one benefit headline with the real screen that delivers it, plus an enlarged
// detail from the same app so the point reads even at search-result size.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { FONT_CSS } from './screens.mjs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1320;
const H = 2868;
const THEME = process.argv[2] === 'bold' ? 'bold' : 'light';
const ONLY = process.argv[3];
const OUT = new URL(`./final-${THEME}/`, import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const shot = (name) => new URL(`../captures/${name}.png`, import.meta.url).href;

/* ---------- Phosphor duotone icons, read from the app's own package (same icons as the app) ---------- */
const DEFS = new URL('../../node_modules/phosphor-react-native/src/defs/', import.meta.url);
const icon = (name, size, color) => {
  const src = readFileSync(new URL(`${name}.tsx`, DEFS), 'utf8');
  // The duotone weight sits between the bold and fill entries: a 20% backdrop plus the outline.
  const block = src.slice(src.indexOf("'duotone'"), src.indexOf("'fill'"));
  const paths = [...block.matchAll(/<Path([\s\S]*?)\/>/g)].map(([, attrs]) => {
    const d = attrs.match(/d="([^"]+)"/)[1];
    return /opacity=\{duotoneOpacity\}/.test(attrs) ? `<path d="${d}" fill="${color}" opacity="0.2"/>` : `<path d="${d}" fill="${color}"/>`;
  });
  return `<svg width="${size}" height="${size}" viewBox="0 0 256 256" style="display:inline-block;flex:none">${paths.join('')}</svg>`;
};

/* ---------- themes ---------- */
const T = {
  light: {
    bg: `radial-gradient(1100px 1000px at 50% 66%, rgba(47,99,238,0.20), rgba(47,99,238,0) 70%),
         radial-gradient(760px 620px at 92% 14%, rgba(255,170,90,0.16), rgba(255,170,90,0) 70%),
         radial-gradient(700px 600px at 0% 40%, rgba(120,160,255,0.14), rgba(120,160,255,0) 70%),
         linear-gradient(180deg, #FFFFFF 0%, #F4F7FD 50%, #E8EEFC 100%)`,
    ink: '#0B1530',
    accent: '#2F63EE',
    sub: '#4A5568',
    pillBg: 'rgba(47,99,238,0.10)',
    pillInk: '#2453D6',
    glow: 'rgba(47,99,238,0.30)',
    phoneShadow: '0 3px 8px rgba(16,24,40,0.10), 0 50px 90px -18px rgba(16,24,40,0.34), 0 110px 180px -40px rgba(47,99,238,0.38)',
    cardShadow: '0 0 0 1px rgba(16,24,40,0.06), 0 4px 10px rgba(16,24,40,0.08), 0 36px 70px -14px rgba(16,24,40,0.30)',
    flame: 'rgba(47,99,238,0.10)',
  },
  bold: {
    bg: `radial-gradient(1000px 900px at 50% 68%, rgba(150,185,255,0.42), rgba(150,185,255,0) 70%),
         radial-gradient(700px 600px at 95% 10%, rgba(255,184,110,0.20), rgba(255,184,110,0) 70%),
         linear-gradient(168deg, #4C7DFF 0%, #2A57E6 42%, #1A3AB8 78%, #122A88 100%)`,
    ink: '#FFFFFF',
    accent: '#CFE0FF',
    sub: 'rgba(255,255,255,0.86)',
    pillBg: 'rgba(255,255,255,0.16)',
    pillInk: '#FFFFFF',
    glow: 'rgba(170,200,255,0.55)',
    phoneShadow: '0 3px 8px rgba(5,10,40,0.25), 0 50px 90px -18px rgba(5,12,50,0.55), 0 110px 180px -40px rgba(5,12,60,0.55)',
    cardShadow: '0 0 0 1px rgba(16,24,40,0.06), 0 4px 10px rgba(5,10,40,0.18), 0 40px 80px -14px rgba(5,10,40,0.50)',
    flame: 'rgba(255,255,255,0.10)',
  },
}[THEME];

/* ---------- pieces ---------- */
// The app icon's flame (design/icon/icon.mjs), as a soft brand mark behind the hero phone.
const FLAME_PATH = 'M300 748 C148 748 52 640 52 500 C52 402 98 330 150 268 C162 332 196 372 238 390 C214 282 256 150 352 40 C368 150 420 214 462 262 C470 228 474 196 470 162 C530 238 552 368 552 500 C552 642 452 748 300 748 Z';
const flameMark = (cx, bottom, height) => {
  const s = height / 708;
  return `<svg style="position:absolute;left:${cx - 300 * s}px;top:${bottom - 748 * s}px;filter:blur(2px)" width="${604 * s}" height="${748 * s}" viewBox="0 0 604 748"><path d="${FLAME_PATH}" fill="${T.flame}"/></svg>`;
};
const glow = (cx, cy, w, h) =>
  `<div style="position:absolute;left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;border-radius:50%;background:${T.glow};filter:blur(120px)"></div>`;

// The eyebrow pill is optional; `size` is the headline's font size (letter spacing follows it).
function textBlock({ eyebrow, ico, line1, line2, sub, size = 128, top = 150 }) {
  const pill = eyebrow
    ? `<div style="display:inline-flex;align-items:center;gap:14px;padding:16px 30px;border-radius:100px;background:${T.pillBg};color:${T.pillInk};font-size:36px;font-weight:700;letter-spacing:-0.2px">
      ${icon(ico, 38, T.pillInk)}<span>${eyebrow}</span></div>`
    : '';
  return `<div style="position:absolute;left:0;top:${top}px;width:${W}px;padding:0 100px;box-sizing:border-box;text-align:center;z-index:40">
    ${pill}
    <div style="margin-top:${eyebrow ? 44 : 0}px;font-size:${size}px;font-weight:800;letter-spacing:${(-size * 0.036).toFixed(1)}px;line-height:1.03;color:${T.ink};white-space:nowrap">
      ${line1}<br><span style="color:${T.accent}">${line2}</span></div>
    <div style="margin:38px auto 0;max-width:1010px;font-size:46px;font-weight:600;line-height:1.32;letter-spacing:-0.4px;color:${T.sub};text-wrap:balance">${sub}</div>
  </div>`;
}

/**
 * The GLP-1s Keep is set up for, by what they contain (store screenshots carry no brand names): the
 * quiz's weekly shots, daily pills and "Something else", which takes any name.
 */
const GLP1S = [
  ['Semaglutide', 'Weekly shot or daily pill', ['Syringe', 'Pill']],
  ['Tirzepatide', 'Weekly shot', ['Syringe']],
  ['Orforglipron', 'Daily pill', ['Pill']],
  ['Something else', 'Type in the GLP-1 you take', ['PencilSimple']],
];
const CHECK = `<svg width="34" height="34" viewBox="0 0 24 24"><path d="M5 12.5l4.3 4.3L19 7" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function medList({ x, y, w, row = 160 }) {
  const rows = GLP1S.map(
    ([name, form, icons], i) => `<div style="display:flex;align-items:center;gap:34px;padding:0 46px;height:${row}px;${i ? 'border-top:2px solid rgba(16,24,40,0.07);' : ''}">
      <div style="width:100px;height:100px;border-radius:30px;background:${T.pillBg};display:flex;align-items:center;justify-content:center;gap:2px;flex:none">${icons.map((n) => icon(n, icons.length > 1 ? 46 : 58, T.pillInk)).join('')}</div>
      <div style="flex:1;min-width:0;text-align:left">
        <div style="font-size:56px;font-weight:800;letter-spacing:-1.4px;line-height:1.08;color:${T.ink}">${name}</div>
        <div style="margin-top:6px;font-size:38px;font-weight:600;letter-spacing:-0.3px;line-height:1.2;color:${T.sub}">${form}</div>
      </div>
      <div style="width:66px;height:66px;border-radius:50%;background:${T.accent};display:flex;align-items:center;justify-content:center;flex:none">${CHECK}</div>
    </div>`
  ).join('');
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;border-radius:48px;background:#fff;box-shadow:${T.cardShadow};z-index:30;overflow:hidden">${rows}</div>`;
}

// iPhone 17 frame around a 440×956pt screen at scale k. The capture is 402×874pt (iPhone 17).
const PT = 440 / 402;
function phone({ name, k, x, y, rotate = 0, z = 10 }) {
  const sw = 440 * k, sh = 956 * k;
  const frame = Math.round(3.6 * k), bezel = Math.round(6.5 * k);
  const ow = sw + 2 * (frame + bezel), oh = sh + 2 * (frame + bezel);
  const r = 58 * k;
  const btn = (side, top, h) =>
    `<div style="position:absolute;${side}:-${Math.round(2.2 * k)}px;top:${top * k}px;width:${Math.round(3 * k)}px;height:${h * k}px;border-radius:${2 * k}px;background:linear-gradient(90deg,#3A3F49,#1A1D23)"></div>`;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${ow}px;height:${oh}px;transform:rotate(${rotate}deg);transform-origin:50% 40%;z-index:${z}">
    ${btn('left', 190, 34)}${btn('left', 250, 64)}${btn('left', 330, 64)}${btn('right', 280, 100)}
    <div style="position:absolute;inset:0;border-radius:${r + frame + bezel}px;background:linear-gradient(145deg,#6A717E 0%,#2A2E36 16%,#121418 48%,#2A2E36 84%,#5D6470 100%);box-shadow:${T.phoneShadow}"></div>
    <div style="position:absolute;left:${frame}px;top:${frame}px;width:${ow - 2 * frame}px;height:${oh - 2 * frame}px;border-radius:${r + bezel}px;background:#040506"></div>
    <div style="position:absolute;left:${frame + bezel}px;top:${frame + bezel}px;width:${sw}px;height:${sh}px;border-radius:${r}px;overflow:hidden;background:#F5F7FB">
      <img src="${shot(name)}" style="position:absolute;left:0;top:0;width:${sw}px;height:${sh + k}px;display:block">
      <div style="position:absolute;top:${12 * k}px;left:50%;transform:translateX(-50%);width:${137 * k}px;height:${40 * k}px;border-radius:${20 * k}px;background:#000"></div>
      <div style="position:absolute;inset:0;background:linear-gradient(118deg,rgba(255,255,255,0.10) 0%,rgba(255,255,255,0) 32%);pointer-events:none"></div>
    </div>
  </div>`;
}

/** Slide position (px) of a capture point on a phone placed at (x, y) with scale k. */
const at = (p, cx, cy) => {
  const off = Math.round(3.6 * p.k) + Math.round(6.5 * p.k);
  return { x: p.x + off + cx * PT * p.k, y: p.y + off + cy * PT * p.k };
};

/**
 * An enlarged piece of a capture (region in capture points) on a rounded card. Placed so its centre
 * sits over the same spot on the phone, then nudged by (dx, dy).
 */
function callout({ name, region, zoom, onPhone, dx = 0, dy = 0, rotate = 0, radius = 30, z = 30, centre: pos }) {
  const s = PT * onPhone.k * zoom;
  const w = region.w * s, h = region.h * s;
  const c = pos ?? at(onPhone, region.x + region.w / 2, region.y + region.h / 2);
  const x = c.x - w / 2 + dx, y = c.y - h / 2 + dy;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${radius}px;overflow:hidden;box-shadow:${T.cardShadow};transform:rotate(${rotate}deg);z-index:${z};background:#fff">
    <img src="${shot(name)}" style="position:absolute;left:${-region.x * s}px;top:${-region.y * s}px;width:${402 * s}px;height:${874 * s}px;display:block"></div>`;
}

function paper({ name, x, y, w, rotate }) {
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:rotate(${rotate}deg);z-index:25;background:#fff;border-radius:14px;box-shadow:${T.cardShadow};overflow:hidden">
    <img src="${shot(name)}" style="width:100%;display:block"></div>`;
}

/* ---------- slides ---------- */
const K = 2.24; // phone scale: a 1010 px wide phone on a 1320 px slide
const PW = 440 * K + 2 * (Math.round(3.6 * K) + Math.round(6.5 * K));
const centre = (shift = 0) => Math.round((W - PW) / 2 + shift);
const PY = 860;

// 1.1.1 order (keep-launch/research/apple-ads-aso.md §7.4): four new slides, then four from 1.1.0.
const slides = {
  '01': () => {
    const p = { name: 'today', k: K, x: centre(), y: PY };
    return (
      flameMark(W / 2, PY + 760, 1500) +
      textBlock({ line1: 'GLP-1', line2: 'Protein Tracker', size: 150, top: 190, sub: 'Shots, protein and strength in one plan.' }) +
      phone(p) +
      callout({ name: 'today', region: { x: 16, y: 140, w: 370, h: 91 }, zoom: 1.12, onPhone: p, dx: -70, dy: -10, rotate: -2 }) +
      callout({ name: 'today', region: { x: 16, y: 516, w: 370, h: 82 }, zoom: 1.12, onPhone: p, dx: 70, dy: 10, rotate: 2 })
    );
  },
  '02': () => {
    // The list hides the capture's status bar, and the slide ends above its Dose card (1.1.0 wording).
    const p = { name: 'meds', k: K, x: centre(), y: 1414 };
    return (
      textBlock({ eyebrow: 'Shot and pill tracker', ico: 'Syringe', line1: 'Works with', line2: 'any GLP-1.', sub: 'Weekly shots or daily pills, with your doses and shot day in one place.' }) +
      medList({ x: 100, y: 860, w: W - 200, row: 172 }) +
      phone(p)
    );
  },
  '03': () => {
    const p = { name: 'strength-plan', k: K, x: centre(-60), y: PY };
    return (
      textBlock({ eyebrow: 'Strength plans', ico: 'Barbell', line1: 'Help protect', line2: 'your muscle.', sub: 'Short strength workouts for home or the gym, and a daily protein goal.' }) +
      phone(p) +
      // Today's protein ring, as a round lens.
      callout({ name: 'today', region: { x: 71, y: 221, w: 261, h: 261 }, zoom: 0.78, onPhone: p, centre: { x: 1035, y: 2560 }, radius: 999 })
    );
  },
  '04': () => {
    const p = { name: 'scan', k: K, x: centre(), y: PY };
    return (
      textBlock({ eyebrow: 'Snap any meal', ico: 'Camera', line1: 'See the protein', line2: 'in any meal.', sub: 'Point your camera at a meal to see its protein, and how close you are to today’s goal.' }) +
      phone(p) +
      callout({ name: 'scan', region: { x: 14, y: 536, w: 374, h: 82 }, zoom: 1.2, onPhone: p }) +
      callout({ name: 'scan', region: { x: 14, y: 619, w: 374, h: 84 }, zoom: 1.12, onPhone: p, dy: 70 })
    );
  },
  '05': () => {
    const p = { name: 'muscle-check', k: K, x: centre(), y: PY };
    return (
      textBlock({ eyebrow: 'Monthly muscle check', ico: 'TrendUp', line1: 'Track strength,', line2: 'not just weight.', sub: 'A 3-minute check of chair stands, push-ups and waist, next to your weight.' }) +
      phone(p) +
      callout({ name: 'muscle-check', region: { x: 16, y: 253, w: 370, h: 262 }, zoom: 1.08, onPhone: p, dx: -30, dy: 40, rotate: -1.5 })
    );
  },
  '06': () => {
    const p = { name: 'gentle', k: K, x: centre(), y: PY };
    return (
      textBlock({ eyebrow: 'Side effects', ico: 'Smiley', line1: 'Get ahead of', line2: 'queasy days.', sub: 'Log how you feel, and get gentle, protein-rich meals for rough days.' }) +
      phone(p) +
      callout({ name: 'meds', region: { x: 16, y: 351, w: 370, h: 233 }, zoom: 1.0, onPhone: p, centre: { x: 640, y: 2330 }, rotate: -1.5 })
    );
  },
  '07': () => {
    const p = { name: 'report', k: 1.62, x: 56, y: 1470, rotate: -2 };
    return (
      textBlock({ eyebrow: 'Doctor visits', ico: 'FileText', line1: 'Walk in', line2: 'prepared.', sub: 'A one-page PDF of your doses, weight, side effects and questions.' }) +
      paper({ name: 'report-page', x: 318, y: 830, w: 940, rotate: 2.5 }) +
      phone({ ...p, z: 30 })
    );
  },
  '08': () => {
    const p = { name: 'progress', k: K, x: centre(), y: PY };
    return (
      textBlock({ eyebrow: 'Progress', ico: 'ChartBar', line1: 'Every win,', line2: 'in one place.', sub: 'Weight, strength, streaks and your weekly Muscle Guard score.' }) +
      phone(p) +
      callout({ name: 'progress', region: { x: 16, y: 543, w: 370, h: 139 }, zoom: 1.14, onPhone: p, dy: 20 })
    );
  },
};

function render(id, body) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${FONT_CSS}\n
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
  .c{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:Inter;background:${T.bg}}
  </style></head><body><div class="c">${body}</div></body></html>`;
  const file = `${OUT}${id}.png`;
  writeFileSync(file.replace(/\.png$/, '.html'), html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1',
    `--window-size=${W},${H}`, '--virtual-time-budget=4000', `--screenshot=${file}`, `file://${file.replace(/\.png$/, '.html')}`], { stdio: 'ignore' });
  console.log('rendered', THEME, id);
}

const ids = Object.keys(slides).filter((id) => !ONLY || ONLY === id);
for (const id of ids) render(id, slides[id]());

// Contact sheet, as the slides sit side by side on the store.
const all = Object.keys(slides);
const w = 330, h = 717, gap = 16;
const comps = [];
for (let i = 0; i < all.length; i++) comps.push({ input: await sharp(`${OUT}${all[i]}.png`).resize(w, h).png().toBuffer(), left: i * (w + gap), top: 0 });
await sharp({ create: { width: all.length * (w + gap) - gap, height: h, channels: 3, background: '#FFFFFF' } }).composite(comps).png().toFile(`${OUT}_sheet.png`);
console.log('sheet', OUT);
