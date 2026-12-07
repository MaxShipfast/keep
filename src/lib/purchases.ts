import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';
import { designCaptureTrialDays } from './designCapture';
import type {
  CustomerInfo,
  PurchasesError,
  PurchasesIntroPrice,
  PurchasesOffering,
  PurchasesPackage,
} from 'react-native-purchases';

/**
 * RevenueCat wrapper. In Expo Go (or with no API key configured) it runs in
 * mock mode: plans render from hardcoded copy and "purchasing" simply grants
 * the entitlement locally. In an EAS/dev-client build with
 * EXPO_PUBLIC_RC_API_KEY set, it talks to real StoreKit via react-native-purchases.
 *
 * Live mode never falls back to mock plans: if the store can't be reached the
 * caller gets a readable error to show, so a broken store configuration is
 * visible instead of silently rendering plans that can't actually be bought.
 */

/** Entitlement identifier configured in the RevenueCat dashboard. */
export const PRO_ENTITLEMENT = 'pro';
/** App Store Connect product ids. Also used as a fallback entitlement check. */
export const PRODUCT_IDS = {
  yearly: 'keep_pro_yearly',
  // Same price as keep_pro_yearly with a 7-day free trial; only the trial-length experiment's offering uses it.
  yearlyTrial7: 'keep_pro_yearly_7d',
  monthly: 'keep_pro_monthly',
  weekly: 'keep_pro_weekly',
} as const;

const RC_KEY = process.env.EXPO_PUBLIC_RC_API_KEY ?? '';
// Expo Go ships no RevenueCat native module. `appOwnership` is deprecated in SDK 57 but is still
// the only Constants value that separates Expo Go ('expo') from a dev-client build (null).
const isExpoGo = Constants.appOwnership === 'expo';

type PurchasesModule = typeof import('react-native-purchases').default;

let Purchases: PurchasesModule | null = null;
if (!isExpoGo && RC_KEY) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    Purchases = require('react-native-purchases').default;
  } catch {
    Purchases = null;
  }
}

/**
 * Simulated purchases are a development convenience only. A store build that somehow lacks
 * RevenueCat must fail closed (show an error) rather than hand out Keep Pro for free.
 */
const MOCK_ALLOWED = __DEV__ || isExpoGo;

/** Thrown when the store can't be used at all; the paywall shows a friendly retry message. */
class StoreUnavailableError extends Error {}

/** True when purchases are simulated (Expo Go / development without RevenueCat). */
export function purchasesAreMock(): boolean {
  return !Purchases && MOCK_ALLOWED;
}

export type Plan = {
  id: 'yearly' | 'monthly' | 'weekly';
  title: string;
  sub: string;
  /** Headline price, e.g. the per-week equivalent. */
  price: string;
  priceNote: string;
  badge?: string;
  /** Free-trial length in days; 0 when the store product carries no free introductory offer. */
  trialDays: number;
  /** Full price for one billing period, e.g. "$49.99". */
  periodPrice: string;
  rcPackage?: PurchasesPackage;
  /** RevenueCat offering the plan came from, so analytics can split results during pricing experiments. */
  offering?: string;
};

const MOCK_TRIAL_DAYS = designCaptureTrialDays ?? 3;

const MOCK_PLANS: Plan[] = [
  {
    id: 'yearly',
    title: 'Yearly',
    sub: `${MOCK_TRIAL_DAYS}-day free trial, then $49.99/yr`,
    price: '$0.96',
    priceNote: 'per week',
    badge: 'Save 72%',
    trialDays: MOCK_TRIAL_DAYS,
    periodPrice: '$49.99',
  },
  {
    id: 'monthly',
    title: 'Monthly',
    sub: 'Billed monthly, cancel anytime',
    price: '$14.99',
    priceNote: 'per month',
    trialDays: 0,
    periodPrice: '$14.99',
  },
  {
    id: 'weekly',
    title: 'Weekly',
    sub: 'Billed weekly, cancel anytime',
    price: '$6.99',
    priceNote: 'per week',
    trialDays: 0,
    periodPrice: '$6.99',
  },
];

function isEntitled(info: CustomerInfo): boolean {
  if (info.entitlements.active[PRO_ENTITLEMENT] !== undefined) return true;
  // Fallback: a live subscription to one of our products counts even if the product→entitlement
  // mapping in the RevenueCat dashboard is missing. Paying users must never be locked out.
  const ids: readonly string[] = Object.values(PRODUCT_IDS);
  return info.activeSubscriptions.some((id) => ids.includes(id));
}

