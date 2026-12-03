import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon, type IconName } from '../components/Icon';
import Svg, { Circle, Polyline } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Card, Eyebrow, GButton, GhostButton, H1, Lede, Screen } from '../components/ui';
import { ExerciseFrames } from '../components/Exercise';
import { useSecondsLeft } from '../components/countdown';
import { useStore } from '../store';
import {
  CHAIR_TEST_SECONDS,
  checkDue,
  monthNumber,
  nextCheckDate,
  sortedChecks,
  strengthTrend,
  trendCopy,
  waistText,
  waistToInches,
  type MuscleCheck,
  type PushupStyle,
} from '../lib/muscleCheck';
import { weightPrecise } from '../lib/units';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';
import { SourcesLink } from '../components/SourcesLink';

type P<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;
type Nav = NativeStackNavigationProp<RootStackParamList>;
export type CheckFrom = 'onboarding' | 'app';

function longDate(d: Date | number): string {
  return new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}
function shortDate(d: Date | number): string {
  return new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/** Where a check (or skipping it) leads: the paywall during onboarding, back to Progress in the app. */
function useLeaveCheck(from: CheckFrom) {
  const entitled = useStore((st) => st.entitled);
  const setProfile = useStore((st) => st.setProfile);
  return (navigation: Nav) => {
    if (from === 'app') {
      navigation.popTo('Home', { screen: 'Progress' });
    } else if (entitled) {
      // Someone who already subscribes (e.g. after "Reset app") skips the paywall.
      setProfile({ onboarded: true });
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } else {
      navigation.navigate('Paywall');
    }
  };
}

/** A big number with − and + buttons; the number can also be typed. */
function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  label: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const decimals = step < 1;
  return (
    <View style={s.stepper}>
      <Pressable
        onPress={() => onChange(clamp(value - step))}
        accessibilityRole="button"
        accessibilityLabel={`Less ${label}`}
        hitSlop={6}
        style={({ pressed }) => [s.stepBtn, pressed && { opacity: 0.7 }]}
      >
        <Icon name="remove" size={26} color={colors.blueText} />
      </Pressable>
      <View style={{ alignItems: 'center', minWidth: 130 }}>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            const v = parseFloat(t.replace(',', '.'));
            if (Number.isFinite(v)) onChange(clamp(v));
          }}
          onBlur={() => setText(String(value))}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          maxLength={5}
          selectTextOnFocus
          accessibilityLabel={label}
          style={s.stepValue}
          testID="stepper-value"
        />
        {unit ? <Text style={s.stepUnit}>{unit}</Text> : null}
      </View>
      <Pressable
        onPress={() => onChange(clamp(value + step))}
        accessibilityRole="button"
        accessibilityLabel={`More ${label}`}
        hitSlop={6}
        style={({ pressed }) => [s.stepBtn, pressed && { opacity: 0.7 }]}
      >
        <Icon name="add" size={26} color={colors.blueText} />
      </Pressable>
    </View>
  );
}

