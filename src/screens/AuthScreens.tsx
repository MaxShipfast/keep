import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon } from '../components/Icon';
import { Art } from '../components/Art';
import * as AppleAuthentication from 'expo-apple-authentication';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { Screen, GButton, GhostButton, Eyebrow, H1, Lede, BackButton, InsightCard } from '../components/ui';
import { useStore } from '../store';
import {
  syncEnabled,
  accountRequired,
  googleSignInEnabled,
  appleSignInAvailable,
  signInWithApple,
  signInWithGoogle,
  signUpWithEmail,
  confirmEmail,
  resendConfirmation,
  signInWithEmail,
  sendPasswordReset,
  resetPassword,
  MIN_PASSWORD,
  completeSignIn,
  currentUser,
  type SignupSource,
} from '../lib/sync';
import { track } from '../lib/analytics';
import { designCapture } from '../lib/designCapture';
import type { RootStackParamList } from '../nav';
import { Field } from '../components/Field';
import { ASK_HEARD_FROM } from '../lib/heardFrom';

/* ---------- shared pieces ---------- */

/** Resolves once: whether this phone can show Sign in with Apple. null while checking. */
function useAppleAvailable(): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    appleSignInAvailable().then((v) => active && setAvailable(v || designCapture));
    return () => {
      active = false;
    };
  }, []);
  return available;
}

/**
 * Apple's own button (App Review expects it for Sign in with Apple). It can't show a spinner, so a
 * status line replaces it while the account is being set up.
 */
function AppleButton({ busy, onPress, busyText = 'Saving your plan…' }: { busy: boolean; onPress: () => void; busyText?: string }) {
  if (busy) {
    return (
      <View style={[a.appleBusy]}>
        <ActivityIndicator color={colors.text} />
        <Text style={a.appleBusyText}>{busyText}</Text>
      </View>
    );
  }
  if (Platform.OS === 'web') {
    // Design-capture stand-in: Apple's button only exists on iOS.
    return (
      <Pressable onPress={onPress} style={[a.apple, a.appleWeb]}>
        <Icon name="logo-apple" size={20} color="#FFFFFF" />
        <Text style={a.appleWebText}>Continue with Apple</Text>
      </Pressable>
    );
  }
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={16}
      style={a.apple}
      onPress={onPress}
    />
  );
}

type Outcome = 'restored' | 'backed_up';

/**
 * Runs Apple sign-in end to end. Resolves with what happened to the data (a backup restored, or
 * this phone backed up), or null when the user backed out. Errors are shown here so every screen
 * reports them the same way.
 */
async function appleFlow(source: SignupSource): Promise<Outcome | null> {
  try {
    const res = await signInWithApple();
    if (!res) return null;
    const outcome = await completeSignIn({ source, firstName: res.firstName });
    track('sign_in', { method: 'apple', source });
    return outcome;
  } catch (e: any) {
    Alert.alert("Couldn't sign in", e?.message ?? 'Try again in a moment.');
    return null;
  }
}

/** Google's "G" mark in its official colours, as its sign-in branding requires. */
function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18">
      <Path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" />
      <Path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" />
      <Path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9s.348 2.827.957 4.042l3.007-2.332z" />
      <Path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
    </Svg>
  );
}

function GoogleButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [a.google, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
    >
      <GoogleG />
      <Text style={a.googleText}>Continue with Google</Text>
    </Pressable>
  );
}

async function googleFlow(source: SignupSource): Promise<Outcome | null> {
  try {
    const res = await signInWithGoogle();
    if (!res) return null;
    const outcome = await completeSignIn({ source, firstName: res.firstName });
    track('sign_in', { method: 'google', source });
    return outcome;
  } catch (e: any) {
    Alert.alert("Couldn't sign in", e?.message ?? 'Try again in a moment.');
    return null;
  }
}

/** Same size and outline as the Google button, so the three ways in read as equals. */
function EmailButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [a.email, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel="Continue with email"
    >
      <Icon name="mail-outline" size={20} color={colors.text} />
      <Text style={a.emailText}>Continue with email</Text>
    </Pressable>
  );
}

