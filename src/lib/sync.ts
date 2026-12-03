import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useStore } from '../store';
import { linkPurchasesUser, clearPurchasesEmail } from './purchases';
import { designCapture } from './designCapture';

/**
 * Accounts + cloud backup (Supabase). Env-gated like every integration: without
 * EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY, `syncEnabled` is false and the app stays local-first.
 *
 * Everyone needs an account: Sign in with Apple, Google, or an email and password. Emails (the
 * sign-up code when "Confirm email" is on, and password reset codes) need a custom SMTP sender in
 * Supabase; until one is set up, sign-up skips the confirmation and reset reports it can't send.
 * Tables and the delete function live in supabase/migrations.
 */

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const syncEnabled = Boolean(SUPABASE_URL && KEY);
/** The app can't be used signed out. Design captures skip it so screens can be exported. */
export const accountRequired = syncEnabled && !designCapture;
/** Google needs its client IDs and the web client's secret in the Supabase dashboard first. */
export const googleSignInEnabled = syncEnabled && process.env.EXPO_PUBLIC_GOOGLE_SIGNIN === '1';

export type SignupSource = 'save_plan' | 'after_purchase' | 'settings' | 'welcome';

let client: SupabaseClient | null = null;

function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, KEY, {
      // PKCE: the Google redirect carries a one-time code, never tokens, back into the app.
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' },
    });
  }
  return client;
}

export type AccountUser = { id: string; email: string | null };

export async function currentUser(): Promise<AccountUser | null> {
  if (!syncEnabled) return null;
  const { data } = await supabase().auth.getSession();
  const u = data.session?.user;
  return u ? { id: u.id, email: u.email ?? null } : null;
}

export async function currentEmail(): Promise<string | null> {
  return (await currentUser())?.email ?? null;
}

/* ---------- Sign in with Apple ---------- */

export async function appleSignInAvailable(): Promise<boolean> {
  if (!syncEnabled || Platform.OS !== 'ios') return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * Shows Apple's sign-in sheet and exchanges its identity token for a Supabase session.
 * Resolves null when the user cancels. Apple hashes the nonce into the token; Supabase gets the
 * raw value and checks it, so a stolen token can't be replayed.
 */
export async function signInWithApple(): Promise<{ firstName: string | null } | null> {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') return null;
    throw new Error("Apple sign-in didn't finish. Try again in a moment.");
  }
  if (!credential.identityToken) throw new Error("Apple didn't return a sign-in token. Try again in a moment.");
  const { error } = await supabase().auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
    nonce: rawNonce,
  });
  if (error) throw new Error(error.message);
  // Apple shares the name only on the very first sign-in, so it is saved now or never.
  const firstName = credential.fullName?.givenName?.trim() || null;
  if (firstName) await supabase().auth.updateUser({ data: { first_name: firstName } });
  return { firstName };
}

/**
 * Signs the user out on this phone if they revoke Keep's access in their Apple ID settings. It
 * counts as the session ending (not a tap on Sign out), so the app asks them to log in again.
 */
export function watchAppleRevocation(): () => void {
  if (!syncEnabled || Platform.OS !== 'ios') return () => {};
  const sub = AppleAuthentication.addRevokeListener(() => {
    supabase().auth.signOut().catch(() => {});
  });
  return () => sub.remove();
}

/* ---------- Google ---------- */

// OAuth client IDs from the "Keep" Google Cloud project. Client IDs are public, not secrets.
const GOOGLE_IOS_CLIENT_ID = '191168281611-98ke2lebaq428fcmrqbqlg34fubk715s.apps.googleusercontent.com';

/**
 * Signs in with Google and resolves null when the user closes the sheet. On iPhone this is Google's
 * own sign-in, which names the app ("to continue to Keep"); elsewhere it falls back to Supabase's
 * redirect flow, where Google shows the Supabase project address instead.
 */