function Steps({ items }: { items: string[] }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((t, i) => (
        <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={s.num}>
            <Text style={s.numText}>{i + 1}</Text>
          </View>
          <Text style={s.stepText}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

/* ---------- Intro ---------- */

export function CheckIntroScreen({ navigation, route }: P<'CheckIntro'>) {
  const from = route.params.from;
  const leave = useLeaveCheck(from);
  const baseline = useStore((st) => st.muscleChecks.length === 0);
  const tests: Array<[IconName, string, string]> = [
    ['timer-outline', '30-second chair stand', 'Stand up and sit down as many times as you can'],
    ['body-outline', 'Push-ups', 'On your knees or toes, as many as you can with good form'],
    ['resize-outline', 'Waist (optional)', 'A tape measure at your belly button'],
  ];
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>{baseline ? 'Optional · about 3 minutes' : 'Monthly check · about 3 minutes'}</Eyebrow>
      <H1>{baseline ? 'Set your starting strength' : "This month's muscle check"}</H1>
      <Lede>Two quick tests at home. No equipment beyond a chair.</Lede>
      <SourcesLink topic="muscle-check" style={{ marginTop: 6 }} />
      <Card style={{ marginTop: 20, paddingVertical: 4 }}>
        {tests.map(([icon, title, sub], i) => (
          <View key={title} style={[s.testRow, i > 0 && s.sep]}>
            <View style={s.tile}>
              <Icon name={icon} size={20} color={colors.blueText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.testTitle}>{title}</Text>
              <Text style={s.testSub}>{sub}</Text>
            </View>
          </View>
        ))}
      </Card>
      <View style={s.why}>
        <Text style={s.whyText}>
          <Text style={{ fontFamily: font.bold, color: colors.text }}>Why: </Text>
          the scale shows what you lost. Strength shows what you kept. We repeat these every 4 weeks and chart them next to your weight.
        </Text>
      </View>
      <GButton
        title="Start the chair test"
        onPress={() => {
          track('muscle_check_started', { from, baseline });
          navigation.navigate('CheckTimer', { from });
        }}
        style={{ marginTop: 24 }}
      />
      <GhostButton
        title={baseline ? 'Skip for now' : 'Not today'}
        onPress={() => {
          track('muscle_check_skipped', { from });
          leave(navigation);
        }}
      />
    </Screen>
  );
}

/* ---------- 30-second chair stand ---------- */

export function CheckTimerScreen({ navigation, route }: P<'CheckTimer'>) {
  const from = route.params.from;
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const left = useSecondsLeft(endsAt);
  // The phone sits on a table during the test: keep the screen on until it's over.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  useEffect(() => {
    if (left !== 0) return;
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      // No haptics on this device.
    }
    const t = setTimeout(() => navigation.replace('CheckCount', { from }), 900);
    return () => clearTimeout(t);
  }, [left, from, navigation]);

  const running = left !== null && left > 0;
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Chair stand</Eyebrow>
      {left === null ? (
        <>
          <H1>Stand and sit for 30 seconds</H1>
          <ExerciseFrames ex="box-squat" style={{ marginTop: 18 }} />
          <View style={{ marginTop: 18 }}>
            <Steps items={['Arms crossed over your chest', 'Stand all the way up', 'Sit all the way down, then go again']} />
          </View>
          <Text style={s.hint}>Use a sturdy chair against a wall. Count in your head; your phone buzzes at the end.</Text>
          <GButton title={`Start ${CHAIR_TEST_SECONDS} seconds`} onPress={() => setEndsAt(Date.now() + CHAIR_TEST_SECONDS * 1000)} style={{ marginTop: 22 }} />
        </>
      ) : (
        <>
          <H1>{running ? 'Keep going' : "Time's up"}</H1>
          <View style={s.clockWrap}>
            <Text style={s.clock} testID="check-clock" accessibilityLiveRegion="polite">
              0:{String(left).padStart(2, '0')}
            </Text>
            <Text style={s.clockSub}>{running ? 'seconds left' : 'Now, how many did you do?'}</Text>
          </View>
          <Steps items={['Arms crossed over your chest', 'Stand all the way up', 'Sit all the way down, then go again']} />
          {running ? (
            <GhostButton title="Stop and start again" onPress={() => setEndsAt(null)} style={{ marginTop: 18 }} />
          ) : null}
        </>
      )}
    </Screen>
  );
}

/* ---------- Counts ---------- */

export function CheckCountScreen({ navigation, route }: P<'CheckCount'>) {
  const from = route.params.from;
  const last = useStore((st) => sortedChecks(st.muscleChecks).pop());
  const [n, setN] = useState(last?.chairStands ?? 12);
  return (
    <Screen>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Chair stand</Eyebrow>
      <H1>How many full stands?</H1>
      <Lede>Count only the ones where you stood all the way up.</Lede>
      <View style={{ marginTop: 40 }}>
        <Stepper value={n} onChange={setN} min={0} max={60} label="chair stands" unit="stands" />
      </View>
      <Text style={s.next}>Next: push-ups, then your waist</Text>
      <View style={{ marginTop: 'auto' }}>
        <GButton title="Next: push-ups" onPress={() => navigation.navigate('CheckPushups', { from, chair: n })} />
      </View>
    </Screen>
  );
}

export function CheckPushupsScreen({ navigation, route }: P<'CheckPushups'>) {
  const { from, chair } = route.params;
  const last = useStore((st) => sortedChecks(st.muscleChecks).pop());
  const [n, setN] = useState(last?.pushups ?? 8);
  const [style, setStyle] = useState<PushupStyle>(last?.pushupStyle ?? 'knees');
  const go = (pushups: number | null) => navigation.navigate('CheckWaist', { from, chair, pushups, style: pushups === null ? null : style });
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Push-ups</Eyebrow>
      <H1>How many in a row?</H1>
      <Lede>With good form, until you need to stop. Use the same style every month.</Lede>
      <View style={s.seg} accessibilityRole="tablist">
        {(['knees', 'toes'] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => setStyle(k)}
            accessibilityRole="tab"
            accessibilityState={{ selected: style === k }}
            style={[s.segBtn, style === k && s.segOn]}
          >
            <Text style={[s.segText, style === k && { color: '#fff' }]}>{k === 'knees' ? 'On knees' : 'On toes'}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ marginTop: 34 }}>
        <Stepper value={n} onChange={setN} min={0} max={150} label="push-ups" unit="push-ups" />
      </View>
      <Text style={s.next}>Next: your waist, optional</Text>
      <GButton title="Next: waist" onPress={() => go(n)} style={{ marginTop: 28 }} />
      <GhostButton title="I can't do push-ups yet" onPress={() => go(null)} />
    </Screen>
  );
}

