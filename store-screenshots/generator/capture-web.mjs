// Takes app captures from the web preview when no iOS simulator is at hand (how today.png, scan.png,
// muscle-check.png, report.png and report-page.png were made for 1.1.1). The page is laid out like an iPhone 17 (402×874 pt at 3x, iPhone
// safe areas, iOS 26 switches), with the sample user from the other captures and the clock at
// Sunday 4 Oct 2026, 4:30 pm. The 9:41 status bar is composited from statusbar.png, which was cut
// from the simulator captures.
//
// Needs the web preview running with EXPO_PUBLIC_DESIGN_CAPTURE=1 in .env:
//   npx expo start --web --port 8099
// Run: node capture-web.mjs [today|scan|muscle-check|report ...]   → ../captures/<name>.png
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import sharp from 'sharp';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ORIGIN = process.env.KEEP_WEB ?? 'http://localhost:8099';
const OUT = new URL('../captures/', import.meta.url).pathname;
const STATUS_BAR = new URL('./statusbar.png', import.meta.url).pathname;
const ONLY = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });

/* ---------- the sample user (built in the page, so times are local) ---------- */
function buildSeed(D) {
  const at = (m, d, h = 12, mi = 0) => new D(2026, m - 1, d, h, mi).getTime();
  const key = (t) => {
    const x = new D(t);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  };
  let seq = 0;
  const id = () => `cap-${++seq}`;
  const mealsByDate = {};
  const add = (t, name, proteinG, calories, source) => {
    (mealsByDate[key(t)] ??= []).push({ id: id(), name, proteinG, calories, at: t, source });
  };
  const menus = [
    [['Greek yogurt + whey', 34, 290, 'saved'], ['Chicken salad wrap', 38, 480, 'scan'], ['Salmon, rice and greens', 40, 560, 'scan']],
    [['Greek yogurt + whey', 34, 290, 'saved'], ['Tuna on rye', 32, 410, 'manual'], ['Turkey chili', 42, 520, 'scan']],
    [['Protein oats', 30, 380, 'manual'], ['Chicken poke bowl', 32, 520, 'scan'], ['Steak and veg', 46, 540, 'scan']],
  ];
  // History from Sun 9 Aug. The 15 days before today all reach the 106 g goal; Fri 18 Sep doesn't.
  for (let n = 1; n <= 56; n++) {
    const day = new D(2026, 9, 4 - n);
    const hit = n <= 15 || (n > 16 && n % 4 !== 0);
    const menu = menus[n % 3];
    (hit ? menu : menu.slice(0, 2)).forEach(([name, p, c, src], i) =>
      add(new D(day.getFullYear(), day.getMonth(), day.getDate(), [8, 13, 19][i], [5, 10, 30][i]).getTime(), name, p, c, src)
    );
  }
  add(at(10, 4, 8, 5), 'Greek yogurt + whey', 34, 290, 'saved');
  add(at(10, 4, 12, 40), 'Chicken poke bowl', 32, 520, 'scan');
  add(at(10, 4, 15, 20), 'Cottage cheese + berries', 18, 210, 'manual');

  // Weekly Sunday shots: 2.5 mg for four weeks, then 5 mg from 6 Sep. Today's went in the belly, left.
  const shotDays = [[8, 9], [8, 16], [8, 23], [8, 30], [9, 6], [9, 13], [9, 20], [9, 27], [10, 4]];
  const sites = ['belly-r', 'thigh-l', 'thigh-r', 'arm-l', 'arm-r', 'belly-r', 'thigh-l', 'thigh-r', 'belly-l'];
  const doseLogs = shotDays.map(([m, d], i) => ({ id: id(), at: at(m, d, 9, 10), doseMg: i < 4 ? 2.5 : 5, site: sites[i] }));
  const sideEffects = [
    { id: id(), at: at(8, 10, 19), symptoms: { nausea: 2 } },
    { id: id(), at: at(8, 11, 19), symptoms: { nausea: 1 } },
    { id: id(), at: at(9, 7, 19), symptoms: { nausea: 1 } },
    { id: id(), at: at(9, 28, 19), symptoms: { nausea: 1 } },
    { id: id(), at: at(9, 30, 19), symptoms: {} },
    { id: id(), at: at(10, 1, 19), symptoms: {} },
    { id: id(), at: at(10, 3, 19), symptoms: {} },
  ];

  // Home workouts on Tuesdays and Fridays (some Thursdays too): 2 this week, last one A, so today offers B.
  const liftDays = [];
  for (let n = 56; n >= 1; n--) {
    const day = new D(2026, 9, 4 - n);
    const wd = day.getDay();
    if (wd === 2 || wd === 5 || (wd === 4 && n % 14 === 10)) liftDays.push(day);
  }
  const sessions = liftDays.map((day, i) => ({
    id: id(),
    at: new D(day.getFullYear(), day.getMonth(), day.getDate(), 18, 15).getTime(),
    where: 'home',
    level: 2,
    workout: (liftDays.length - 1 - i) % 2 === 0 ? 'A' : 'B',
    minutes: 25,
    sets: 18,
    moves: 6,
  }));
  const liftDates = Object.fromEntries(sessions.map((s) => [key(s.at), true]));
  const weighIns = [205.2, 203.4, 201.6, 200.1, 198.4, 196.8, 195.0, 193.2, 191.6].map((w, i) => ({
    at: at(shotDays[i][0], shotDays[i][1], 7, 30),
    weightLb: w,
  }));

  return {
    // 106 g protein and 1,600 kcal a day, as in the simulator captures.
    profile: {
      med: 'Tirzepatide',
      shotDay: 6,
      weightLb: 191.6,
      unit: 'lb',
      train: '1-2 times a week',
      goal: '',
      onboarded: true,
      doseMg: 5,
      sex: 'female',
      ageBand: '40–49',
      heightIn: 66,
      goalLb: 165,
      trainWhere: 'home',
      hardest: [],
      medForm: 'shot',
      pillTime: null,
      heardFrom: 'skipped',
      heardFromOther: null,
    },
    mealsByDate,
    liftDates,
    weighIns,
    doseLogs,
    sideEffects,
    skippedShots: [],
    strengthPlan: { where: 'home', level: 2 },
    sessions,
    muscleChecks: [
      { id: id(), at: at(8, 16, 10), chairStands: 12, pushups: 3, pushupStyle: 'knees', waistIn: 42 },
      { id: id(), at: at(9, 13, 10), chairStands: 15, pushups: 6, pushupStyle: 'knees', waistIn: 40.5 },
    ],
    myFoods: [{ id: 'cap-food-1', name: 'Greek yogurt + whey', proteinG: 34, calories: 290, carbsG: 22, uses: 14, lastAt: at(10, 4, 8, 5) }],
    reportQuestions: ['Should I stay on 5 mg for another month?', 'Is a protein shake every day okay for me?'],
    waterByDate: {},
    maintenance: null,
    entitled: true,
    aiConsent: true,
    remindersOn: false,
    trialEndsAt: null,
    reviewAskedAt: null,
    accountId: null,
  };
}

