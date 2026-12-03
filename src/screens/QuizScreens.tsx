import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Icon, type IconName } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Eyebrow, GButton, H1, Lede, Screen } from '../components/ui';
import { Wheel } from '../components/Wheel';
import { useStore, type Profile } from '../store';
import { DAY_LABELS } from '../lib/dates';
import { MEDS, OTHER_MED, medFormOf, pillHasWait } from '../lib/meds';
import {
  AGE_BANDS,
  HARDEST,
  TRAIN_OPTIONS,
  goalRange,
  heightText,
  kg,
  lb,
  leanShare,
  lossSplit,
} from '../lib/plan';
import { weightAmount } from '../lib/units';
import { track } from '../lib/analytics';
import { OTHER_MAX, cleanOther, heardFromAttribution, heardFromOrder, type HeardFromKey } from '../lib/heardFrom';
import { tagHeardFrom } from '../lib/purchases';
import type { RootStackParamList } from '../nav';
import { Field } from '../components/Field';
import { SourcesLink } from '../components/SourcesLink';

type P<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

const STEPS = 7;

/** Back button and the 7-part progress bar at the top of every quiz step. */
function QuizHeader({ step, onBack }: { step: number; onBack: () => void }) {
  return (
    <>
      <View style={s.head}>
        <BackButton onPress={onBack} />
        <View style={s.bars} accessible accessibilityLabel={`Step ${step} of ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={[s.bar, i < step && { backgroundColor: colors.blue }]} />
          ))}
        </View>
      </View>
      <Eyebrow style={{ marginTop: 22 }}>
        Step {step} of {STEPS}
      </Eyebrow>
    </>
  );
}

function Check({ on, round = true }: { on: boolean; round?: boolean }) {
  return (
    <View style={[s.check, !round && { borderRadius: 7 }, on && { backgroundColor: colors.blue, borderColor: colors.blue }]}>
      {on ? <Icon name="checkmark" size={15} color="#fff" /> : null}
    </View>
  );
}

function Chip({ label, on, onPress, style }: { label: string; on: boolean; onPress: () => void; style?: object }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => [s.chip, on && s.chipOn, pressed && { opacity: 0.85 }, style]}
    >
      <Text style={[s.chipText, on && s.chipTextOn]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/* ---------- 1. Medication ---------- */

export function QuizMedScreen({ navigation }: P<'QuizMed'>) {
  const setProfile = useStore((st) => st.setProfile);
  const [med, setMed] = useState<string | null>(null);
  const [otherName, setOtherName] = useState('');
  const pick = (name: string) => setMed(name);
  const next = () => {
    if (!med) return;
    const name = med === OTHER_MED ? otherName.trim() || 'your GLP-1' : med;
    const form = medFormOf(med);
    // App Review 1.4.2: onboarding never asks for a dose. People can add the dose their
    // prescriber set later, when they log a shot or pill.
    setProfile({ med: name, medForm: form });
    // A typed name stays on the phone; analytics only learns that "other" was picked.
    track('quiz_step', { step: 1, med: med === OTHER_MED ? 'other' : med, form });
    navigation.navigate(form === 'pill' ? 'QuizPillTime' : 'QuizShot');
  };
  const group = (title: string, names: string[]) => (
    <>
      <Text style={s.group}>{title}</Text>
      {MEDS.filter(([n]) => names.includes(n)).map(([name, sub]) => {
        const on = med === name;
        return (
          <Pressable
            key={name}
            onPress={() => pick(name)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[s.opt, on && s.optOn]}
          >
            <View style={s.optRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.optTitle}>{name}</Text>
                <Text style={s.optSub}>{sub}</Text>
              </View>
              <Check on={on} />
            </View>
          </Pressable>
        );
      })}
    </>
  );
  return (
    <Screen scroll>
      <QuizHeader step={1} onBack={() => navigation.goBack()} />
      <H1>Which medication are you on?</H1>
      {group('Weekly shot', ['Zepbound', 'Mounjaro', 'Wegovy', 'Ozempic'])}
      {group('Daily pill', ['Wegovy pill', 'Foundayo'])}
      <Pressable
        onPress={() => pick(OTHER_MED)}
        accessibilityRole="radio"
        accessibilityState={{ selected: med === OTHER_MED }}
        style={[s.opt, { marginTop: 10 }, med === OTHER_MED && s.optOn]}
      >
        <View style={s.optRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.optTitle}>{OTHER_MED}</Text>
            <Text style={s.optSub}>compounded, or another GLP-1</Text>
          </View>
          <Check on={med === OTHER_MED} />
        </View>
        {med === OTHER_MED ? (
          <Field
            value={otherName}
            onChangeText={setOtherName}
            placeholder="What are you taking? e.g. compounded semaglutide"
            placeholderTextColor={colors.text3}
            autoCapitalize="none"
            maxLength={40}
            returnKeyType="done"
            style={s.input}
          />
        ) : null}
      </Pressable>
      <GButton title={med ? 'Continue' : 'Pick your medication'} disabled={!med} onPress={next} style={{ marginTop: 22 }} />
    </Screen>
  );
}

/* ---------- 2. Shot day (shots) ---------- */

export function QuizShotScreen({ navigation }: P<'QuizShot'>) {
  const profile = useStore((st) => st.profile);
  const setProfile = useStore((st) => st.setProfile);
  // Nothing is pre-selected: the stored default must not show as an answer the user never gave.
  const [picked, setPicked] = useState(false);
  return (
    <Screen>
      <QuizHeader step={2} onBack={() => navigation.goBack()} />
      <H1>Which day do you take your shot?</H1>
      <Lede>
        Your medicine peaks within about 3 days of each shot, so Keep plans around it: your streak is safe on shot day, with tips for days you're less hungry.
      </Lede>
      <SourcesLink topic="shot" style={{ marginTop: 6 }} />
      <View style={s.days}>
        {DAY_LABELS.map((d, i) => (
          <Chip
            key={d}
            label={d}
            on={picked && profile.shotDay === i}
            onPress={() => {
              setProfile({ shotDay: i });
              setPicked(true);
            }}
            style={s.dayChip}
          />
        ))}
      </View>
      <View style={{ marginTop: 'auto' }}>
        <GButton
          title={picked ? 'Continue' : 'Pick your shot day'}
          disabled={!picked}
          onPress={() => {
            track('quiz_step', { step: 2 });
            navigation.navigate('QuizAbout');
          }}
        />
      </View>
    </Screen>
  );
}

/* ---------- 2. Pill time (pills) ---------- */

const PILL_TIMES = ['06:00', '06:30', '07:00', '07:30', '08:00'];
const MORE_TIMES = ['05:00', '05:30', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00'];

/** "07:00" as "7:00". */
export function clockLabel(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${Number(h)}:${m}`;
}

export function QuizPillTimeScreen({ navigation }: P<'QuizPillTime'>) {
  const med = useStore((st) => st.profile.med);
  const setProfile = useStore((st) => st.setProfile);
  const [time, setTime] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const wait = pillHasWait(med);
  const rules: Array<[IconName, string, string]> = [
    ['sunny-outline', 'Empty stomach, first thing', 'Before food, coffee or other medicines'],
    ['water-outline', 'Up to 4 oz of plain water', 'About half a glass. No other drinks.'],
    ['timer-outline', 'Wait at least 30 minutes', 'Before food, drinks or other medicines. Keep times it and tells you when to eat'],
  ];
  return (
    <Screen scroll>
      <QuizHeader step={2} onBack={() => navigation.goBack()} />
      <H1>When do you take your pill?</H1>
      <Lede>Pick the time you usually wake up. We remind you then, and plan breakfast around it.</Lede>
      <View style={s.days}>
        {(more ? [...PILL_TIMES, ...MORE_TIMES].sort() : PILL_TIMES).map((t) => (
          <Chip key={t} label={clockLabel(t)} on={time === t} onPress={() => setTime(t)} style={s.timeChip} />
        ))}
      </View>
      {!more ? (
        <Pressable onPress={() => setMore(true)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: 14 }}>
          <Text style={s.link}>Another time</Text>
        </Pressable>
      ) : null}
      {wait ? (
        <View style={s.rules}>
          <Text style={s.rulesTitle}>How the Wegovy pill works best</Text>
          {rules.map(([icon, title, sub], i) => (
            <View key={title} style={[s.ruleRow, i > 0 && s.sep]}>
              <View style={s.ruleIcon}>
                <Icon name={icon} size={18} color={colors.blueText} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.ruleTitle}>{title}</Text>
                <Text style={s.ruleSub}>{sub}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={s.fine}>
        {wait ? '' : `On ${med} there are no timing rules, so this step just sets a daily reminder. `}Always follow your prescriber and the medicine guide.
      </Text>
      <SourcesLink topic="pills" style={{ marginTop: 4 }} />
      <GButton
        title={time ? 'Continue' : 'Pick a time'}
        disabled={!time}
        onPress={() => {
          setProfile({ pillTime: time });
          track('quiz_step', { step: 2, pill: true });
          navigation.navigate('QuizAbout');
        }}
        style={{ marginTop: 22 }}
      />
    </Screen>
  );
}

/* ---------- 3. Sex and age ---------- */

export function QuizAboutScreen({ navigation }: P<'QuizAbout'>) {
  const setProfile = useStore((st) => st.setProfile);
  const [sex, setSex] = useState<Profile['sex']>(null);
  const [age, setAge] = useState<string | null>(null);
  const share = sex === 'female' ? '10 to 15%' : sex === 'male' ? '20 to 25%' : '10 to 25%';
  const who = sex === 'female' ? ' for women' : sex === 'male' ? ' for men' : ', depending on sex';
  return (
    <Screen scroll>
      <QuizHeader step={3} onBack={() => navigation.goBack()} />
      <H1>A bit about you</H1>
      <Lede>Muscle and calorie needs change with sex and age. Two taps keep your numbers accurate.</Lede>
      <Text style={s.label}>Sex</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Chip label="Female" on={sex === 'female'} onPress={() => setSex('female')} style={s.sexChip} />
        <Chip label="Male" on={sex === 'male'} onPress={() => setSex('male')} style={s.sexChip} />
      </View>
      <Pressable
        onPress={() => setSex('unspecified')}
        accessibilityRole="button"
        accessibilityState={{ selected: sex === 'unspecified' }}
        hitSlop={8}
        style={[s.preferNot, sex === 'unspecified' && s.preferNotOn]}
      >
        <Text style={[s.preferNotText, sex === 'unspecified' && { color: colors.blueText, fontFamily: font.bold }]}>Prefer not to say</Text>
      </Pressable>
      <Text style={s.label}>Age</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {AGE_BANDS.map((a) => (
          <Chip key={a} label={a} on={age === a} onPress={() => setAge(a)} style={{ flex: 1, paddingHorizontal: 0 }} />
        ))}
      </View>
      <View style={s.callout}>
        <Icon name="body-outline" size={19} color={colors.blueText} style={{ marginTop: 1 }} />
        <View style={{ flex: 1 }}>
          <Text style={s.calloutText}>
            Without strength training, models suggest muscle is about{' '}
            <Text style={{ fontFamily: font.bold, color: colors.text }}>{share} of the weight lost</Text>
            {who}. Your protein and strength plan are set with that in mind.
          </Text>
          <Text style={s.source}>2025 joint GLP-1 nutrition advisory (ACLM, ASN, OMA, TOS)</Text>
          <SourcesLink topic="lean-mass" style={{ marginTop: 4 }} />
        </View>
      </View>
      <GButton
        title="Continue"
        disabled={!sex || !age}
        onPress={() => {
          setProfile({ sex, ageBand: age });
          // Sex and age stay on the phone; analytics only learns the step was done.
          track('quiz_step', { step: 3 });
          navigation.navigate('QuizWeight');
        }}
        style={{ marginTop: 24 }}
      />
    </Screen>
  );
}

/* ---------- 4. Height and weight ---------- */

const IN_RANGE = Array.from({ length: 84 - 54 + 1 }, (_, i) => 54 + i);
const CM_RANGE = Array.from({ length: 213 - 137 + 1 }, (_, i) => 137 + i);
const LB_RANGE = Array.from({ length: 450 - 90 + 1 }, (_, i) => 90 + i);
const KG_RANGE = Array.from({ length: 204 - 41 + 1 }, (_, i) => 41 + i);

function nearestIndex(values: number[], v: number): number {
  let best = 0;
  values.forEach((x, i) => {
    if (Math.abs(x - v) < Math.abs(values[best] - v)) best = i;
  });
  return best;
}

export function QuizWeightScreen({ navigation }: P<'QuizWeight'>) {
  const profile = useStore((st) => st.profile);
  const setProfile = useStore((st) => st.setProfile);
  const metric = profile.unit === 'kg';
  const startHeight = profile.heightIn ?? (profile.sex === 'male' ? 69 : profile.sex === 'female' ? 64 : 66);
  const [heightIn, setHeightIn] = useState(startHeight);
  const [weightLb, setWeightLb] = useState(profile.weightLb);

  const hValues = metric ? CM_RANGE : IN_RANGE;
  const wValues = metric ? KG_RANGE : LB_RANGE;
  const hIndex = nearestIndex(hValues, metric ? heightIn * 2.54 : heightIn);
  const wIndex = nearestIndex(wValues, metric ? kg(weightLb) : weightLb);
  const hItems = useMemo(() => hValues.map((v) => (metric ? `${v} cm` : heightText(v, 'lb'))), [metric]); // eslint-disable-line react-hooks/exhaustive-deps
  const wItems = useMemo(() => wValues.map((v) => `${v} ${metric ? 'kg' : 'lb'}`), [metric]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Screen scroll>
      <QuizHeader step={4} onBack={() => navigation.goBack()} />
      <H1>Your height and weight</H1>
      <Lede>Keep uses these to set your daily calorie and protein goals.</Lede>
      <View style={s.unitRow} accessibilityRole="tablist">
        {(['lb', 'kg'] as const).map((u) => (
          <Pressable
            key={u}
            onPress={() => setProfile({ unit: u })}
            accessibilityRole="tab"
            accessibilityState={{ selected: profile.unit === u }}
            style={[s.unitBtn, profile.unit === u && s.unitOn]}
          >
            <Text style={[s.unitText, profile.unit === u && { color: '#fff' }]}>{u === 'lb' ? 'ft · lb' : 'cm · kg'}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 18 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.wheelLabel}>Height</Text>
          <Wheel
            items={hItems}
            index={hIndex}
            onChange={(i) => setHeightIn(metric ? hValues[i] / 2.54 : hValues[i])}
            label="Height"
            testID="wheel-height"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.wheelLabel}>Weight</Text>
          <Wheel
            items={wItems}
            index={wIndex}
            onChange={(i) => setWeightLb(metric ? Math.round(lb(wValues[i]) * 10) / 10 : wValues[i])}
            label="Weight"
            testID="wheel-weight"
          />
        </View>
      </View>
      <GButton
        title="Continue"
        onPress={() => {
          setProfile({ heightIn: Math.round(heightIn * 10) / 10, weightLb });
          track('quiz_step', { step: 4, unit: profile.unit });
          navigation.navigate('QuizTarget');
        }}
        style={{ marginTop: 22 }}
      />
    </Screen>
  );
}

/* ---------- 5. Goal weight ---------- */

export function QuizTargetScreen({ navigation }: P<'QuizTarget'>) {
  const profile = useStore((st) => st.profile);
  const setProfile = useStore((st) => st.setProfile);
  const unit = profile.unit;
  const range = goalRange(profile.weightLb, profile.heightIn);
  const [goal, setGoal] = useState(profile.goalLb !== null ? Math.min(range.max, Math.max(range.min, profile.goalLb)) : range.start);
  const split = lossSplit(profile.weightLb, goal, profile.med);
  const lean = leanShare(profile.med);
  const pct = ((split.loss / profile.weightLb) * 100).toFixed(1).replace(/\.0$/, '');
  const show = (v: number) => weightAmount(v, unit);
  // Already within 5 lb of a healthy BMI for their height: there's nothing to lose, so the plan holds today's weight.
  if (!range.room) {
    return (
      <Screen scroll>
        <QuizHeader step={5} onBack={() => navigation.goBack()} />
        <H1>You're already at a healthy weight</H1>
        <Lede>For your height, losing more would take you below a healthy BMI. Your plan will hold your weight and protect your muscle instead.</Lede>
        <View style={s.callout}>
          <Icon name="shield-checkmark-outline" size={19} color={colors.blueText} style={{ marginTop: 1 }} />
          <Text style={[s.calloutText, { flex: 1 }]}>Calories set to what you burn, plus your protein goal and 3 short strength sessions a week.</Text>
        </View>
        <Text style={s.fine}>Weight not right? Go back a step to change it.</Text>
        <SourcesLink topic="calories" style={{ marginTop: 6 }} />
        <GButton
          title="Continue"
          onPress={() => {
            setProfile({ goalLb: profile.weightLb });
            track('quiz_step', { step: 5, hold: true });
            navigation.navigate('QuizTrain');
          }}
          style={{ marginTop: 24 }}
        />
      </Screen>
    );
  }
  // Only one goal fits (the healthy floor sits right at 5 lb down): a slider with nowhere to go looks broken.
  const fixed = range.max <= range.min;
  return (
    <Screen scroll>
      <QuizHeader step={5} onBack={() => navigation.goBack()} />
      <H1>What's your goal weight?</H1>
      <Lede>We size your plan to the loss ahead.</Lede>
      <Text style={s.goalBig} testID="goal-value">
        {show(goal)}
        <Text style={s.goalUnit}> {unit}</Text>
      </Text>
      <View style={s.goalPill}>
        <Text style={s.goalPillText}>
          −{show(split.loss)} {unit} · {pct}% of your weight
        </Text>
      </View>
      {fixed ? (
        <Text style={[s.scale, { textAlign: 'center', marginTop: 18 }]}>The lowest healthy weight for your height</Text>
      ) : (
        <>
          <Slider
            minimumValue={range.min}
            maximumValue={range.max}
            step={1}
            value={goal}
            onValueChange={(v: number) => setGoal(Math.round(v))}
            minimumTrackTintColor={colors.blue}
            maximumTrackTintColor={colors.lineStrong}
            thumbTintColor={colors.blue}
            accessibilityLabel="Goal weight"
            style={{ marginTop: 22 }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={s.scale}>
              {show(range.min)} {unit}
            </Text>
            <Text style={s.scale}>
              {show(range.max)} {unit}
            </Text>
          </View>
        </>
      )}
      <View style={s.stake}>
        <View style={{ flex: 1 }}>
          <Text style={s.stakeKey}>To lose</Text>
          <Text style={s.stakeValue}>
            {show(split.loss)} {unit}
          </Text>
        </View>
        <View style={s.stakeDivider} />
        <View style={{ flex: 1.2 }}>
          <Text style={s.stakeKey}>Lean mass at stake</Text>
          <Text style={[s.stakeValue, { color: colors.flame }]}>
            {show(split.lean)} {unit}
            <Text style={s.stakeTypical}> typical</Text>
          </Text>
        </View>
      </View>
      <Text style={s.stakeNote}>
        {lean.drugWord
          ? `On ${lean.drugWord}, ${lean.phrase} lost was lean mass in the ${lean.trial} trial.`
          : `In a major GLP-1 trial, ${lean.phrase} lost was lean mass.`}
      </Text>
      <SourcesLink topic="lean-mass" style={{ marginTop: 6 }} />
      <GButton
        title="Continue"
        onPress={() => {
          setProfile({ goalLb: goal });
          track('quiz_step', { step: 5 });
          navigation.navigate('QuizTrain');
        }}
        style={{ marginTop: 24 }}
      />
    </Screen>
  );
}

/* ---------- 6. Training ---------- */

const TRAIN_SUB: Record<string, string> = {
  'Not currently': 'We start you with short, easy sessions.',
  '1-2 times a week': 'Solid base. We build you up to 3.',
  '3+ times a week': 'Great. Your plan keeps you progressing.',
};

export function QuizTrainScreen({ navigation }: P<'QuizTrain'>) {
  const setProfile = useStore((st) => st.setProfile);
  const setStrengthPlan = useStore((st) => st.setStrengthPlan);
  const [train, setTrain] = useState<string | null>(null);
  const [where, setWhere] = useState<Profile['trainWhere']>(null);
  return (
    <Screen scroll>
      <QuizHeader step={6} onBack={() => navigation.goBack()} />
      <H1>How often do you strength train?</H1>
      <Lede>Your plan includes a 20-minute strength session, 3 times a week.</Lede>
      <View style={{ marginTop: 10 }}>
        {TRAIN_OPTIONS.map((t) => (
          <Pressable
            key={t}
            onPress={() => setTrain(t)}
            accessibilityRole="radio"
            accessibilityState={{ selected: train === t }}
            style={[s.opt, { marginTop: 10 }, train === t && s.optOn]}
          >
            <View style={s.optRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.optTitle}>{t}</Text>
                <Text style={s.optSub}>{TRAIN_SUB[t]}</Text>
              </View>
              <Check on={train === t} />
            </View>
          </Pressable>
        ))}
      </View>
      <Text style={s.label}>Where will you train?</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([
          ['home', 'At home'],
          ['gym', 'At a gym'],
          ['both', 'Both'],
        ] as const).map(([k, l]) => (
          <Chip key={k} label={l} on={where === k} onPress={() => setWhere(k)} style={{ flex: 1 }} />
        ))}
      </View>
      <GButton
        title="Continue"
        disabled={!train || !where}
        onPress={() => {
          if (!train || !where) return;
          setProfile({ train, trainWhere: where });
          // Both: start at home (no equipment needed); the Strength tab switches plans anytime.
          setStrengthPlan({ where: where === 'gym' ? 'gym' : 'home', level: train === '3+ times a week' ? 2 : 1 });
          track('quiz_step', { step: 6, where });
          navigation.navigate('QuizGoal');
        }}
        style={{ marginTop: 24 }}
      />
    </Screen>
  );
}

/* ---------- 7. Hardest so far ---------- */

const NOTHING_YET = HARDEST[HARDEST.length - 1][0];

export function QuizGoalScreen({ navigation }: P<'QuizGoal'>) {
  const setProfile = useStore((st) => st.setProfile);
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (label: string) =>
    setPicked((cur) => {
      if (cur.includes(label)) return cur.filter((x) => x !== label);
      // "Nothing yet" and the problems are either-or.
      if (label === NOTHING_YET) return [label];
      return [...cur.filter((x) => x !== NOTHING_YET), label];
    });
  return (
    <Screen scroll>
      <QuizHeader step={7} onBack={() => navigation.goBack()} />
      <H1>What's been hardest so far?</H1>
      <Lede>Pick all that apply. Your plan adds help for each one.</Lede>
      <View style={{ marginTop: 12, gap: 8 }}>
        {HARDEST.map(([label]) => {
          const on = picked.includes(label);
          return (
            <Pressable
              key={label}
              onPress={() => toggle(label)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[s.opt, s.optRow, { paddingVertical: 14 }, on && s.optOn]}
            >
              <Text style={[s.optTitle, { flex: 1, fontSize: 15.5 }]}>{label}</Text>
              <Check on={on} round={false} />
            </Pressable>
          );
        })}
      </View>
      <GButton
        title={picked.length ? 'Continue' : 'Pick at least one'}
        disabled={picked.length === 0}
        onPress={() => {
          setProfile({ hardest: picked, goal: picked.join('; ') });
          track('quiz_step', { step: 7, count: picked.length });
          navigation.navigate('Computing');
        }}
        style={{ marginTop: 22 }}
      />
    </Screen>
  );
}

/* ---------- After the account: where they heard about Keep ---------- */

const HEARD_ICON: Record<HeardFromKey, IconName> = {
  tiktok: 'logo-tiktok',
  instagram: 'logo-instagram',
  facebook: 'logo-facebook',
  youtube: 'logo-youtube',
  app_store: 'logo-app-store',
  friend: 'people-outline',
  community: 'chatbubbles-outline',
  doctor: 'stethoscope-outline',
  other: 'ellipsis-horizontal',
};

/**
 * Asked once, between creating the account and seeing the plan: past the sign-up drop-off, and
 * before the paywall, so people who don't subscribe answer too. Skip stays in reach at the top and
 * Continue at the bottom, however far the list scrolls.
 */
export function HeardFromScreen({ navigation }: P<'HeardFrom'>) {
  const setProfile = useStore((st) => st.setProfile);
  const [options] = useState(() => heardFromOrder());
  const [picked, setPicked] = useState<HeardFromKey | null>(null);
  const [other, setOther] = useState('');
  const list = useRef<ScrollView>(null);
  const finish = (answer: HeardFromKey | 'skipped') => {
    const typed = answer === 'other' ? cleanOther(other) : null;
    setProfile({ heardFrom: answer, heardFromOther: typed });
    // Analytics only learns the channel; anything typed stays with the account and RevenueCat.
    track('heard_from', { source: answer });
    if (answer !== 'skipped') {
      const { mediaSource, answer: words } = heardFromAttribution(answer, typed);
      tagHeardFrom(mediaSource, words).catch(() => {});
    }
    navigation.replace('Reveal');
  };
  return (
    <Screen>
      <View style={s.heardHead}>
        <Eyebrow>Quick question</Eyebrow>
        <Pressable onPress={() => finish('skipped')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip this question">
          <Text style={s.skip}>Skip</Text>
        </Pressable>
      </View>
      <ScrollView
        ref={list}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        // The "Other" box and then the keyboard shrink the list; keep the picked "Other" row in view.
        onLayout={() => {
          if (picked === 'other') list.current?.scrollToEnd({ animated: true });
        }}
      >
        <H1>Where did you hear about Keep?</H1>
        <Lede>It helps us reach more people like you.</Lede>
        <View style={{ marginTop: 18, gap: 8 }} accessibilityRole="radiogroup">
          {options.map(({ key, label }) => {
            const on = picked === key;
            return (
              <Pressable
                key={key}
                onPress={() => setPicked(key)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [s.opt, s.optRow, s.heardRow, on && s.optOn, pressed && !on && { opacity: 0.85 }]}
              >
                <View style={[s.heardIcon, on && { backgroundColor: colors.surface }]}>
                  <Icon name={HEARD_ICON[key]} size={20} color={on ? colors.blueText : colors.text} />
                </View>
                <Text style={[s.optTitle, { flex: 1, fontSize: 15.5 }]}>{label}</Text>
                <Check on={on} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      {/* Sits above Continue, so the keyboard lifts both and nothing hides behind it. */}
      {picked === 'other' ? (
        <Field
          value={other}
          onChangeText={setOther}
          placeholder="Where was it? e.g. a podcast"
          placeholderTextColor={colors.text3}
          maxLength={OTHER_MAX}
          autoFocus
          returnKeyType="done"
          style={[s.input, { marginTop: 4 }]}
        />
      ) : null}
      <GButton title={picked ? 'Continue' : 'Pick one'} disabled={!picked} onPress={() => picked && finish(picked)} style={{ marginTop: 12 }} />
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bars: { flex: 1, flexDirection: 'row', gap: 5 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.track },
  group: { color: colors.text2, fontSize: 13.5, fontFamily: font.bold, marginTop: 20, marginBottom: 2 },
  opt: { padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, marginTop: 8 },
  optOn: { borderColor: colors.blue, borderWidth: 1.5, backgroundColor: colors.blueSoft },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  optTitle: { color: colors.text, fontSize: 16.5, fontFamily: font.bold },
  optSub: { color: colors.text2, fontSize: 14, fontFamily: font.regular, marginTop: 2 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    marginTop: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 13,
    color: colors.text,
    fontSize: 15.5,
    fontFamily: font.regular,
  },
  chip: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { borderColor: colors.blue, borderWidth: 1.5, backgroundColor: colors.blueSoft },
  chipText: { color: colors.text, fontSize: 15, fontFamily: font.semibold },
  chipTextOn: { color: colors.blueText, fontFamily: font.bold },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 24 },
  dayChip: { flexGrow: 1, flexBasis: '12%', paddingHorizontal: 0 },
  timeChip: { flexGrow: 1, flexBasis: '17%', paddingHorizontal: 0 },
  link: { color: colors.blueText, fontSize: 15, fontFamily: font.bold },
  rules: { marginTop: 20, padding: 16, borderRadius: 18, backgroundColor: colors.blueSoft, borderWidth: 1, borderColor: 'rgba(47,99,238,0.25)' },
  rulesTitle: { color: colors.blueText, fontSize: 14, fontFamily: font.bold, marginBottom: 6 },
  ruleRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(47,99,238,0.25)' },
  ruleIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  ruleTitle: { color: colors.text, fontSize: 15, fontFamily: font.bold },
  ruleSub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 1, lineHeight: 18 },
  fine: { color: colors.text3, fontSize: 13, fontFamily: font.regular, lineHeight: 18, marginTop: 14 },
  label: { color: colors.text, fontSize: 15, fontFamily: font.bold, marginTop: 24, marginBottom: 10 },
  sexChip: { flex: 1, minHeight: 50 },
  preferNot: { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 8 },
  preferNotOn: { backgroundColor: colors.blueSoft, paddingHorizontal: 10 },
  preferNotText: { color: colors.text2, fontSize: 15, fontFamily: font.semibold },
  callout: { flexDirection: 'row', gap: 10, marginTop: 24, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft },
  calloutText: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20 },
  source: { color: colors.text3, fontSize: 12, fontFamily: font.regular, marginTop: 6, lineHeight: 16 },
  unitRow: { flexDirection: 'row', alignSelf: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 4, marginTop: 22 },
  unitBtn: { paddingVertical: 8, paddingHorizontal: 18, borderRadius: 9 },
  unitOn: { backgroundColor: colors.blue },
  unitText: { color: colors.text2, fontSize: 14.5, fontFamily: font.bold },
  wheelLabel: { color: colors.text2, fontSize: 13.5, fontFamily: font.semibold, textAlign: 'center', marginBottom: 8 },
  goalBig: { color: colors.text, fontSize: 64, fontFamily: font.heavy, letterSpacing: -2, textAlign: 'center', marginTop: 26 },
  goalUnit: { color: colors.text2, fontSize: 22, fontFamily: font.bold, letterSpacing: 0 },
  goalPill: { alignSelf: 'center', marginTop: 6, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.blueSoft },
  goalPillText: { color: colors.blueText, fontSize: 14, fontFamily: font.bold },
  scale: { color: colors.text3, fontSize: 13, fontFamily: font.regular },
  stake: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 20,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  stakeDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.lineStrong },
  stakeKey: { color: colors.text2, fontSize: 13, fontFamily: font.semibold },
  stakeValue: { color: colors.text, fontSize: 26, fontFamily: font.heavy, letterSpacing: -0.6, marginTop: 2 },
  stakeTypical: { color: colors.text2, fontSize: 14, fontFamily: font.semibold, letterSpacing: 0 },
  stakeNote: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 10 },
  heardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  skip: { color: colors.text2, fontSize: 15, fontFamily: font.semibold },
  heardRow: { marginTop: 0, paddingVertical: 10, paddingHorizontal: 14 },
  heardIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
});