export function CheckWaistScreen({ navigation, route }: P<'CheckWaist'>) {
  const { from, chair, pushups, style } = route.params;
  const unit = useStore((st) => st.profile.unit);
  const baseline = useStore((st) => st.muscleChecks.length === 0);
  const last = useStore((st) => sortedChecks(st.muscleChecks).pop());
  const save = useStore((st) => st.saveMuscleCheck);
  const cm = unit === 'kg';
  const startIn = last?.waistIn ?? 38;
  const [v, setV] = useState(cm ? Math.round(startIn * 2.54 * 2) / 2 : startIn);
  const finish = (waistIn: number | null) => {
    const id = save({ at: Date.now(), chairStands: chair, pushups, pushupStyle: style, waistIn });
    track('muscle_check_saved', { from, baseline, waist: waistIn !== null, pushups: pushups !== null });
    navigation.replace('CheckResult', { from, id });
  };
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Waist, optional</Eyebrow>
      <H1>Measure your waist</H1>
      <Lede>It shows where the weight is coming off.</Lede>
      <View style={{ marginTop: 32 }}>
        <Stepper value={v} onChange={setV} min={cm ? 50 : 20} max={cm ? 200 : 80} step={0.5} label="waist" unit={cm ? 'cm' : 'in'} />
      </View>
      <Card style={{ marginTop: 28 }}>
        <Steps items={['Stand relaxed and breathe out', 'Wrap the tape around your belly button', 'Snug, not tight, and level all round']} />
      </Card>
      <GButton title={baseline ? 'Save my baseline' : 'Save this check'} onPress={() => finish(waistToInches(v, unit))} style={{ marginTop: 26 }} />
      <GhostButton title="Skip the waist" onPress={() => finish(null)} />
    </Screen>
  );
}

/* ---------- Saved ---------- */

export function CheckResultScreen({ navigation, route }: P<'CheckResult'>) {
  const { from, id } = route.params;
  // Select the stored array itself: a selector that returns a new array every time re-renders forever.
  const raw = useStore((st) => st.muscleChecks);
  const checks = useMemo(() => sortedChecks(raw), [raw]);
  const unit = useStore((st) => st.profile.unit);
  const remindersOn = useStore((st) => st.remindersOn);
  const leave = useLeaveCheck(from);
  const check = checks.find((c) => c.id === id) ?? checks[checks.length - 1];
  if (!check) return null;
  const isBaseline = checks[0]?.id === check.id;
  const next = nextCheckDate(checks);
  const rows: Array<[string, string]> = [
    [String(check.chairStands), 'chair stands in 30 seconds'],
    ...(check.pushups !== null ? [[String(check.pushups), `push-ups on ${check.pushupStyle === 'toes' ? 'toes' : 'knees'}`] as [string, string]] : []),
    ...(check.waistIn !== null ? [[waistText(check.waistIn, unit).split(' ')[0], `waist, ${unit === 'kg' ? 'cm' : 'inches'}`] as [string, string]] : []),
  ];
  return (
    <Screen scroll>
      <Eyebrow>{isBaseline ? 'Your starting point' : `Muscle check · month ${monthNumber(checks[0].at, check.at)}`}</Eyebrow>
      <H1>{isBaseline ? 'Strength baseline saved' : 'Check saved'}</H1>
      <Text style={s.date}>{longDate(check.at)}</Text>
      <Card style={{ marginTop: 18, paddingVertical: 4 }}>
        {rows.map(([v, k], i) => (
          <View key={k} style={[s.resultRow, i > 0 && s.sep]}>
            <Text style={s.resultV}>{v}</Text>
            <Text style={s.resultK}>{k}</Text>
          </View>
        ))}
      </Card>
      <View style={s.why}>
        <Text style={s.whyText}>
          <Text style={{ fontFamily: font.bold, color: colors.text }}>How to read it: </Text>
          if these numbers hold or rise while your weight goes down, you're keeping your strength. We only ever compare you with you.
        </Text>
      </View>
      {next ? (
        <View style={s.nextRow}>
          <Icon name="calendar-outline" size={20} color={colors.blueText} />
          <View style={{ flex: 1 }}>
            <Text style={s.testTitle}>Next check: {shortDate(next)}</Text>
            <Text style={s.testSub}>
              {remindersOn ? "We'll remind you. It takes 3 minutes." : 'Turn on reminders in Settings and we will remind you.'}
            </Text>
          </View>
        </View>
      ) : null}
      {from === 'onboarding' ? (
        <GButton title="See my plan" onPress={() => leave(navigation)} style={{ marginTop: 24 }} />
      ) : isBaseline ? (
        <GButton title="Done" onPress={() => leave(navigation)} style={{ marginTop: 24 }} />
      ) : (
        <GButton title="See your trend" onPress={() => navigation.replace('CheckTrend')} style={{ marginTop: 24 }} />
      )}
    </Screen>
  );
}

