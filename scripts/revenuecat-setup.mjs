#!/usr/bin/env node
/**
 * Sets up Keep Pro's plans in RevenueCat through its REST API v2. Safe to re-run: it only adds
 * what is missing and never changes which offering is current or starts an experiment.
 *
 *   node scripts/revenuecat-setup.mjs                # dry run: shows what would change
 *   node scripts/revenuecat-setup.mjs --apply        # makes the changes
 *   node scripts/revenuecat-setup.mjs --trial-test   # also the trial-length test (dry run; add --apply)
 *
 * Needs a RevenueCat v2 secret key with "Project configuration: read & write". It is read from the
 * macOS Keychain item "Keep RevenueCat API v2" (or RC_SECRET_KEY) and never printed.
 *
 * What it adds:
 *   - product keep_pro_monthly on the App Store app, unlocking "pro"
 *   - a Monthly package ($rc_monthly) in the "default" offering
 *   - with --trial-test: product keep_pro_yearly_7d, and an offering "trial_7d" (Yearly with the
 *     7-day trial, Monthly, Weekly). Leave it out until keep_pro_yearly_7d exists in App Store
 *     Connect: a product that is only in a test offering can't be found by App Review.
 *
 * The App Store products themselves are created in App Store Connect (see STORE_LISTING.md §4).
 */
import { execFileSync } from 'node:child_process';

const APPLY = process.argv.includes('--apply');
const TRIAL_TEST = process.argv.includes('--trial-test');
const API = 'https://api.revenuecat.com/v2';
const ENTITLEMENT = 'pro';
const NEW_PRODUCTS = [
  { store_identifier: 'keep_pro_monthly', display_name: 'Keep Pro Monthly' },
  ...(TRIAL_TEST ? [{ store_identifier: 'keep_pro_yearly_7d', display_name: 'Keep Pro Yearly (7-day trial)' }] : []),
];
const TEST_OFFERING = { lookup_key: 'trial_7d', display_name: 'Yearly with a 7-day trial (trial-length test)' };
const TEST_PACKAGES = [
  { lookup_key: '$rc_annual', display_name: 'Yearly', product: 'keep_pro_yearly_7d' },
  { lookup_key: '$rc_monthly', display_name: 'Monthly', product: 'keep_pro_monthly' },
  { lookup_key: '$rc_weekly', display_name: 'Weekly', product: 'keep_pro_weekly' },
];

function secretKey() {
  if (process.env.RC_SECRET_KEY) return process.env.RC_SECRET_KEY.trim();
  try {
    return execFileSync('security', ['find-generic-password', '-s', 'Keep RevenueCat API v2', '-w'], { encoding: 'utf8' }).trim();
  } catch {
    console.error(
      'No RevenueCat key found. Create a v2 secret key (Project configuration: read & write), then save it with:\n' +
        '  security add-generic-password -a "$USER" -s "Keep RevenueCat API v2" -w'
    );
    process.exit(1);
  }
}
const KEY = secretKey();
if (!KEY.startsWith('sk_')) {
  console.error('That key is a public SDK key (appl_…), which can only read. Create a secret v2 key (it starts with sk_) and save that instead.');
  process.exit(1);
}

async function rc(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text.slice(0, 200) };
  }
  if (!res.ok) throw new Error(`${method} ${path} failed (${res.status}): ${data.message ?? 'no message'}`);
  return data;
}

/** Follows v2 pagination (`next_page`) and returns every item. */
async function list(path) {
  const items = [];
  let next = path;
  while (next) {
    const page = await rc('GET', next);
    items.push(...(page.items ?? []));
    next = page.next_page ? page.next_page.replace(/^https:\/\/api\.revenuecat\.com/, '').replace(/^\/v2/, '') : null;
  }
  return items;
}

const changes = [];
const note = (msg) => console.log(`  ${msg}`);
async function change(desc, fn) {
  changes.push(desc);
  if (!APPLY) {
    note(`would ${desc}`);
    return null;
  }
  const out = await fn();
  note(`done: ${desc}`);
  return out;
}

// 1. Find the project and App Store app that already sell keep_pro_yearly.
const projects = await list('/projects');
let project = null;
let products = [];
for (const p of projects) {
  const ps = await list(`/projects/${p.id}/products?limit=100`);
  if (ps.some((x) => x.store_identifier === 'keep_pro_yearly')) {
    project = p;
    products = ps;
    break;
  }
}
if (!project) throw new Error('No RevenueCat project has a keep_pro_yearly product. Check the key belongs to the Keep project.');
const P = `/projects/${project.id}`;
const appId = products.find((x) => x.store_identifier === 'keep_pro_yearly').app_id;
console.log(`Project: ${project.name} (${project.id}), App Store app ${appId}${APPLY ? '' : ' · dry run'}`);