export async function signInWithGoogle(): Promise<{ firstName: string | null } | null> {
  if (Platform.OS === 'ios') return signInWithGoogleNative();
  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await supabase().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error || !data?.url) throw new Error("Google sign-in isn't available right now. Try again in a moment.");
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return null;
  const code = new URL(result.url).searchParams.get('code');
  if (!code) throw new Error("Google didn't finish signing you in. Try again.");
  const { data: session, error: exchangeError } = await supabase().auth.exchangeCodeForSession(code);
  if (exchangeError) throw new Error(exchangeError.message);
  const meta = session.user?.user_metadata ?? {};
  const full = (meta.full_name ?? meta.name ?? '') as string;
  return { firstName: full.trim().split(/\s+/)[0] || null };
}

/**
 * The ID token from Google's iOS SDK goes straight to Supabase, so no Supabase page is ever shown.
 * The SDK can't pass a nonce, so the project has Supabase's "skip nonce check" on (Supabase's
 * documented iOS setup); the token is still checked for Google's signature and Keep's client IDs.
 */
async function signInWithGoogleNative(): Promise<{ firstName: string | null } | null> {
  // Loaded on first use: a build without the native module then fails this button, not the whole app.
  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ iosClientId: GOOGLE_IOS_CLIENT_ID });
  let res;
  try {
    res = await GoogleSignin.signIn();
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    throw new Error("Google sign-in didn't finish. Try again in a moment.");
  }
  if (!isSuccessResponse(res)) return null;
  const token = res.data.idToken;
  if (!token) throw new Error("Google didn't return a sign-in token. Try again in a moment.");
  const { error } = await supabase().auth.signInWithIdToken({ provider: 'google', token });
  if (error) throw new Error(error.message);
  return { firstName: res.data.user.givenName?.trim() || null };
}

/* ---------- Email and password ---------- */

export const MIN_PASSWORD = 8;

/** Supabase's error codes, in words a person can act on. Unknown errors keep Supabase's message. */
function authMessage(e: { code?: string; status?: number; message: string }): string {
  switch (e.code) {
    case 'user_already_exists':
    case 'email_exists':
      return 'This email already has an account. Log in instead.';
    case 'invalid_credentials':
      return "That email and password don't match. Check them, or reset your password.";
    case 'email_not_confirmed':
      return 'Confirm your email first: enter the code we sent you.';
    case 'weak_password':
      return `Choose a longer password: at least ${MIN_PASSWORD} characters.`;
    case 'otp_expired':
      return "That code is wrong or has expired. Check it, or ask for a new one.";
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Check the email address.';
    case 'email_address_not_authorized':
      return "We can't send email to this address yet. Write to info@shipfast.agency and we'll help you get back in.";
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many tries. Wait a few minutes and try again.';
    case 'same_password':
      return 'Choose a password you haven\'t used here before.';
  }
  if (!e.status) return 'No connection. Check your internet and try again.';
  return e.message;
}

/**
 * Creates an account. With "Confirm email" off in Supabase the person is signed in at once;
 * with it on, Supabase emails a code first and this returns 'confirm'.
 */
export async function signUpWithEmail(email: string, password: string): Promise<'signed_in' | 'confirm'> {
  const { data, error } = await supabase().auth.signUp({ email, password });
  if (error) throw new Error(authMessage(error));
  if (data.session) return 'signed_in';
  // With confirmation on, an address that already has an account comes back with no identities.
  if (data.user && data.user.identities?.length === 0) throw new Error(authMessage({ code: 'user_already_exists', status: 422, message: '' }));
  return 'confirm';
}

/** The 6-digit code from the sign-up email. */
export async function confirmEmail(email: string, code: string): Promise<void> {
  const { error } = await supabase().auth.verifyOtp({ email, token: code, type: 'email' });
  if (error) throw new Error(authMessage(error));
}

export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await supabase().auth.resend({ type: 'signup', email });
  if (error) throw new Error(authMessage(error));
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { error } = await supabase().auth.signInWithPassword({ email, password });
  if (error) throw new Error(authMessage(error));
}

/** Emails a reset code. Supabase answers the same whether or not the address has an account. */
export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await supabase().auth.resetPasswordForEmail(email);
  if (error) throw new Error(authMessage(error));
}

