#!/usr/bin/env node
/**
 * Writes store.config.json (the file `eas metadata:push` sends to App Store Connect) from
 * STORE_LISTING.md, so the listing text lives in one place. Checks Apple's limits and the
 * house copy rules first, and writes nothing if a field breaks one.
 *
 *   node scripts/store-config.mjs        # then: eas metadata:push --non-interactive
 *
 * Settings that aren't text (categories, age rating answers, release type) live in BASE below.
 * EAS requires the App Review contact (name, email, phone). The script carries it over from the
 * existing store.config.json, which is gitignored so the phone number stays out of the repo;
 * `eas metadata:pull` fills it in on a fresh checkout.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const listing = readFileSync(`${root}STORE_LISTING.md`, 'utf8');

/** The first fenced block after a heading line. */
function blockAfter(heading) {
  const at = listing.indexOf(heading);
  if (at < 0) throw new Error(`Heading not found: ${heading}`);
  const m = listing.slice(at).match(/```\n([\s\S]*?)\n```/);
  if (!m) throw new Error(`No code block after: ${heading}`);
  return m[1];
}

/** The backticked value in a table row, e.g. | Name (2–30 chars) | `Keep` (4) |. */
function tableValue(label) {
  const m = listing.match(new RegExp(`^\\| ${label}[^|]*\\| \`([^\`]+)\``, 'm'));
  if (!m) throw new Error(`Table row not found: ${label}`);
  return m[1];
}

// The 1.1.1 set: eight slides (STORE_LISTING.md section 2). 1.1.0 left out its slide 05, which showed
// a suggested injection site; in 1.1.1, 05 is the muscle check.
const SLIDES = [1, 2, 3, 4, 5, 6, 7, 8];
const shots = (dir) => SLIDES.map((n) => `${dir}${String(n).padStart(2, '0')}.png`);

const info = {
  title: tableValue('Name'),
  subtitle: tableValue('Subtitle'),
  promoText: blockAfter('### Promotional text'),
  keywords: blockAfter('### Keywords').split(','),
  description: blockAfter('### Description'),
  supportUrl: 'https://keep-scan.shipfastvc.workers.dev/support',
  privacyPolicyUrl: 'https://keep-scan.shipfastvc.workers.dev/privacy',
  // What's New. 1.1.0 had none: it was the first release, and Apple refuses What's New on a first version.
  releaseNotes: blockAfter("### What's New (1.1.1)"),
  screenshots: {
    APP_IPHONE_67: shots('store-screenshots/'), // the 6.9" slot, 1320×2868
    APP_IPHONE_65: shots('store-screenshots/6.5-inch/'), // 1284×2778
  },
};
const notes = blockAfter('use this 1.1 text');

const BASE = {
  version: '1.1.1',
  copyright: tableValue('Copyright'),
  release: { automaticRelease: true },
  categories: ['HEALTH_AND_FITNESS', 'FOOD_AND_DRINK'],
  // Answers from STORE_LISTING.md section 8 (13+).
  advisory: {
    ageRatingOverride: 'NONE',
    alcoholTobaccoOrDrugUseOrReferences: 'NONE',
    contests: 'NONE',
    gambling: false,
    gamblingSimulated: 'NONE',
    horrorOrFearThemes: 'NONE',
    kidsAgeBand: null,
    koreaAgeRatingOverride: 'NONE',
    lootBox: false,
    matureOrSuggestiveThemes: 'NONE',
    medicalOrTreatmentInformation: 'INFREQUENT_OR_MILD',
    profanityOrCrudeHumor: 'NONE',
    sexualContentGraphicAndNudity: 'NONE',
    sexualContentOrNudity: 'NONE',
    unrestrictedWebAccess: false,
    violenceCartoonOrFantasy: 'NONE',
    violenceRealistic: 'NONE',
    violenceRealisticProlongedGraphicOrSadistic: 'NONE',
    advertising: false,
    ageAssurance: false,
    ageRatingOverrideV2: 'NONE',
    developerAgeRatingInfoUrl: null,
    gunsOrOtherWeapons: 'NONE',
    healthOrWellnessTopics: true,
    messagingAndChat: false,
    parentalControls: false,
    userGeneratedContent: false,
  },
};

// Apple's limits and the house rules.
const problems = [];
const max = (name, text, n) => text.length > n && problems.push(`${name}: ${text.length} characters (max ${n})`);
max('Name', info.title, 30);
max('Subtitle', info.subtitle, 30);
max('Promotional text', info.promoText, 170);
max('Description', info.description, 4000);
max("What's New", info.releaseNotes, 4000);
max('Review notes', notes, 4000);
const kwBytes = Buffer.byteLength(info.keywords.join(','));
if (kwBytes > 100) problems.push(`Keywords: ${kwBytes} bytes (max 100)`);
for (const k of info.keywords) if (k.trim().length <= 2 || k !== k.trim()) problems.push(`Keyword "${k}": too short or has spaces`);
for (const [name, text] of Object.entries({ ...info, notes })) {
  if (typeof text === 'string' && text.includes('—')) problems.push(`${name}: contains an em dash`);
}
for (const p of [...info.screenshots.APP_IPHONE_67, ...info.screenshots.APP_IPHONE_65]) {
  if (!existsSync(`${root}${p}`)) problems.push(`Missing screenshot ${p}`);
}
const previous = existsSync(`${root}store.config.json`) ? JSON.parse(readFileSync(`${root}store.config.json`, 'utf8')) : null;
const { firstName, lastName, email, phone } = previous?.apple?.review ?? {};
if (!firstName || !lastName || !email || !phone) {
  problems.push('App Review contact missing: run `eas metadata:pull --non-interactive` first, then this script again');
}
if (problems.length) {
  console.error(`Not written:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

// Keep needs an account, so App Review needs a demo login. "Sign-in required" and the demo email and
// password are set by hand in App Store Connect (Apple only takes the flag with the password), so they
// are left out here and a push never changes them.
const review = { firstName, lastName, email, phone, notes };
const config = { configVersion: 0, apple: { ...BASE, info: { 'en-US': info }, review } };
writeFileSync(`${root}store.config.json`, `${JSON.stringify(config, null, 2)}\n`);
console.log(
  `store.config.json written: name ${info.title.length}, subtitle ${info.subtitle.length}, promo ${info.promoText.length}, ` +
    `keywords ${kwBytes} bytes, description ${info.description.length}, what's new ${info.releaseNotes.length}, review notes ${notes.length}, ${info.screenshots.APP_IPHONE_67.length + info.screenshots.APP_IPHONE_65.length} screenshots`
);