/** End of a free trial that will convert to paid, or null (no trial, or already cancelled). */
function renewingTrialEnd(info: CustomerInfo): number | null {
  const ent = info.entitlements.active[PRO_ENTITLEMENT];
  if (!ent || ent.periodType !== 'TRIAL' || !ent.willRenew || !ent.expirationDate) return null;
  const t = Date.parse(ent.expirationDate);
  return Number.isFinite(t) ? t : null;
}

/** Resolves once configure() has run, so plan/purchase calls never race app start. */
let ready: Promise<void> = Promise.resolve();

/**
 * Configures RevenueCat and keeps the local entitlement flag in sync with the store.
 * `onEntitled` fires with the current state at launch and again whenever it changes
 * (purchase, renewal, expiry, restore on a new phone).
 */
export function initPurchases(onEntitled: (entitled: boolean, trialEndsAt: number | null) => void): void {
  const rc = Purchases;
  if (!rc) return;
  ready = (async () => {
    try {
      if (__DEV__) await rc.setLogLevel(rc.LOG_LEVEL.DEBUG);
      rc.configure({ apiKey: RC_KEY });
    } catch (e) {
      // Native module missing (dev client built before the SDK was added). Mock keeps dev usable.
      console.warn('[purchases] configure failed — running in mock mode:', e);
      Purchases = null;
      return;
    }
    enableAppleAdsAttribution(rc);
    // Also how Keep Pro arrives without a purchase on the paywall: an offer code redeemed in Apple's
    // sheet or before installing, or a restore RevenueCat does at launch. The paywall watches the flag.
    rc.addCustomerInfoUpdateListener((info) => onEntitled(isEntitled(info), renewingTrialEnd(info)));
    try {
      const info = await rc.getCustomerInfo();
      onEntitled(isEntitled(info), renewingTrialEnd(info));
    } catch {
      // Offline at launch: keep whatever the local store already says.
    }
  })();
}

/**
 * Apple Ads attribution: RevenueCat sends Apple's AdServices token, so each trial and purchase is
 * matched to the Apple Ads campaign and keyword behind the install. No tracking prompt, no IDFA.
 * It runs from the first launch, which an over-the-air update could never reach. Best-effort: a
 * failure here never touches purchases.
 */
function enableAppleAdsAttribution(rc: PurchasesModule): void {
  if (Platform.OS !== 'ios') return;
  try {
    rc.enableAdServicesAttributionTokenCollection().catch(() => {});
  } catch {
    // A native module without the method: attribution just stays off.
  }
}

/** Apple's page for redeeming an offer code for Keep, for when the in-app sheet can't open. */
export const REDEEM_CODE_URL = 'https://apps.apple.com/redeem?ctx=offercodes&id=6802938944';

/**
 * "Have a code?": opens Apple's offer-code sheet. A redeemed code reaches the app like a purchase,
 * so RevenueCat's listener turns Keep Pro on and the paywall moves on by itself (no Restore needed).
 * Without the sheet (development, web, or it failed to open) it opens Apple's redeem page instead.
 */
export async function redeemOfferCode(): Promise<'sheet' | 'link'> {
  await ready;
  const rc = Purchases;
  if (rc && Platform.OS === 'ios') {
    try {
      await rc.presentCodeRedemptionSheet();
      return 'sheet';
    } catch {
      // Fall back to Apple's redeem page below.
    }
  }
  await Linking.openURL(REDEEM_CODE_URL);
  return 'link';
}

/**
 * Ties the RevenueCat customer to the Keep account, so the subscription follows the account and
 * email tools can match purchase events to it. Best-effort: access never depends on this.
 */
export async function linkPurchasesUser(userId: string, email: string | null): Promise<void> {
  const rc = Purchases;
  if (!rc) return;
  await ready;
  try {
    await rc.logIn(userId);
    if (email) await rc.setEmail(email);
  } catch {
    // Access still comes from the App Store receipt on this Apple ID.
  }
}

/** Removes the email from the RevenueCat customer when the account is deleted. */
export async function clearPurchasesEmail(): Promise<void> {
  const rc = Purchases;
  if (!rc) return;
  await ready;
  try {
    await rc.setEmail(null);
  } catch {
    // Nothing to clean up if RevenueCat is unreachable; the next sign-in overwrites it.
  }
}

/**
 * Puts where the customer heard about Keep on their RevenueCat record, as two plain attributes: the
 * answer in their own words (`heard_from`) and its channel (`heard_from_channel`). Never as
 * RevenueCat's media source: its Apple Ads integration fills that in, and a value the app set first
 * could get in the way. Best-effort. The report by channel comes from the backup (keep-ops/heard-from.sh).
 */
export async function tagHeardFrom(channel: string, answer: string): Promise<void> {
  const rc = Purchases;
  if (!rc) return;
  await ready;
  try {
    await rc.setAttributes({ heard_from: answer, heard_from_channel: channel });
  } catch {
    // Onboarding never waits on attribution.
  }
}