// 2. Products.
console.log('Products');
const byStoreId = new Map(products.map((x) => [x.store_identifier, x]));
for (const np of NEW_PRODUCTS) {
  if (byStoreId.has(np.store_identifier)) {
    note(`${np.store_identifier} already exists`);
    continue;
  }
  const created = await change(`create product ${np.store_identifier}`, () =>
    rc('POST', `${P}/products`, { store_identifier: np.store_identifier, app_id: appId, type: 'subscription', display_name: np.display_name })
  );
  if (created) byStoreId.set(np.store_identifier, created);
}

// 3. Entitlement "pro" unlocks both new products.
console.log(`Entitlement "${ENTITLEMENT}"`);
const entitlement = (await list(`${P}/entitlements`)).find((e) => e.lookup_key === ENTITLEMENT);
if (!entitlement) throw new Error(`No "${ENTITLEMENT}" entitlement in ${project.name}.`);
const entitled = new Set((await list(`${P}/entitlements/${entitlement.id}/products`)).map((x) => x.id));
const toAttach = NEW_PRODUCTS.map((np) => byStoreId.get(np.store_identifier)).filter((x) => x && !entitled.has(x.id));
const pending = NEW_PRODUCTS.filter((np) => !byStoreId.get(np.store_identifier)).map((np) => np.store_identifier);
if (toAttach.length || pending.length) {
  await change(`attach ${[...toAttach.map((x) => x.store_identifier), ...pending].join(' and ')} to "${ENTITLEMENT}"`, () =>
    rc('POST', `${P}/entitlements/${entitlement.id}/actions/attach_products`, { product_ids: toAttach.map((x) => x.id) })
  );
} else {
  note('the new products already unlock it');
}

// 4. Packages: make sure an offering has each package with the right product.
async function ensurePackages(offering, wanted) {
  const packages = offering ? await list(`${P}/offerings/${offering.id}/packages`) : [];
  for (const [i, w] of wanted.entries()) {
    let pkg = packages.find((x) => x.lookup_key === w.lookup_key);
    const product = byStoreId.get(w.product);
    if (pkg) {
      const attached = await list(`${P}/packages/${pkg.id}/products`);
      const ids = attached.map((a) => a.product?.id ?? a.id);
      if (product && ids.includes(product.id)) {
        note(`${w.lookup_key} already sells ${w.product}`);
        continue;
      }
      if (ids.length) {
        note(`${w.lookup_key} already sells something else (${ids.join(', ')}); left unchanged`);
        continue;
      }
    } else {
      pkg = await change(`add package ${w.lookup_key} to "${offering?.lookup_key ?? TEST_OFFERING.lookup_key}"`, () =>
        rc('POST', `${P}/offerings/${offering.id}/packages`, { lookup_key: w.lookup_key, display_name: w.display_name, position: packages.length + i + 1 })
      );
    }
    await change(`put ${w.product} in ${w.lookup_key}`, () =>
      rc('POST', `${P}/packages/${pkg.id}/actions/attach_products`, { products: [{ product_id: product.id, eligibility_criteria: 'all' }] })
    );
  }
}

const offerings = await list(`${P}/offerings`);
const current = offerings.find((o) => o.is_current);
console.log(`Offering "default"${current ? ` (current offering: ${current.lookup_key})` : ''}`);
const def = offerings.find((o) => o.lookup_key === 'default');
if (!def) throw new Error('No "default" offering.');
await ensurePackages(def, [{ lookup_key: '$rc_monthly', display_name: 'Monthly', product: 'keep_pro_monthly' }]);

if (TRIAL_TEST) {
  console.log(`Offering "${TEST_OFFERING.lookup_key}"`);
  let test = offerings.find((o) => o.lookup_key === TEST_OFFERING.lookup_key);
  if (!test) test = await change(`create offering "${TEST_OFFERING.lookup_key}"`, () => rc('POST', `${P}/offerings`, TEST_OFFERING));
  await ensurePackages(test, TEST_PACKAGES);
}

console.log(
  changes.length === 0
    ? '\nEverything is already set up.'
    : APPLY
      ? `\nApplied ${changes.length} change(s).${TRIAL_TEST ? ' Start the experiment in the dashboard once both App Store products are approved.' : ''}`
      : `\nDry run: ${changes.length} change(s) planned, nothing changed. Re-run with --apply.`
);