/* ---------- Trend ---------- */

/** Weight on or before a moment, from the weigh-ins; null when there are none that early. */
function weightAt(weighIns: Array<{ at: number; weightLb: number }>, at: number): number | null {
  const before = weighIns.filter((w) => w.at <= at + 3 * 24 * 3600 * 1000).sort((a, b) => b.at - a.at)[0];
  return before ? before.weightLb : null;
}

export function CheckTrendScreen({ navigation }: P<'CheckTrend'>) {
  const raw = useStore((st) => st.muscleChecks);
  const checks = useMemo(() => sortedChecks(raw), [raw]);
  const weighIns = useStore((st) => st.weighIns);
  const unit = useStore((st) => st.profile.unit);
  if (checks.length === 0) return null;
  const first = checks[0];
  const last = checks[checks.length - 1];
  const due = checkDue(checks);
  const next = nextCheckDate(checks);
  const w0 = weightAt(weighIns, first.at);
  const w1 = weightAt(weighIns, Date.now());
  const weightChange = w0 !== null && w1 !== null && checks.length > 1 ? w1 - w0 : null;
  const trend = strengthTrend(first, last);
  const copy = checks.length > 1 ? trendCopy(trend, weightChange) : null;
  const month = monthNumber(first.at, last.at);
  const chips: string[] = [];
  if (weightChange !== null) chips.push(`${weightChange <= 0 ? '−' : '+'}${weightPrecise(Math.abs(weightChange), unit)} ${unit}`);
  if (first.pushups !== null && last.pushups !== null && checks.length > 1) chips.push(`${first.pushups} → ${last.pushups} push-ups`);
  if (first.waistIn !== null && last.waistIn !== null && checks.length > 1) {
    const d = last.waistIn - first.waistIn;
    chips.push(`${d <= 0 ? '−' : '+'}${waistText(Math.abs(d), unit)} waist`);
  }
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>{checks.length > 1 ? `Muscle check · month ${month}` : 'Muscle check · baseline'}</Eyebrow>
      <H1>{copy ? copy.title : 'Your starting point'}</H1>
      <Card style={{ marginTop: 18 }}>
        <Text style={s.chartLabel}>Chair stands in 30 seconds</Text>
        <Text style={s.chartBig}>{checks.length > 1 ? `${first.chairStands} → ${last.chairStands}` : String(first.chairStands)}</Text>
        {checks.length > 1 ? <TrendChart checks={checks} weighIns={weighIns} /> : null}
        {checks.length > 1 ? (
          <View style={s.legend}>
            <View style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: colors.blue }]} />
              <Text style={s.legendText}>Chair stands</Text>
            </View>
            {weighIns.length > 1 ? (
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: colors.flame }]} />
                <Text style={s.legendText}>Weight</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={s.testSub}>Your trend starts after your next check.</Text>
        )}
      </Card>
      {chips.length ? (
        <View style={s.chips}>
          {chips.map((c) => (
            <Text key={c} style={s.chip}>
              {c}
            </Text>
          ))}
        </View>
      ) : null}
      {copy ? (
        <View style={[s.why, trend !== 'down' && { backgroundColor: colors.greenSoft }]}>
          <Text style={s.whyText}>{copy.note}</Text>
        </View>
      ) : null}
      {checks.length > 1 ? (
        <GhostButton title="Share this month" onPress={() => navigation.navigate('Share')} style={{ marginTop: 10 }} />
      ) : null}
      {due ? (
        <GButton title="Take this month's check" onPress={() => navigation.navigate('CheckIntro', { from: 'app' })} style={{ marginTop: 22 }} />
      ) : next ? (
        <Text style={[s.hint, { textAlign: 'center', marginTop: 22 }]}>Next check on {shortDate(next)}</Text>
      ) : null}
    </Screen>
  );
}

