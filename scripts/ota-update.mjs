#!/usr/bin/env node
/**
 * Over-the-air updates for the App Store builds (EAS Update, channel "production").
 *
 * `eas update` bundles the JavaScript on this Mac, and eas.json's build `env` doesn't apply to it,
 * so a plain `eas update` would ship this Mac's .env (development values) or nothing at all to
 * every user. This passes the production profile's EXPO_PUBLIC_* values explicitly, turns .env
 * loading off, and blanks the dev-only switches.
 *
 *   node scripts/ota-update.mjs --check              bundle for iOS with production values, no upload
 *   node scripts/ota-update.mjs "Fix the goal slider" publish to the production channel (asks first)
 *
 * Updates only reach builds whose app version matches app.json's `version` (runtimeVersion policy
 * "appVersion"). JavaScript-only changes can go out this way; new native modules, permissions or
 * app.json plugin changes need a normal build and review.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';

const root = new URL('..', import.meta.url).pathname;
const eas = JSON.parse(readFileSync(join(root, 'eas.json'), 'utf8'));
const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
const prod = eas.build.production;
if (prod.channel !== 'production') throw new Error('eas.json build.production.channel must be "production"');

const env = {
  ...process.env,
  ...prod.env,
  // Never let a development .env leak into what users run.
  EXPO_NO_DOTENV: '1',
  EXPO_PUBLIC_DESIGN_CAPTURE: '',
  EXPO_PUBLIC_POSTHOG_KEY: prod.env.EXPO_PUBLIC_POSTHOG_KEY ?? '',
  NODE_ENV: 'production',
};
const missing = Object.entries(prod.env).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) throw new Error(`empty production values in eas.json: ${missing.join(', ')}`);

const args = process.argv.slice(2);
console.log(`Keep ${app.version} · runtime "${app.runtimeVersion?.policy}" · channel production`);
console.log(`Production values: ${Object.keys(prod.env).join(', ')}`);

if (args[0] === '--check') {
  const out = mkdtempSync(join(tmpdir(), 'keep-ota-'));
  try {
    execFileSync('npx', ['expo', 'export', '--platform', 'ios', '--output-dir', out], { cwd: root, env, stdio: 'inherit' });
    const files = [];
    const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))));
    walk(out);
    const bundle = files.find((f) => /\.(hbc|js)$/.test(f) && f.includes('_expo'));
    if (!bundle) throw new Error('no iOS bundle in the export');
    const text = readFileSync(bundle).toString('latin1');
    const host = new URL(prod.env.EXPO_PUBLIC_SUPABASE_URL).host;
    console.log(`\nBundle ${Math.round(statSync(bundle).size / 1024)} KB · production Supabase host inlined: ${text.includes(host) ? 'yes' : 'NO'}`);
    if (!text.includes(host)) process.exitCode = 1;
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
} else {
  const message = args.filter((a) => a !== '--yes').join(' ').trim();
  if (!message) throw new Error('give the update a message, e.g. node scripts/ota-update.mjs "Fix the goal slider"');
  if (!args.includes('--yes')) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question(`Publish "${message}" to everyone on Keep ${app.version}? (y/N) `);
    rl.close();
    if (answer.trim().toLowerCase() !== 'y') process.exit(0);
  }
  execFileSync('eas', ['update', '--channel', 'production', '--environment', 'production', '--platform', 'ios', '--message', message, '--non-interactive'], {
    cwd: root,
    env,
    stdio: 'inherit',
  });
}