/** Checks the reset code (which signs the person in) and saves the new password. */
export async function resetPassword(email: string, code: string, password: string): Promise<void> {
  const { error } = await supabase().auth.verifyOtp({ email, token: code, type: 'recovery' });
  if (error) throw new Error(authMessage(error));
  const { error: updateError } = await supabase().auth.updateUser({ password });
  if (updateError) throw new Error(authMessage(updateError));
}

/* ---------- After sign-in ---------- */

function deviceRegion(): string | null {
  try {
    const parts = Intl.DateTimeFormat().resolvedOptions().locale.split(/[-_]/);
    return parts.find((p, i) => i > 0 && /^[A-Z]{2}$/.test(p)) ?? null;
  } catch {
    return null;
  }
}

function snapshot(): SyncedState {
  const s = useStore.getState();
  return {
    profile: s.profile,
    mealsByDate: s.mealsByDate,
    liftDates: s.liftDates,
    weighIns: s.weighIns,
    doseLogs: s.doseLogs,
    sideEffects: s.sideEffects,
    skippedShots: s.skippedShots,
    strengthPlan: s.strengthPlan,
    sessions: s.sessions,
    muscleChecks: s.muscleChecks,
    myFoods: s.myFoods,
    reportQuestions: s.reportQuestions,
    waterByDate: s.waterByDate,
    maintenance: s.maintenance,
  };
}

/**
 * Finishes any sign-in: restores a completed plan from the cloud or backs this phone up, links the
 * subscription to the account, and records the profile fields used for lifecycle email.
 */
export async function completeSignIn(opts: {
  source: SignupSource;
  firstName?: string | null;
}): Promise<'restored' | 'backed_up'> {
  const user = await currentUser();
  if (!user) throw new Error('Sign-in did not complete. Try again.');

  let remote: SyncedState | null;
  try {
    remote = await pullState();
  } catch (e) {
    // Signed in but not yet matched with the backup: undo the sign-in, so reopening the app can't
    // skip the restore and back this phone up over the account's data.
    await signOut().catch(() => {});
    throw e;
  }
  const remoteProfile = remote?.profile as { onboarded?: boolean } | undefined;
  // Data left on the phone by a different account never moves into this one. The store only
  // changes after the pull, all at once: every change schedules a backup of the whole phone, and a
  // half-way state must never overwrite the account's backup.
  const owner = useStore.getState().accountId;
  if (owner && owner !== user.id) useStore.getState().resetAll();
  useStore.getState().setAccountId(user.id);
  let outcome: 'restored' | 'backed_up';
  if (remote && remoteProfile?.onboarded) {
    // A completed plan in the cloud wins: this is a returning user on a new or reset phone.
    useStore.getState().hydrate(remote as Parameters<ReturnType<typeof useStore.getState>['hydrate']>[0]);
    outcome = 'restored';
  } else {
    // No usable backup yet, so this phone's data becomes the account's first backup.
    // (Restoring a half-finished cloud profile here would wipe a plan the user just built.)
    await pushState(snapshot());
    outcome = 'backed_up';
  }

  await linkPurchasesUser(user.id, user.email);

  const now = new Date().toISOString();
  const db = supabase();
  // Every sign-in refreshes what may have changed.
  await db
    .from('profiles')
    .update({
      ...(opts.firstName ? { first_name: opts.firstName } : {}),
      pro: useStore.getState().entitled,
      pro_updated_at: now,
      updated_at: now,
    })
    .eq('user_id', user.id);
  // Origin is recorded once, when the account is new; a later sign-in never changes it.
  await db
    .from('profiles')
    .update({ signup_source: opts.source, country: deviceRegion(), updated_at: now })
    .eq('user_id', user.id)
    .is('signup_source', null);

  return outcome;
}

/** First paywall view, for "saw the price but didn't subscribe" emails. */
export async function markPaywallSeen(): Promise<void> {
  const user = await currentUser();
  if (!user) return;
  const now = new Date().toISOString();
  await supabase()
    .from('profiles')
    .update({ paywall_seen_at: now, updated_at: now })
    .eq('user_id', user.id)
    .is('paywall_seen_at', null);
}