/** A password box with a show/hide eye, since a mistyped hidden password is the usual failure. */
function PasswordField({
  value,
  onChangeText,
  placeholder,
  onSubmitEditing,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  onSubmitEditing: () => void;
}) {
  const [shown, setShown] = useState(false);
  return (
    <View style={{ marginTop: 12, justifyContent: 'center' }}>
      <Field
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text3}
        secureTextEntry={!shown}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmitEditing}
        style={[s.input, { marginTop: 0, paddingRight: 52 }]}
      />
      <Pressable
        onPress={() => setShown((v) => !v)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={shown ? 'Hide password' : 'Show password'}
        style={a.eye}
      >
        <Icon name={shown ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.text3} />
      </Pressable>
    </View>
  );
}

const validEmail = (addr: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr);

/** Where someone belongs once signed in: the quiz, their plan, or the paywall. */
function homeFor(): 'QuizMed' | 'Home' | 'Paywall' {
  // Access is decided by the App Store subscription on this Apple ID, never by the backup.
  const st = useStore.getState();
  return !st.profile.onboarded ? 'QuizMed' : st.entitled ? 'Home' : 'Paywall';
}

/** After the account step: "Where did you hear about Keep?" the first time, then the plan. */
function afterAccount(): 'HeardFrom' | 'Reveal' {
  return ASK_HEARD_FROM && useStore.getState().profile.heardFrom === null ? 'HeardFrom' : 'Reveal';
}

/* ---------- Create your account (after the plan is built, before it's revealed) ---------- */

type SavePlanProps = NativeStackScreenProps<RootStackParamList, 'SavePlan'>;

/**
 * The account ask sits at peak intent: the quiz is done and the plan is one tap away. Everyone needs
 * an account, so the plan is backed up before the paywall and before anything else can go wrong.
 * "Not now" only exists when accounts are off (design captures).
 */