/**
 * Loads the plans to show. Mock mode returns fixed copy; live mode throws a readable
 * error (see `describeError`) when the offering or its packages can't be loaded.
 */
export async function getPlans(): Promise<Plan[]> {
  await ready;
  if (!Purchases) {
    if (MOCK_ALLOWED) return MOCK_PLANS;
    throw new StoreUnavailableError('RevenueCat is not configured in this build (missing EXPO_PUBLIC_RC_API_KEY?).');
  }

  const offerings = await Purchases.getOfferings();
  const current = offerings.current ?? Object.values(offerings.all)[0] ?? null;
  if (!current) {
    throw new StoreUnavailableError('No offering is marked "current" in the RevenueCat dashboard.');
  }

  const annual = current.annual ?? findPackage(current, PRODUCT_IDS.yearly, /annual|year/i);
  const monthly = current.monthly ?? findPackage(current, PRODUCT_IDS.monthly, /month/i);
  const weekly = current.weekly ?? findPackage(current, PRODUCT_IDS.weekly, /week/i);

  const trialUsed = await trialAlreadyUsed(Purchases, [annual, monthly, weekly]);
  const plans: Plan[] = [];
  // The yearly saving is quoted against the next plan people compare it with: monthly when offered.
  if (annual) plans.push(planFromPackage('yearly', annual, current.identifier, trialUsed, monthly ?? weekly));
  if (monthly) plans.push(planFromPackage('monthly', monthly, current.identifier, trialUsed));
  if (weekly) plans.push(planFromPackage('weekly', weekly, current.identifier, trialUsed));
  if (plans.length === 0) {
    throw new StoreUnavailableError(
      `Offering "${current.identifier}" has no yearly, monthly or weekly package. Check that the products are attached to it in RevenueCat and approved in App Store Connect.`
    );
  }
  return plans;
}

function findPackage(offering: PurchasesOffering, productId: string, idPattern: RegExp): PurchasesPackage | null {
  return (
    offering.availablePackages.find((p) => p.product.identifier === productId) ??
    offering.availablePackages.find((p) => idPattern.test(p.identifier)) ??
    null
  );
}

/** What one year costs on a shorter plan, for the yearly plan's "Save" badge. */
function yearlyCostOf(pkg: PurchasesPackage | null | undefined): number {
  if (!pkg) return 0;
  const monthlyLike = pkg.packageType === 'MONTHLY' || /month/i.test(pkg.identifier) || pkg.product.identifier === PRODUCT_IDS.monthly;
  return pkg.product.price * (monthlyLike ? 12 : 52);
}

/**
 * Product ids whose free trial this Apple ID has already used. Apple allows one intro offer per
 * subscription group, so after a reinstall (or on the other arm of the trial-length test) the
 * paywall must not promise a second trial. Unknown results keep the trial; the App Store sheet
 * still shows the real terms.
 */
async function trialAlreadyUsed(rc: PurchasesModule, pkgs: (PurchasesPackage | null)[]): Promise<Set<string>> {
  const ids = pkgs.flatMap((p) => (p?.product.introPrice ? [p.product.identifier] : []));
  if (ids.length === 0) return new Set();
  try {
    const result = await rc.checkTrialOrIntroductoryPriceEligibility(ids);
    const used = rc.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE;
    return new Set(ids.filter((id) => result[id]?.status === used));
  } catch {
    return new Set();
  }
}

function planFromPackage(
  id: Plan['id'],
  pkg: PurchasesPackage,
  offering: string,
  trialUsed: ReadonlySet<string>,
  comparePkg?: PurchasesPackage | null
): Plan {
  const product = pkg.product;
  const intro = product.introPrice;
  const trialDays = intro && intro.price === 0 && !trialUsed.has(product.identifier) ? introDays(intro) : 0;

  if (id === 'yearly') {
    const perWeek = product.pricePerWeekString ?? formatMoney(product.price / 52, product.currencyCode);
    const compareYear = yearlyCostOf(comparePkg);
    const save = compareYear > 0 ? Math.round((1 - product.price / compareYear) * 100) : 0;
    return {
      id,
      title: 'Yearly',
      sub: trialDays > 0 ? `${trialDays}-day free trial, then ${product.priceString}/yr` : `${product.priceString}/yr, cancel anytime`,
      price: perWeek,
      priceNote: 'per week',
      badge: save > 0 ? `Save ${save}%` : undefined,
      trialDays,
      periodPrice: product.priceString,
      rcPackage: pkg,
      offering,
    };
  }
  const every = id === 'monthly' ? 'monthly' : 'weekly';
  const per = id === 'monthly' ? 'mo' : 'wk';
  return {
    id,
    title: id === 'monthly' ? 'Monthly' : 'Weekly',
    sub: trialDays > 0 ? `${trialDays}-day free trial, then ${product.priceString}/${per}` : `Billed ${every}, cancel anytime`,
    price: product.priceString,
    priceNote: id === 'monthly' ? 'per month' : 'per week',
    trialDays,
    periodPrice: product.priceString,
    rcPackage: pkg,
    offering,
  };
}