export async function recordPro(pro: boolean): Promise<void> {
  const user = await currentUser();
  if (!user) return;
  const now = new Date().toISOString();
  await supabase().from('profiles').update({ pro, pro_updated_at: now, updated_at: now }).eq('user_id', user.id);
}

/* ---------- Sign out and delete ---------- */

// Set while the app itself signs out, so onSessionEnded only reports sign-outs nobody asked for.
let signingOut = false;

/**
 * Leaves RevenueCat logged in on purpose: its logOut() starts a fresh anonymous customer without the
 * receipt, which would lock a paying user out until they tapped Restore.
 */
export async function signOut(): Promise<void> {
  if (!syncEnabled) return;
  signingOut = true;
  try {
    await supabase().auth.signOut();
    await forgetLocalSession();
  } finally {
    signingOut = false;
  }
}

/** Deletes the account and all backed-up data on our servers (App Review 5.1.1(v)). */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase().rpc('delete_account');
  if (error) throw new Error(error.message);
  await clearPurchasesEmail();
  signingOut = true;
  try {
    // The server session died with the user, so only the local copy needs clearing.
    await supabase().auth.signOut({ scope: 'local' });
    await forgetLocalSession();
  } finally {
    signingOut = false;
  }
}

function sessionKey(): string {
  return `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
}

/**
 * Removes the stored session directly. signOut() returns (rather than throws) when it can't reach
 * or refresh the server, and in that case it can leave the old session in storage: a deleted
 * account must never still look signed in.
 */
async function forgetLocalSession(): Promise<void> {
  const key = sessionKey();
  await AsyncStorage.multiRemove([key, `${key}-code-verifier`, `${key}-user`]).catch(() => {});
}

/**
 * Whether this phone holds a session, even one whose access token has expired. Offline, Supabase
 * can't refresh it yet, and that must not lock anyone out: it refreshes once the phone is online.
 */
export async function hasStoredSession(): Promise<boolean> {
  if (!syncEnabled) return false;
  try {
    return Boolean(await AsyncStorage.getItem(sessionKey()));
  } catch {
    return false;
  }
}

/**
 * Calls back when the session ends without the person tapping Sign out: Apple ID access revoked,
 * or Supabase refusing the refresh token. The app then asks them to log in again.
 */
export function onSessionEnded(callback: () => void): () => void {
  if (!syncEnabled) return () => {};
  const { data } = supabase().auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && !signingOut) callback();
  });
  return () => data.subscription.unsubscribe();
}

/** Backs up right now and reports whether it worked, so signing out never strands changes. */
export async function backupNow(): Promise<boolean> {
  const user = await currentUser();
  if (!user) return false;
  const { error } = await supabase()
    .from('user_state')
    .upsert({ user_id: user.id, data: snapshot(), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  return !error;
}

/* ---------- Backup ---------- */

export type SyncedState = Record<string, unknown>;

export async function pullState(): Promise<SyncedState | null> {
  const user = await currentUser();
  if (!user) return null;
  const { data, error } = await supabase().from('user_state').select('data').eq('user_id', user.id).maybeSingle();
  // A failed read must not look like "no backup yet": sign-in would then overwrite the real one.
  if (error) throw new Error("Couldn't load your backup. Check your connection and try again.");
  return (data?.data as SyncedState) ?? null;
}

export async function pushState(state: SyncedState): Promise<void> {
  const user = await currentUser();
  if (!user) return;
  await supabase()
    .from('user_state')
    .upsert({ user_id: user.id, data: state, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
}

let pushTimer: ReturnType<typeof setTimeout> | null = null;

/** Debounced backup — call on every local state change; no-ops when signed out. */
export function schedulePush(getState: () => SyncedState): void {
  if (!syncEnabled) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushState(getState()).catch(() => {
      // backup is best-effort; never surface as an app error
    });
  }, 3000);
}
