import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { Art } from '../components/Art';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { GButton, GhostButton, Eyebrow, H1 } from '../components/ui';
import { LeanBars } from '../components/ProjectionChart';
import { FeatureRow, ScanVisual, RingVisual, StreakVisual, IconVisual } from '../components/FeatureVisuals';
import { useStore, floorG } from '../store';
import { DAY_FULL } from '../lib/dates';
import { weightAmount } from '../lib/units';
import { dailyCalories, holdingWeight, leanShare, lossSplit, perMeal } from '../lib/plan';
import { SourcesLink } from '../components/SourcesLink';
import { nextCheckDate, sortedChecks } from '../lib/muscleCheck';
import { clockLabel } from './QuizScreens';
import {
  getPlans,
  purchase,
  restore,
  redeemOfferCode,
  purchasesAreMock,
  describeError,
  type Plan,
  type StoreErrorMessage,
} from '../lib/purchases';
import { markPaywallSeen, syncEnabled } from '../lib/sync';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'Paywall'>;

const TERMS_URL = 'https://keep-scan.shipfastvc.workers.dev/terms';
const PRIVACY_URL = 'https://keep-scan.shipfastvc.workers.dev/privacy';

/** Short and long billing-period words for each plan. */
const PERIOD: Record<Plan['id'], [string, string]> = { yearly: ['yr', 'year'], monthly: ['mo', 'month'], weekly: ['wk', 'week'] };

/**
 * The line under a plan's name: how it bills. App Review 3.1.2(c): the billed price is always the
 * most prominent price, so trials stay in this smaller line and there's no per-week maths.
 */
function planSub(p: Plan): string {
  const every = p.id === 'yearly' ? 'yearly' : p.id === 'monthly' ? 'monthly' : 'weekly';
  return p.trialDays > 0 ? `Billed ${every} after a ${p.trialDays}-day free trial` : `Billed ${every} · cancel anytime`;
}