export function SavePlanScreen({ navigation }: SavePlanProps) {
  const apple = useAppleAvailable();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [pending, setPending] = useState<'apple' | 'google' | null>(null);
  const mounted = useRef(true);
  const toPlan = () => navigation.replace(afterAccount());

  useEffect(() => {
    let active = true;
    currentUser().then((u) => active && setSignedIn(Boolean(u)));
    return () => {
      active = false;
      mounted.current = false;
    };
  }, []);

  // Already signed in (or accounts are off): straight on to the plan.
  const skip = !syncEnabled || signedIn === true;
  useEffect(() => {
    if (skip) toPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  if (skip || apple === null || signedIn === null) {
    return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
  }

  const run = (method: 'apple' | 'google') => async () => {
    if (pending) return;
    setPending(method);
    const outcome = await (method === 'apple' ? appleFlow : googleFlow)('save_plan');
    if (!mounted.current) return;
    setPending(null);
    if (!outcome) return;
    // Someone who already had a plan gets theirs back; a new account carries on with this one.
    if (outcome === 'restored') navigation.reset({ index: 0, routes: [{ name: homeFor() }] });
    else toPlan();
  };
  const toEmail = (mode: 'create' | 'login') => navigation.navigate('SignIn', { source: 'save_plan', next: afterAccount(), mode });

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={a.iconWrap}>
          <Art name="shield" size={72} />
        </View>
        <Eyebrow style={{ textAlign: 'center', marginTop: 24 }}>Your plan is ready</Eyebrow>
        <H1 style={{ textAlign: 'center' }}>Create your account to see your plan</H1>
        <Lede style={{ textAlign: 'center' }}>
          Your protein goal, calorie target and strength plan are ready. Your account keeps them backed up on any phone.
        </Lede>
      </View>
      {apple ? <AppleButton busy={pending === 'apple'} onPress={run('apple')} /> : null}
      {googleSignInEnabled && pending !== 'apple' ? (
        <View style={{ marginTop: apple ? 10 : 0 }}>
          <GoogleButton onPress={run('google')} />
        </View>
      ) : null}
      {!pending ? (
        <View style={{ marginTop: 10 }}>
          <EmailButton onPress={() => toEmail('create')} />
        </View>
      ) : null}
      {!pending ? <GhostButton title="Already have an account? Log in" onPress={() => toEmail('login')} /> : null}
      {!pending && !accountRequired ? <GhostButton title="Not now" onPress={toPlan} /> : null}
    </Screen>
  );
}

/* ---------- Log in / create account (Welcome, the signed-out app, the email door) ---------- */

type SignInProps = NativeStackScreenProps<RootStackParamList, 'SignIn'>;

type Stage = 'form' | 'verify' | 'forgot' | 'reset';

export function SignInScreen({ navigation, route }: SignInProps) {
  // Without params this is the app opening signed out: log in, with a way to create an account.
  const source: SignupSource = route.params?.source ?? 'welcome';
  const [mode, setMode] = useState<'create' | 'login'>(route.params?.mode ?? 'login');
  const apple = useAppleAvailable();
  const [stage, setStage] = useState<Stage>('form');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<'apple' | 'google' | 'email' | null>(null);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );
  const addr = email.trim().toLowerCase();
  const create = mode === 'create';

  const finish = (outcome: Outcome) => {
    const next = route.params?.next;
    // A restored plan goes where it belongs; a new account carries on from where it was made.
    navigation.reset({ index: 0, routes: [{ name: next && outcome !== 'restored' ? next : homeFor() }] });
  };

  /** Runs one step with the busy state and error alert every step shares. */
  const step = async (title: string, fn: () => Promise<void>) => {
    if (pending) return;
    setPending('email');
    try {
      await fn();
    } catch (e: any) {
      Alert.alert(title, e?.message ?? 'Try again in a moment.');
    } finally {
      if (mounted.current) setPending(null);
    }
  };

  const signedIn = async () => {
    const outcome = await completeSignIn({ source });
    track('sign_in', { method: 'email', source });
    finish(outcome);
  };

  if (!syncEnabled) {
    return (
      <Screen>
        <BackButton onPress={() => navigation.goBack()} />
        <Eyebrow style={{ marginTop: 14 }}>Accounts</Eyebrow>
        <H1>No account needed</H1>
        <Lede>Keep stores everything privately on this phone, so there's nothing to sign in to.</Lede>
        <GButton title="Got it" onPress={() => navigation.goBack()} style={{ marginTop: 24 }} />
      </Screen>
    );
  }
  // Wait for the Apple check so the buttons don't jump in after the screen appears.
  if (apple === null) return <View style={{ flex: 1, backgroundColor: colors.ground }} />;

  const sso = (method: 'apple' | 'google') => async () => {
    if (pending) return;
    setPending(method);
    const outcome = await (method === 'apple' ? appleFlow : googleFlow)(source);
    if (!mounted.current) return;
    setPending(null);
    if (outcome) finish(outcome);
  };

  const submit = () =>
    step(create ? "Couldn't create your account" : "Couldn't log you in", async () => {
      if (!validEmail(addr)) throw new Error('Enter a valid email address.');
      if (create && password.length < MIN_PASSWORD) throw new Error(`Choose a password with at least ${MIN_PASSWORD} characters.`);
      if (!create && !password) throw new Error('Enter your password.');
      if (create) {
        if ((await signUpWithEmail(addr, password)) === 'confirm') {
          setCode('');
          setStage('verify');
          return;
        }
      } else {
        await signInWithEmail(addr, password);
      }
      await signedIn();
    });

  const verify = () =>
    step('Code not accepted', async () => {
      if (code.trim().length < 6) throw new Error('Enter the code from the email.');
      await confirmEmail(addr, code.trim());
      await signedIn();
    });

  const sendReset = () =>
    step("Couldn't send the code", async () => {
      if (!validEmail(addr)) throw new Error('Enter the email address of your account.');
      await sendPasswordReset(addr);
      setCode('');
      setPassword('');
      setStage('reset');
    });

  const saveNewPassword = () =>
    step("Couldn't reset your password", async () => {
      if (code.trim().length < 6) throw new Error('Enter the code from the email.');
      if (password.length < MIN_PASSWORD) throw new Error(`Choose a password with at least ${MIN_PASSWORD} characters.`);
      await resetPassword(addr, code.trim(), password);
      await signedIn();
    });

  const resendSignupCode = () =>
    step("Couldn't send a new code", async () => {
      await resendConfirmation(addr);
      Alert.alert('Code sent', `A new code is on its way to ${addr}.`);
    });

  const emailField = (
    <Field
      placeholder="Email"
      placeholderTextColor={colors.text3}
      style={s.input}
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      textContentType="emailAddress"
      value={email}
      onChangeText={setEmail}
    />
  );
  const codeField = (
    <Field
      placeholder="Code"
      placeholderTextColor={colors.text3}
      style={[s.input, s.code]}
      keyboardType="number-pad"
      textContentType="oneTimeCode"
      autoComplete="one-time-code"
      maxLength={10}
      value={code}
      onChangeText={setCode}
    />
  );
  const busy = pending !== null;

  if (stage === 'verify') {
    return (
      <Screen scroll>
        <BackButton onPress={() => setStage('form')} />
        <Eyebrow style={{ marginTop: 14 }}>Check your email</Eyebrow>
        <H1>Confirm your email</H1>
        <Lede>Enter the code we sent to {addr}. It can take a minute, so check spam too.</Lede>
        {codeField}
        <GButton title={busy ? 'Checking…' : 'Confirm'} onPress={verify} disabled={busy} style={{ marginTop: 18 }} />
        <GhostButton title="Send a new code" onPress={resendSignupCode} />
      </Screen>
    );
  }

  if (stage === 'forgot') {
    return (
      <Screen scroll>
        <BackButton onPress={() => setStage('form')} />
        <Eyebrow style={{ marginTop: 14 }}>Reset your password</Eyebrow>
        <H1>Forgot your password?</H1>
        <Lede>Enter the email of your account and we'll send you a code to set a new password.</Lede>
        {emailField}
        <GButton title={busy ? 'Sending…' : 'Email me a code'} onPress={sendReset} disabled={busy} style={{ marginTop: 18 }} />
      </Screen>
    );
  }

  if (stage === 'reset') {
    return (
      <Screen scroll>
        <BackButton onPress={() => setStage('forgot')} />
        <Eyebrow style={{ marginTop: 14 }}>Check your email</Eyebrow>
        <H1>Set a new password</H1>
        <Lede>Enter the code we sent to {addr}, then choose a new password.</Lede>
        {codeField}
        <PasswordField
          value={password}
          onChangeText={setPassword}
          placeholder={`New password (${MIN_PASSWORD}+ characters)`}
          onSubmitEditing={saveNewPassword}
        />
        <GButton title={busy ? 'Saving…' : 'Save and log in'} onPress={saveNewPassword} disabled={busy} style={{ marginTop: 18 }} />
        <GhostButton title="Send a new code" onPress={sendReset} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      {navigation.canGoBack() ? <BackButton onPress={() => navigation.goBack()} /> : null}
      <Eyebrow style={{ marginTop: 14 }}>{create ? 'Create your account' : 'Welcome back'}</Eyebrow>
      <H1>{create ? 'Save your plan' : 'Log in to Keep'}</H1>
      <Lede>
        {create
          ? 'Your plan, meals and progress stay backed up, and come back on any new phone.'
          : 'Use the same way you signed up: Apple, Google or your email.'}
      </Lede>
      {apple ? (
        <View style={{ marginTop: 24 }}>
          <AppleButton busy={pending === 'apple'} onPress={sso('apple')} busyText={create ? 'Saving your plan…' : 'Signing you in…'} />
        </View>
      ) : null}
      {googleSignInEnabled && pending !== 'apple' ? (
        <View style={{ marginTop: apple ? 10 : 24 }}>
          <GoogleButton onPress={sso('google')} />
        </View>
      ) : null}
      {apple || googleSignInEnabled ? <Text style={a.or}>or use email</Text> : null}
      {emailField}
      <PasswordField
        value={password}
        onChangeText={setPassword}
        placeholder={create ? `Password (${MIN_PASSWORD}+ characters)` : 'Password'}
        onSubmitEditing={submit}
      />
      <GButton
        title={pending === 'email' ? (create ? 'Creating your account…' : 'Logging in…') : create ? 'Create account' : 'Log in'}
        onPress={submit}
        disabled={busy}
        style={{ marginTop: 16 }}
      />
      {!create ? <GhostButton title="Forgot password?" onPress={() => setStage('forgot')} /> : null}
      <GhostButton
        title={create ? 'Already have an account? Log in' : 'New to Keep? Create an account'}
        onPress={() => setMode(create ? 'login' : 'create')}
      />
      <InsightCard icon="lock-closed" style={{ marginTop: 20 }}>
        <Text style={{ color: colors.text, fontFamily: font.bold }}>Private by design: </Text>
        your plan and logs sync to your account only. Delete your account anytime in Settings.
      </InsightCard>
    </Screen>
  );
}

/* ---------- Back up your progress (after purchase, for anyone not signed in yet) ---------- */

type SaveProgressProps = NativeStackScreenProps<RootStackParamList, 'SaveProgress'>;

/** With accounts required everyone is signed in by now, so this forwards at once. */
export function SaveProgressScreen({ navigation }: SaveProgressProps) {
  const apple = useAppleAvailable();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [pending, setPending] = useState<'apple' | 'google' | null>(null);
  const mounted = useRef(true);
  // Next stop after purchase is the reminders ask, which forwards to Home once answered.
  const toHome = () => navigation.reset({ index: 0, routes: [{ name: 'Reminders' }] });

  useEffect(() => {
    let active = true;
    currentUser().then((u) => active && setSignedIn(Boolean(u)));
    return () => {
      active = false;
      mounted.current = false;
    };
  }, []);

  const skip = !syncEnabled || signedIn === true;
  useEffect(() => {
    if (skip) toHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  if (skip || apple === null || signedIn === null) {
    return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
  }

  const run = (method: 'apple' | 'google') => async () => {
    if (pending) return;
    setPending(method);
    const outcome = await (method === 'apple' ? appleFlow : googleFlow)('after_purchase');
    if (!mounted.current) return;
    setPending(null);
    if (outcome) toHome();
  };

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={a.iconWrap}>
          <Art name="cloud" size={72} />
        </View>
        <Eyebrow style={{ textAlign: 'center', marginTop: 24 }}>One last thing</Eyebrow>
        <H1 style={{ textAlign: 'center' }}>Back up your progress</H1>
        <Lede style={{ textAlign: 'center' }}>Your plan, meals and streak survive a lost or new phone.</Lede>
      </View>
      {apple ? <AppleButton busy={pending === 'apple'} onPress={run('apple')} /> : null}
      {googleSignInEnabled && pending !== 'apple' ? (
        <View style={{ marginTop: apple ? 10 : 0 }}>
          <GoogleButton onPress={run('google')} />
        </View>
      ) : null}
      {!pending ? (
        <View style={{ marginTop: 10 }}>
          <EmailButton onPress={() => navigation.navigate('SignIn', { source: 'after_purchase', next: 'Reminders', mode: 'create' })} />
        </View>
      ) : null}
      {!pending && !accountRequired ? <GhostButton title="Skip for now" onPress={toHome} /> : null}
    </Screen>
  );
}

const a = StyleSheet.create({
  iconWrap: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  apple: { width: '100%', height: 54 },
  appleWeb: { borderRadius: 16, backgroundColor: '#000000', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  appleWebText: { color: '#FFFFFF', fontSize: 17, fontFamily: font.semibold },
  google: {
    height: 54,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    // Google's light-theme button outline.
    borderWidth: 1,
    borderColor: '#747775',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: { color: '#1F1F1F', fontSize: 17, fontFamily: font.semibold },
  email: {
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emailText: { color: colors.text, fontSize: 17, fontFamily: font.semibold },
  eye: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 52, alignItems: 'center', justifyContent: 'center' },
  appleBusy: {
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  appleBusyText: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  or: { color: colors.text3, fontSize: 14, fontFamily: font.semibold, textAlign: 'center', marginTop: 18 },
});

const s = StyleSheet.create({
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    fontFamily: font.regular,
    marginTop: 12,
  },
  code: { letterSpacing: 8, fontSize: 22, textAlign: 'center', fontFamily: font.bold },
});