/** Chair stands (blue) and weight (orange) on their own scales, across the months since the baseline. */
function TrendChart({ checks, weighIns }: { checks: MuscleCheck[]; weighIns: Array<{ at: number; weightLb: number }> }) {
  const [w, setW] = useState(0);
  const h = 120;
  const t0 = checks[0].at;
  const t1 = Math.max(checks[checks.length - 1].at, t0 + 1);
  const x = (at: number) => 8 + ((at - t0) / (t1 - t0)) * (w - 16);
  const line = (vals: Array<{ at: number; v: number }>) => {
    const lo = Math.min(...vals.map((p) => p.v));
    const hi = Math.max(...vals.map((p) => p.v));
    const y = (v: number) => (hi === lo ? h / 2 : 10 + ((hi - v) / (hi - lo)) * (h - 20));
    return vals.map((p) => ({ x: x(p.at), y: y(p.v) }));
  };
  const stands = line(checks.map((c) => ({ at: c.at, v: c.chairStands })));
  const inRange = weighIns.filter((p) => p.at >= t0 - 3 * 86400000 && p.at <= t1 + 3 * 86400000).sort((a, b) => a.at - b.at);
  const weight = inRange.length > 1 ? line(inRange.map((p) => ({ at: Math.min(Math.max(p.at, t0), t1), v: p.weightLb }))) : [];
  const pts = (arr: Array<{ x: number; y: number }>) => arr.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return (
    <View style={{ height: h, marginTop: 12 }} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityLabel="Chair stands and weight since your baseline">
      {w > 0 ? (
        <Svg width={w} height={h}>
          {weight.length > 1 ? (
            <Polyline points={pts(weight)} fill="none" stroke={colors.flame} strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" />
          ) : null}
          <Polyline points={pts(stands)} fill="none" stroke={colors.blue} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
          {stands.map((p, i) => (
            <Circle key={i} cx={p.x} cy={p.y} r={4.5} fill={colors.blue} stroke="#fff" strokeWidth={2} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  stepBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  stepValue: { color: colors.text, fontSize: 64, lineHeight: 72, fontFamily: font.heavy, letterSpacing: -2, textAlign: 'center', minWidth: 130, padding: 0 },
  stepUnit: { color: colors.text2, fontSize: 15, fontFamily: font.semibold, marginTop: -2 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  numText: { color: colors.blueText, fontSize: 13, fontFamily: font.heavy },
  stepText: { flex: 1, color: colors.text, fontSize: 15, fontFamily: font.regular, lineHeight: 21 },
  testRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  tile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  testTitle: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  testSub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 2 },
  why: { marginTop: 14, padding: 14, borderRadius: 14, backgroundColor: colors.blueSoft },
  whyText: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20 },
  hint: { color: colors.text3, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 16 },
  clockWrap: { alignItems: 'center', marginVertical: 28 },
  clock: { color: colors.text, fontSize: 80, lineHeight: 88, fontFamily: font.heavy, letterSpacing: -2 },
  clockSub: { color: colors.text2, fontSize: 15, fontFamily: font.semibold },
  next: { color: colors.text3, fontSize: 13.5, fontFamily: font.regular, textAlign: 'center', marginTop: 20 },
  seg: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: 14, padding: 4, marginTop: 22 },
  segBtn: { flex: 1, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.blue },
  segText: { color: colors.text2, fontSize: 15, fontFamily: font.bold },
  date: { color: colors.text2, fontSize: 15, fontFamily: font.regular, marginTop: 6 },
  resultRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingVertical: 12 },
  resultV: { color: colors.text, fontSize: 28, fontFamily: font.heavy, letterSpacing: -0.6, minWidth: 64 },
  resultK: { flex: 1, color: colors.text2, fontSize: 15, fontFamily: font.regular },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chartLabel: { color: colors.text2, fontSize: 13.5, fontFamily: font.semibold },
  chartBig: { color: colors.text, fontSize: 30, fontFamily: font.heavy, letterSpacing: -0.8, marginTop: 2 },
  legend: { flexDirection: 'row', gap: 16, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: colors.text2, fontSize: 13, fontFamily: font.semibold },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    fontSize: 13.5,
    fontFamily: font.bold,
  },
});