// iOS 26 switch: a 63×28 pt track with a 37×24 pt white thumb (measured from scan.png's simulator
// capture). The web's own switch is smaller, which would also move the scan sheet down 9 pt.
const IOS_CSS = `
div:has(> input[role="switch"]) { height: 28px !important; width: 63px !important; }
div:has(> input[role="switch"]) > div:nth-child(1) { height: 28px !important; border-radius: 14px !important; }
div:has(> input[role="switch"]) > div:nth-child(2) { height: 24px !important; width: 37px !important; margin: 2px !important;
  border-radius: 12px !important; background-color: #FFFFFF !important; box-shadow: 0 0.5px 2px rgba(0,0,0,0.12) !important; }
div:has(> input[role="switch"]:checked) > div:nth-child(2) { margin-inline-start: -39px !important; }
`;

const PAGE_SETUP = `(() => {
  if (location.origin !== ${JSON.stringify(ORIGIN)}) return;
  const RealDate = Date;
  const offset = new RealDate(2026, 9, 4, 16, 30, 0).getTime() - RealDate.now();
  function FakeDate(...a) {
    if (!new.target) return new RealDate(RealDate.now() + offset).toString();
    return a.length === 0 ? new RealDate(RealDate.now() + offset) : new RealDate(...a);
  }
  FakeDate.prototype = RealDate.prototype;
  FakeDate.now = () => RealDate.now() + offset;
  FakeDate.parse = RealDate.parse;
  FakeDate.UTC = RealDate.UTC;
  globalThis.Date = FakeDate;
  ${buildSeed.toString()}
  localStorage.setItem('keep-store', JSON.stringify({ state: buildSeed(RealDate), version: 0 }));
  document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = ${JSON.stringify(IOS_CSS)};
    document.head.appendChild(st);
  });
})();`;