/** "Thu, Oct 1" for today plus n days. */
function shortDate(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function openLink(url: string) {
  Linking.openURL(url).catch(() => Alert.alert("Couldn't open the link", url));
}

export function PaywallScreen({ navigation }: Props) {
  const profile = useStore((st) => st.profile);
  const checks = useStore((st) => st.muscleChecks);
  const setProfile = useStore((st) => st.setProfile);
  const setEntitled = useStore((st) => st.setEntitled);
  const entitled = useStore((st) => st.entitled);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<StoreErrorMessage | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [selected, setSelected] = useState<Plan['id']>('yearly');
  const [busy, setBusy] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setShowDetails(false);
    try {
      const loaded = await getPlans();
      setPlans(loaded);
      setSelected((cur) => (loaded.some((p) => p.id === cur) ? cur : loaded[0].id));
      // Which offering this person saw (control or a pricing experiment's variant).
      track('paywall_plans', { offering: loaded[0].offering ?? 'mock', plans: loaded.map((p) => p.id).join(',') });
    } catch (e) {
      setPlans([]);
      setLoadError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    track('paywall_view');
    markPaywallSeen().catch(() => {});
    loadPlans();
  }, [loadPlans]);

  // A purchase and RevenueCat's listener can both report Keep Pro; only the first one moves on.
  const unlocked = useRef(false);
  const unlock = (): boolean => {
    if (unlocked.current) return false;
    unlocked.current = true;
    setEntitled(true);
    setProfile({ onboarded: true });
    // The optional-account prompt only exists when cloud backup is switched on.
    navigation.reset({ index: 0, routes: [{ name: syncEnabled ? 'SaveProgress' : 'Reminders' }] });
    return true;
  };

  // Keep Pro can arrive without a purchase here: an offer code redeemed in Apple's sheet or before
  // installing, or a subscription this Apple ID already has. RevenueCat's listener sets `entitled`,
  // and the paywall moves on by itself, so nobody has to find "Restore purchase".
  useEffect(() => {
    if (!entitled || busy) return;
    if (unlock()) track('paywall_auto_unlock');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entitled, busy]);

  const onCode = async () => {
    if (busy) return;
    try {
      track('offer_code_open', { via: await redeemOfferCode() });
    } catch {
      Alert.alert("Couldn't open code redemption", 'Open the App Store, tap your photo, then Redeem Gift Card or Code.');
    }
  };

  const plan = plans.find((p) => p.id === selected) ?? plans[0];

  const onBuy = async () => {
    if (!plan || busy) return;
    setBusy(true);
    try {
      const outcome = await purchase(plan);
      if (outcome === 'entitled') {
        track('trial_start', {
          plan: plan.id,
          trial: plan.trialDays > 0,
          trialDays: plan.trialDays,
          offering: plan.offering ?? 'mock',
          mock: purchasesAreMock(),
        });
        unlock();
      } else if (outcome === 'not_entitled') {
        Alert.alert(
          'Purchase not recognized',
          'The App Store confirmed your purchase but Keep Pro didn\'t unlock. Tap "Restore purchase" below. If that doesn\'t work, email info@shipfast.agency and we\'ll sort it out.'
        );
      }
      // 'cancelled': the user closed the App Store sheet — nothing to show.
    } catch (e) {
      Alert.alert('Purchase failed', describeError(e).friendly);
    } finally {
      setBusy(false);
    }
  };

  const onRestore = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (await restore()) unlock();
      else Alert.alert('Nothing to restore', 'No active Keep Pro subscription was found for this Apple ID.');
    } catch (e) {
      Alert.alert('Restore failed', describeError(e).friendly);
    } finally {
      setBusy(false);
    }
  };

  const trialDays = plan?.trialDays ?? 0;
  const periodLong = PERIOD[plan?.id ?? 'yearly'][1];
  // App Review 3.1.2(c): the button never advertises the trial; the billed price above it is the
  // biggest price on the screen.
  const cta = busy ? 'One moment…' : !plan ? (loading ? 'Loading plans…' : 'Plans unavailable') : 'Continue';

  const insets = useSafeAreaInsets();
  const floor = floorG(profile);
  // Already at a healthy weight: calories hold it, and there's no loss to show.
  const holding = holdingWeight(profile);
  const cal = dailyCalories(profile, holding);
  const unit = profile.unit;
  const conv = (lb: number) => Math.max(1, weightAmount(lb, unit));
  // Without a goal (older profiles), the typical 12-week loss of about 8% of body weight.
  const split = lossSplit(profile.weightLb, profile.goalLb ?? Math.round(profile.weightLb * 0.92), profile.med);
  const lean = leanShare(profile.med);
  const baseline = sortedChecks(checks)[0];
  const recheck = nextCheckDate(checks);
  const when =
    profile.medForm === 'pill'
      ? `${profile.pillTime ? clockLabel(profile.pillTime) : 'daily'} pill`
      : `${DAY_FULL[profile.shotDay]} shots`;
  const stats: Array<[string, string]> = [
    [`${floor} g`, 'protein'],
    ...(cal !== null ? [[cal.toLocaleString('en-US'), 'calories'] as [string, string]] : []),
    [`${perMeal(floor)} g`, 'per meal'],
    ['3 × 20', 'min strength'],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.ground }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 215 }} showsVerticalScrollIndicator={false}>
          <Eyebrow>Your plan is ready</Eyebrow>
          <H1 style={{ fontSize: 31, lineHeight: 37 }}>
            {profile.goalLb !== null && !holding ? `Protect your muscle on the way to ${conv(profile.goalLb)} ${unit}` : `Protect your muscle on ${profile.med}`}
          </H1>

          <View style={s.recap}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <Text style={s.recapTitle}>Your plan</Text>
              <Text style={s.recapMeta} numberOfLines={1}>
                {profile.med} · {when}
              </Text>
            </View>
            <View style={s.stats}>
              {stats.map(([v, k]) => (
                <View key={k} style={s.stat}>
                  <Text style={[s.statV, k === 'protein' && { color: colors.blue }]}>{v}</Text>
                  <Text style={s.statK}>{k}</Text>
                </View>
              ))}
            </View>
            {baseline && recheck ? (
              <View style={s.baseline}>
                <Icon name="barbell" size={17} color={colors.blueText} />
                <Text style={s.baselineText}>
                  <Text style={{ fontFamily: font.bold, color: colors.text }}>Starting strength: {baseline.chairStands} chair stands.</Text> We re-test on{' '}
                  {recheck.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.
                </Text>
              </View>
            ) : null}
          </View>

          {holding ? null : (
            <>
              <Text style={s.section}>
                {conv(split.lean)} {unit} of lean mass at stake
              </Text>
              <View style={s.card}>
                <LeanBars loss={conv(split.loss)} lean={conv(split.lean)} unit={unit} typical={`Typical on ${lean.drugWord ? profile.med : 'a GLP-1'}`} />
              </View>
              <Text style={s.disclaimer}>
                Typical split: {lean.trial === 'SURMOUNT-1' ? 'SURMOUNT-1 (tirzepatide)' : 'STEP 1 (semaglutide)'}. Strength training: 6 trials, 3 sessions a
                week while dieting (Sardeli 2018). Averages; results vary.
              </Text>
              <SourcesLink topic="lean-mass" style={{ marginTop: 2 }} />
            </>
          )}

          <Text style={s.section}>Everything in Keep Pro</Text>
          <View style={{ gap: 16 }}>
            <FeatureRow visual={<ScanVisual />} title="Snap any meal" sub="Protein, calories and carbs in seconds. Fix anything in a tap." />
            <FeatureRow
              visual={<RingVisual current={Math.round(floor * 0.89)} floor={floor} />}
              title={`Your ${floor} g protein goal`}
              sub="Set from your body, with the grams left always in view"
            />
            <FeatureRow
              visual={
                <IconVisual>
                  <Art name="lifter" size={46} />
                </IconVisual>
              }
              title="Strength plan for GLP-1s"
              sub="Home and gym plans at 3 levels, 20 minutes, 3 times a week"
            />
            <FeatureRow
              visual={
                <IconVisual>
                  <Art name="biceps" size={46} />
                </IconVisual>
              }
              title="Monthly muscle check"
              sub="Chair stands, push-ups and waist, charted next to your weight"
            />
            <FeatureRow
              visual={
                <IconVisual>
                  <Art name="syringe" size={46} />
                </IconVisual>
              }
              title="Shots, pills and side effects"
              sub="Gentler meals on queasy days, and a report for your doctor"
            />
            <FeatureRow visual={<StreakVisual />} title="Muscle Guard and streaks" sub="One score a week. Shot days never break a streak." />
          </View>

          <Text style={s.section}>Choose your plan</Text>
          <View style={{ gap: 10 }}>
            {loading ? (
              <ActivityIndicator color={colors.blue} style={{ paddingVertical: 28 }} />
            ) : loadError ? (
              <View style={s.errorBox}>
                <Text style={s.errorTitle}>Plans didn't load</Text>
                <Text style={s.errorText}>{loadError.friendly}</Text>
                {showDetails ? <Text style={s.errorDetail}>{loadError.technical}</Text> : null}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <GhostButton title="Try again" onPress={loadPlans} />
                  <Pressable onPress={() => setShowDetails((v) => !v)} hitSlop={8}>
                    <Text style={s.detailsToggle}>{showDetails ? 'Hide details' : 'Show details'}</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              plans.map((p) => {
                const on = selected === p.id;
                const per = PERIOD[p.id][0];
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setSelected(p.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[s.plan, on && { borderColor: colors.blue, backgroundColor: colors.blueSoft }]}
                  >
                    <View style={[s.radio, on && { borderColor: colors.blue }]}>{on ? <View style={s.radioDot} /> : null}</View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={s.planTitle}>{p.title}</Text>
                        {p.badge ? (
                          <View style={s.badge}>
                            <Text style={s.badgeText}>{p.badge}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={s.planSub}>{planSub(p)}</Text>
                    </View>
                    {/* Apple: the amount billed must be the most prominent price. */}
                    <Text style={s.planPrice}>
                      {p.periodPrice}
                      <Text style={s.planPer}>/{per}</Text>
                    </Text>
                  </Pressable>
                );
              })
            )}
          </View>
          {loading ? null : (
            <Pressable onPress={onCode} disabled={busy} hitSlop={10} accessibilityRole="button" style={s.codeLink}>
              <Text style={s.codeLinkText}>Have a code?</Text>
            </Pressable>
          )}

          {plan ? (
            <>
              <Text style={s.section}>How billing works</Text>
              <View style={s.timeline}>
                <TimelineRow
                  now
                  title={`Today, ${shortDate(0)}`}
                  sub={
                    trialDays > 0
                      ? 'Full access to everything above. No charge today.'
                      : `Full access to everything above. You pay ${plan.periodPrice} today.`
                  }
                />
                {trialDays > 0 ? (
                  <>
                    {trialDays > 1 ? (
                      <TimelineRow
                        title={shortDate(trialDays - 1)}
                        sub="We remind you, if reminders are on. Cancel at least a day before your trial ends and you're never charged."
                      />
                    ) : null}
                    <TimelineRow
                      title={shortDate(trialDays)}
                      sub={`Your trial ends and ${plan.periodPrice} per ${periodLong} starts, renewing until you cancel.`}
                      last
                    />
                  </>
                ) : (
                  <TimelineRow
                    title={`${plan.periodPrice} per ${periodLong}`}
                    sub="Renews automatically until you cancel. Access continues to the end of the period."
                    last
                  />
                )}
              </View>
            </>
          ) : null}

          <Text style={s.fineprint}>
            Payment is charged to your Apple ID{trialDays > 0 ? ' when the free trial ends' : ' when you confirm the purchase'}. Cancel anytime in your
            iPhone's Settings, under your name, then Subscriptions.
          </Text>
          <View style={s.linkRow}>
            <Pressable onPress={onRestore} disabled={busy} hitSlop={8}>
              <Text style={s.legalLink}>Restore purchase</Text>
            </Pressable>
            <Pressable onPress={() => openLink(TERMS_URL)} hitSlop={8}>
              <Text style={s.legalLink}>Terms of Use</Text>
            </Pressable>
            <Pressable onPress={() => openLink(PRIVACY_URL)} hitSlop={8}>
              <Text style={s.legalLink}>Privacy Policy</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>

      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {plan ? (
          <View style={s.billed}>
            <Text style={s.billedPrice} testID="paywall-billed">
              {plan.periodPrice}
              <Text style={s.billedPer}> per {periodLong}</Text>
            </Text>
            <Text style={s.billedNote}>
              {trialDays > 0 ? `Starts after a ${trialDays}-day free trial. Cancel anytime.` : 'Renews automatically. Cancel anytime.'}
            </Text>
          </View>
        ) : null}
        <GButton title={cta} onPress={onBuy} disabled={busy || loading || !plan} />
      </View>
    </View>
  );
}