function introDays(intro: PurchasesIntroPrice): number {
  const units = intro.periodNumberOfUnits * Math.max(1, intro.cycles);
  switch (intro.periodUnit) {
    case 'WEEK':
      return units * 7;
    case 'MONTH':
      return units * 30;
    case 'YEAR':
      return units * 365;
    default:
      return units;
  }
}

function formatMoney(amount: number, currencyCode: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currencyCode }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}

export type PurchaseOutcome =
  /** Store confirmed the purchase and RevenueCat granted access. */
  | 'entitled'
  /** The user dismissed the App Store sheet. */
  | 'cancelled'
  /** The store confirmed a purchase but no entitlement came back (dashboard mapping problem). */
  | 'not_entitled';

export async function purchase(plan: Plan): Promise<PurchaseOutcome> {
  if (!Purchases) {
    if (!MOCK_ALLOWED) throw new StoreUnavailableError('Purchase attempted without RevenueCat in a store build.');
    await new Promise((r) => setTimeout(r, 600));
    return 'entitled'; // development only: grant entitlement locally
  }
  if (!plan.rcPackage) {
    throw new StoreUnavailableError('Plan has no RevenueCat package attached.');
  }
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.rcPackage);
    return isEntitled(customerInfo) ? 'entitled' : 'not_entitled';
  } catch (e) {
    if (isCancelled(e)) return 'cancelled';
    if (errorCode(e) === Purchases.PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR) {
      // Already subscribed on this Apple ID — treat like a restore.
      return isEntitled(await Purchases.getCustomerInfo()) ? 'entitled' : 'not_entitled';
    }
    throw e;
  }
}

/** Returns true when the user ends up entitled. Throws on store/network failure. */
export async function restore(): Promise<boolean> {
  await ready;
  if (!Purchases) {
    if (MOCK_ALLOWED) return false;
    throw new StoreUnavailableError('Restore attempted without RevenueCat in a store build.');
  }
  return isEntitled(await Purchases.restorePurchases());
}

function errorCode(e: unknown): string | undefined {
  const err = e as Partial<PurchasesError> | undefined;
  return err?.code !== undefined && err.code !== null ? String(err.code) : undefined;
}

function isCancelled(e: unknown): boolean {
  const err = e as Partial<PurchasesError> | undefined;
  return err?.userCancelled === true || errorCode(e) === Purchases?.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
}

export type StoreErrorMessage = {
  /** Plain-language sentence safe to show any customer (and App Review). */
  friendly: string;
  /** Underlying StoreKit/RevenueCat detail, shown only behind "Show details". */
  technical: string;
};

const UNAVAILABLE = "Subscriptions couldn't be loaded right now. Please try again in a moment.";

/** Splits a RevenueCat/StoreKit error into a customer-facing sentence and the technical detail. */
export function describeError(e: unknown): StoreErrorMessage {
  const err = e as (Partial<PurchasesError> & { message?: string }) | undefined;
  const codes = Purchases?.PURCHASES_ERROR_CODE;
  const code = errorCode(e);
  const label = err?.userInfo?.readableErrorCode ?? err?.readableErrorCode;
  const detail = err?.underlyingErrorMessage || err?.message || '';
  const technical = [label ?? code, detail].filter(Boolean).join(': ') || 'No further detail.';

  if (e instanceof StoreUnavailableError) return { friendly: UNAVAILABLE, technical };

  const known: Array<[string | undefined, string]> = codes
    ? [
        [codes.PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR, UNAVAILABLE],
        [codes.CONFIGURATION_ERROR, UNAVAILABLE],
        [codes.PAYMENT_PENDING_ERROR, "Your purchase is waiting for approval (Ask to Buy). Keep Pro unlocks as soon as it's approved."],
        [codes.NETWORK_ERROR, "You're offline. Check your connection and try again."],
        [codes.OFFLINE_CONNECTION_ERROR, "You're offline. Check your connection and try again."],
        [codes.STORE_PROBLEM_ERROR, 'The App Store had a problem. Please try again in a moment.'],
        [codes.PURCHASE_NOT_ALLOWED_ERROR, "Purchases aren't allowed on this device (Screen Time or parental restrictions)."],
      ]
    : [];
  const hit = code !== undefined ? known.find(([c]) => c === code) : undefined;
  return { friendly: hit ? hit[1] : 'Something went wrong. Please try again.', technical };
}