/* ---------- a small DevTools client ---------- */
const profileDir = `${tmpdir()}/keep-capture-web-${process.pid}`;
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], {
  stdio: ['ignore', 'ignore', 'pipe'],
});
const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  chrome.stderr.on('data', (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolve(m[1]);
  });
  setTimeout(() => reject(new Error('Chrome gave no DevTools address')), 20000);
});
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const pending = new Map();
const listeners = new Set();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(`${msg.error.message} ${msg.error.data ?? ''}`));
    else resolve(msg.result);
  } else if (msg.method) for (const l of listeners) l(msg);
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable');
await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 402, height: 874, deviceScaleFactor: 3, mobile: true });
await S('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, topMax: 62, bottom: 34, bottomMax: 34, left: 0, leftMax: 0, right: 0, rightMax: 0 } });
await S('Emulation.setTimezoneOverride', { timezoneId: 'America/New_York' });
await S('Emulation.setLocaleOverride', { locale: 'en-US' });
await S('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_SETUP });

async function load(url) {
  const loaded = new Promise((r) => {
    const l = (m) => {
      if (m.method === 'Page.loadEventFired' && m.sessionId === sessionId) {
        listeners.delete(l);
        r();
      }
    };
    listeners.add(l);
  });
  await S('Page.navigate', { url });
  await loaded;
}
const evaluate = async (expression) => (await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
async function waitForText(text, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await evaluate(`!!document.body && document.body.innerText.includes(${JSON.stringify(text)})`)) return;
    await sleep(300);
  }
  throw new Error(`timed out waiting for "${text}"`);
}
async function tap(text) {
  const where = `(() => {
    const el = [...document.querySelectorAll('div,span')].filter((e) => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(text)} && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).at(-1);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 100) el.scrollIntoView({ block: 'center' });
    return true;
  })()`;
  if (!(await evaluate(where))) throw new Error(`nothing on screen says "${text}"`);
  await sleep(500);
  const p = await evaluate(`(() => {
    const el = [...document.querySelectorAll('div,span')].filter((e) => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(text)} && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).at(-1);
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await S('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
  }
}
/** Screenshot with the 9:41 status bar: dark glyphs on light screens, white over photos. */
async function capture(name, statusBar) {
  await evaluate('document.fonts.ready.then(() => true)');
  await sleep(1500);
  const { data } = await S('Page.captureScreenshot', { format: 'png' });
  const { data: mask, info } = await sharp(STATUS_BAR).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const ink = statusBar === 'light' ? 255 : 0;
  for (let i = 0; i < mask.length; i += 4) mask[i] = mask[i + 1] = mask[i + 2] = ink;
  const bar = await sharp(mask, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  await sharp(Buffer.from(data, 'base64')).composite([{ input: bar, left: 0, top: 0 }]).removeAlpha().png().toFile(`${OUT}${name}.png`);
  console.log('captured', name);
}

const jobs = {
  today: async () => {
    await load(`${ORIGIN}/`);
    await waitForText('Protein goal');
    await capture('today', 'dark');
  },
  scan: async () => {
    // ?scan=result opens the scanner on its sample result (lib/designCapture).
    await load(`${ORIGIN}/?scan=result`);
    await waitForText('Protein goal');
    await tap('Scan');
    await waitForText('Goal hit');
    await capture('scan', 'light');
  },
  'muscle-check': async () => {
    await load(`${ORIGIN}/`);
    await waitForText('Protein goal');
    await tap('Progress');
    await waitForText('Chair stands in 30 seconds');
    await tap('Chair stands in 30 seconds');
    await waitForText('Share this month');
    await capture('muscle-check', 'dark');
  },
  // The report screen, then the PDF page itself: the web build writes the report into a new tab,
  // which is caught here and rendered at US Letter size (816×1056 pt at 2x).
  report: async () => {
    await load(`${ORIGIN}/`);
    await waitForText('Protein goal');
    await tap('Meds');
    await waitForText('Doctor visit report');
    await tap('Doctor visit report');
    await waitForText('Get ready for your visit');
    await capture('report', 'dark');
    await evaluate(`(() => { window.open = () => ({ document: { write: (h) => { window.__report = h; }, close: () => {} } }); return true; })()`);
    await tap('Create PDF');
    const t0 = Date.now();
    let html = null;
    while (!html && Date.now() - t0 < 15000) {
      html = await evaluate('window.__report ?? null');
      if (!html) await sleep(300);
    }
    if (!html) throw new Error('the report never opened');
    // Page one as printed: a Letter page (816×1056 CSS px) in print media, with the report's own
    // @page margin of 36 px put on the body, since a screen render ignores @page.
    const { targetId: pageTarget } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId: pageSession } = await send('Target.attachToTarget', { targetId: pageTarget, flatten: true });
    const P = (m, p) => send(m, p, pageSession);
    await P('Page.enable');
    await P('Emulation.setDeviceMetricsOverride', { width: 816, height: 1056, deviceScaleFactor: 2, mobile: false });
    await P('Emulation.setEmulatedMedia', { media: 'print' });
    const { frameTree } = await P('Page.getFrameTree');
    await P('Page.setDocumentContent', { frameId: frameTree.frame.id, html: html.replace('</style>', 'html { background: #fff; } body { margin: 36px !important; }</style>') });
    await P('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true });
    await sleep(800);
    const { data: page } = await P('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 816, height: 1056, scale: 1 } });
    writeFileSync(`${OUT}report-page.png`, Buffer.from(page, 'base64'));
    await send('Target.closeTarget', { targetId: pageTarget });
    console.log('captured report-page');
  },
};

try {
  for (const [name, job] of Object.entries(jobs)) if (!ONLY.length || ONLY.includes(name)) await job();
} catch (e) {
  console.error('capture failed:', e.message);
  process.exitCode = 1;
} finally {
  ws.close();
  chrome.kill();
  await sleep(500);
  rmSync(profileDir, { recursive: true, force: true });
}