function TimelineRow({ title, sub, now, last }: { title: string; sub: string; now?: boolean; last?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ alignItems: 'center' }}>
        <View style={[s.dot, now && { backgroundColor: colors.blue, borderColor: colors.blue }]}>
          {now ? <Icon name="lock-open" size={11} color="#fff" /> : null}
        </View>
        {!last ? <View style={s.line} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 16 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontFamily: font.bold }}>{title}</Text>
        <Text style={{ color: colors.text2, fontSize: 14.5, fontFamily: font.regular, marginTop: 2, lineHeight: 20 }}>{sub}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  recap: {
    marginTop: 20,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  recapTitle: { color: colors.text, fontSize: 17, fontFamily: font.bold },
  recapMeta: { flexShrink: 1, color: colors.text2, fontSize: 13.5, fontFamily: font.regular },
  stats: { flexDirection: 'row', gap: 6, marginTop: 12 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: colors.surface2 },
  statV: { color: colors.text, fontSize: 17, fontFamily: font.heavy, letterSpacing: -0.3 },
  statK: { color: colors.text2, fontSize: 11.5, fontFamily: font.semibold, marginTop: 2 },
  baseline: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  baselineText: { flex: 1, color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20 },
  card: { padding: 16, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  section: { color: colors.text, fontSize: 20, fontFamily: font.heavy, marginTop: 30, marginBottom: 14 },
  disclaimer: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, marginTop: 10, lineHeight: 17 },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.text3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.blue },
  planTitle: { color: colors.text, fontSize: 17.5, fontFamily: font.bold },
  planSub: { color: colors.text2, fontSize: 14, fontFamily: font.regular, marginTop: 3 },
  planPrice: { color: colors.text, fontSize: 19, fontFamily: font.heavy },
  planPer: { color: colors.text2, fontSize: 14, fontFamily: font.semibold },
  // Quiet on purpose (App Review 3.1.2(c)): savings maths must stay below the billed price.
  badge: { borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { color: colors.text2, fontSize: 12, fontFamily: font.semibold },
  timeline: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface2,
    borderWidth: 2,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  line: { width: 2, flex: 1, backgroundColor: colors.lineStrong, marginVertical: 3 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    // Solid, so nothing scrolls through behind the price terms.
    backgroundColor: colors.ground,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  billed: { alignItems: 'center', marginBottom: 10 },
  billedPrice: { color: colors.text, fontSize: 24, fontFamily: font.heavy, letterSpacing: -0.3 },
  billedPer: { color: colors.text, fontSize: 16, fontFamily: font.bold, letterSpacing: 0 },
  billedNote: { color: colors.text2, fontSize: 13, fontFamily: font.regular, textAlign: 'center', marginTop: 2 },
  errorBox: {
    padding: 15,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,180,84,0.45)',
  },
  errorTitle: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  errorText: { color: colors.text2, fontSize: 14, fontFamily: font.regular, marginTop: 4, lineHeight: 20 },
  errorDetail: {
    color: colors.text3,
    fontSize: 13,
    fontFamily: font.regular,
    marginTop: 8,
    lineHeight: 18,
  },
  detailsToggle: { color: colors.text3, fontSize: 13.5, fontFamily: font.semibold, paddingRight: 4 },
  fineprint: {
    color: colors.text2,
    opacity: 0.75,
    fontSize: 13,
    fontFamily: font.regular,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 18,
  },
  codeLink: { alignSelf: 'center', marginTop: 14, paddingVertical: 4, paddingHorizontal: 8 },
  codeLinkText: { color: colors.blueText, fontSize: 15, fontFamily: font.semibold },
  linkRow: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 8 },
  legalLink: {
    color: colors.text2,
    fontSize: 13,
    fontFamily: font.semibold,
    textDecorationLine: 'underline',
  },
});
