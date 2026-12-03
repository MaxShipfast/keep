import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Art } from '../components/Art';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Card, Eyebrow, GButton, H1, Lede, OptionCard, Screen, SheetHeader } from '../components/ui';
import { ExerciseFrames, ExerciseThumb } from '../components/Exercise';
import { useSecondsLeft } from '../components/countdown';
import { useStore, liftsLast7 } from '../store';
import {
  EXERCISES,
  PLANS,
  WEEKLY_LIFT_TARGET,
  nextWorkout,
  planDef,
  rxAmount,
  rxLine,
  workoutName,
  type Level,
  type Place,
  type Rx,
} from '../lib/strength';
import { confirmAction } from '../lib/confirm';
import { track } from '../lib/analytics';
import { askForReviewSoon } from '../lib/review';
import type { RootStackParamList } from '../nav';

type P<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

function buzz() {
  try {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } catch {
    // No haptics on this device.
  }
}

/* ---------- Choose your plan ---------- */

export function StrengthPlanScreen({ navigation }: P<'StrengthPlan'>) {
  const plan = useStore((st) => st.strengthPlan);
  const setStrengthPlan = useStore((st) => st.setStrengthPlan);
  const [where, setWhere] = useState<Place>(plan.where);
  const [level, setLevel] = useState<Level>(plan.level);
  const changed = where !== plan.where || level !== plan.level;
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Strength plan</Eyebrow>
      <H1>Choose your plan</H1>
      <Lede>Pick where you train and a level. Your two workouts stay the same every week.</Lede>
      <View style={s.seg} accessibilityRole="tablist">
        {(['home', 'gym'] as const).map((w) => (
          <Pressable
            key={w}
            onPress={() => setWhere(w)}
            accessibilityRole="tab"
            accessibilityState={{ selected: where === w }}
            style={[s.segBtn, where === w && s.segOn]}
          >
            <Text style={[s.segText, where === w && { color: '#fff' }]}>{w === 'home' ? 'At home' : 'At a gym'}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.label}>Level</Text>
      {([1, 2, 3] as const).map((l) => (
        <OptionCard
          key={l}
          title={`Level ${l} · ${PLANS[where][l].title}`}
          sub={PLANS[where][l].sub}
          selected={level === l}
          onPress={() => setLevel(l)}
        />
      ))}
      <View style={s.note}>
        <Icon name="information-circle-outline" size={19} color={colors.blueText} />
        <Text style={s.noteText}>
          <Text style={{ fontFamily: font.bold, color: colors.text }}>Your plan never changes on its own. </Text>
          When every set feels easy for two weeks, move up a level. You can move back anytime.
        </Text>
      </View>
      <GButton
        title={changed ? `Use ${where === 'home' ? 'home' : 'gym'}, level ${level}` : 'Keep this plan'}
        onPress={() => {
          if (changed) {
            setStrengthPlan({ where, level });
            track('strength_plan_set', { where, level });
          }
          navigation.goBack();
        }}
        style={{ marginTop: 22 }}
      />
    </Screen>
  );
}

/* ---------- Workout overview ---------- */

export function WorkoutScreen({ navigation, route }: P<'Workout'>) {
  const plan = useStore((st) => st.strengthPlan);
  const def = planDef(plan);
  const w = route.params.workout;
  const moves = def.workouts[w];
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>
        {workoutName(w)} · {plan.where}, level {plan.level}
      </Eyebrow>
      <H1>
        {def.minutes} minutes, {moves.length} moves
      </H1>
      <Text style={s.lede}>
        {def.sets} sets of each move. Rest {def.restSec} seconds between sets.
        {plan.where === 'gym' ? ' Pick a weight you could lift 2 or 3 more times.' : ''}
      </Text>
      <Card style={{ marginTop: 16, paddingVertical: 4 }}>
        {moves.map((m, i) => (
          <Pressable
            key={`${m.ex}-${i}`}
            onPress={() => navigation.navigate('Move', { ex: m.ex, rx: m, sets: def.sets })}
            accessibilityRole="button"
            accessibilityHint="Shows how to do this move"
            style={({ pressed }) => [s.moveRow, i > 0 && s.sep, pressed && { opacity: 0.7 }]}
          >
            <ExerciseThumb ex={m.ex} />
            <View style={{ flex: 1 }}>
              <Text style={s.moveName}>{EXERCISES[m.ex].name}</Text>
              <Text style={s.moveMeta}>
                {rxLine(m, def.sets)} · {EXERCISES[m.ex].gear === 'None' ? 'No equipment' : EXERCISES[m.ex].kit}
              </Text>
            </View>
            <Icon name="chevron-forward" size={17} color={colors.text3} />
          </Pressable>
        ))}
      </Card>
      <GButton
        title="Start"
        onPress={() => {
          track('workout_started', { where: plan.where, level: plan.level, workout: w });
          navigation.replace('Player', { workout: w });
        }}
        style={{ marginTop: 20 }}
      />
    </Screen>
  );
}

/* ---------- One move, opened from the overview ---------- */

export function MoveScreen({ navigation, route }: P<'Move'>) {
  const { ex, rx, sets } = route.params;
  const e = EXERCISES[ex];
  return (
    <Screen scroll>
      <SheetHeader title={e.name} onClose={() => navigation.goBack()} />
      {rx && sets ? <Text style={s.sheetSub}>{rxLine(rx, sets)}</Text> : null}
      <ExerciseFrames ex={ex} style={{ marginTop: 16 }} />
      <Steps steps={e.steps} />
      <View style={s.easier}>
        <Text style={s.easierTitle}>Easier version</Text>
        <Text style={s.easierText}>{e.easier}</Text>
      </View>
      <Text style={s.kit}>You need: {e.kit.charAt(0).toLowerCase() + e.kit.slice(1)}.</Text>
    </Screen>
  );
}

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <View style={{ marginTop: 14, gap: 8 }}>
      {steps.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <View style={s.stepNum}>
            <Text style={s.stepNumText}>{i + 1}</Text>
          </View>
          <Text style={s.stepText}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

/* ---------- The workout, set by set ---------- */

function clock(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function unitLabel(rx: Rx): string {
  const u = rx.unit === 'sec' ? 'seconds' : 'reps';
  return rx.each ? `${u} each ${rx.each}` : u;
}

export function PlayerScreen({ navigation, route }: P<'Player'>) {
  const plan = useStore((st) => st.strengthPlan);
  const logSession = useStore((st) => st.logSession);
  const def = planDef(plan);
  const w = route.params.workout;
  const moves = def.workouts[w];

  const [move, setMove] = useState(0);
  const [set, setSet] = useState(1);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [holdEndsAt, setHoldEndsAt] = useState<number | null>(null);
  const [easier, setEasier] = useState(false);
  const setsDone = useRef(0);
  const movesDone = useRef(0);
  const startedAt = useRef(Date.now());
  const resting = restEndsAt !== null;
  const restLeft = useSecondsLeft(restEndsAt) ?? def.restSec;
  const holdLeft = useSecondsLeft(holdEndsAt);
  // The phone often sits on the floor mid-workout: keep the screen on so the timers stay in view.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });

  const rx = moves[move];
  const e = EXERCISES[rx.ex];
  const lastSet = set >= def.sets;
  const lastMove = move >= moves.length - 1;

  const finish = (early = false) => {
    const minutes = Math.max(1, Math.round((Date.now() - startedAt.current) / 60000));
    logSession({ at: Date.now(), where: plan.where, level: plan.level, workout: w, minutes, sets: setsDone.current, moves: movesDone.current });
    track('workout_done', { where: plan.where, level: plan.level, workout: w, minutes, early });
    navigation.replace('WorkoutDone', { workout: w, minutes, sets: setsDone.current, moves: movesDone.current });
  };

  const advance = () => {
    setRestEndsAt(null);
    setEasier(false);
    if (lastSet) {
      setMove((m) => m + 1);
      setSet(1);
    } else {
      setSet((x) => x + 1);
    }
  };

  const doneSet = () => {
    setHoldEndsAt(null);
    setsDone.current += 1;
    if (lastSet) movesDone.current += 1;
    if (lastSet && lastMove) {
      finish();
      return;
    }
    setRestEndsAt(Date.now() + def.restSec * 1000);
  };

  // Rest countdown; moves on by itself at zero.
  useEffect(() => {
    if (resting && restLeft <= 0) {
      buzz();
      advance();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resting, restLeft]);

  // Timer for holds such as the plank; the set counts as done at zero.
  useEffect(() => {
    if (holdLeft !== null && holdLeft <= 0) {
      buzz();
      doneSet();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdLeft]);

  const quit = () =>
    confirmAction({
      title: 'End this workout?',
      message: setsDone.current > 0 ? 'The sets you finished still count as a session.' : "You haven't finished a set yet, so nothing is saved.",
      confirm: 'End workout',
      destructive: setsDone.current === 0,
      onConfirm: () => (setsDone.current > 0 ? finish(true) : navigation.goBack()),
    });

  const nextRx = lastSet ? moves[move + 1] : rx;

  return (
    <Screen>
      <View style={s.playerHead}>
        <Pressable onPress={quit} accessibilityRole="button" accessibilityLabel="End workout" hitSlop={10} style={s.close}>
          <Icon name="close" size={20} color={colors.text2} />
        </Pressable>
        <Text style={s.moveOf}>
          Move {move + 1} of {moves.length}
        </Text>
        <Text style={s.setOf}>
          Set {set} of {def.sets}
        </Text>
      </View>

      {resting ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={[s.eyebrow, { textAlign: 'center' }]}>Rest</Text>
          <Text style={s.restClock} accessibilityLiveRegion="polite" accessibilityLabel={`${restLeft} seconds of rest left`}>
            {clock(restLeft)}
          </Text>
          <View style={s.upNext}>
            <ExerciseThumb ex={nextRx.ex} size={56} />
            <View style={{ flex: 1 }}>
              <Text style={s.upNextKicker}>{lastSet ? 'Next move' : `Next: set ${set + 1} of ${def.sets}`}</Text>
              <Text style={s.moveName}>{EXERCISES[nextRx.ex].name}</Text>
              <Text style={s.moveMeta}>
                {rxAmount(nextRx)} {nextRx.unit === 'sec' ? '' : 'reps'}
              </Text>
            </View>
          </View>
          <GButton title="Skip rest" onPress={advance} style={{ marginTop: 24 }} />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <ExerciseFrames ex={rx.ex} style={{ marginTop: 14 }} />
          <Text style={s.exName}>{e.name}</Text>
          <View style={s.amountRow}>
            <Text style={s.amount} testID="player-amount">
              {holdLeft !== null ? holdLeft : rx.reps}
            </Text>
            <Text style={s.amountUnit}>{holdLeft !== null ? 'seconds left' : unitLabel(rx)}</Text>
          </View>
          <View style={s.sets}>
            {Array.from({ length: def.sets }, (_, i) => (
              <View key={i} style={[s.setBar, i < set && { backgroundColor: colors.blue }]} />
            ))}
          </View>
          {easier ? (
            <View style={[s.easier, { marginTop: 14 }]}>
              <Text style={s.easierTitle}>Easier version</Text>
              <Text style={s.easierText}>{e.easier}</Text>
            </View>
          ) : (
            <Steps steps={e.steps} />
          )}
          <View style={{ flex: 1 }} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => setEasier((v) => !v)}
              accessibilityRole="button"
              style={({ pressed }) => [s.secondary, pressed && { opacity: 0.8 }]}
            >
              <Text style={s.secondaryText}>{easier ? 'Show steps' : 'Easier version'}</Text>
            </Pressable>
            <View style={{ flex: 1.4 }}>
              {rx.unit === 'sec' && holdLeft === null ? (
                <GButton title={`Start ${rx.reps} s timer`} onPress={() => setHoldEndsAt(Date.now() + rx.reps * 1000)} />
              ) : (
                <GButton title={lastSet && lastMove ? 'Finish workout' : 'Done set'} onPress={doneSet} />
              )}
            </View>
          </View>
        </View>
      )}
    </Screen>
  );
}

/* ---------- Session done ---------- */

export function WorkoutDoneScreen({ navigation, route }: P<'WorkoutDone'>) {
  const plan = useStore((st) => st.strengthPlan);
  const sessions = useStore((st) => st.sessions);
  const liftDates = useStore((st) => st.liftDates);
  const { workout, minutes, sets, moves } = route.params;
  const week = liftsLast7({ liftDates });
  const next = nextWorkout(sessions);
  // popTo goes back to the tabs already in the stack; navigate would stack a second copy (React Navigation 7).
  const home = () => navigation.popTo('Home', { screen: 'Today' });
  // A finished session is a win: Apple's rating prompt may follow once the screen has shown (lib/review).
  useEffect(() => askForReviewSoon('workout_done', 1200), []);
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={s.doneIcon}>
          <Art name="party" size={58} />
        </View>
        <H1 style={{ textAlign: 'center', marginTop: 20 }}>Session done</H1>
        <Text style={[s.lede, { textAlign: 'center' }]}>
          {workoutName(workout)} · {plan.where}, level {plan.level}
        </Text>
        <View style={s.stats}>
          {[
            [String(minutes), minutes === 1 ? 'minute' : 'minutes'],
            [String(moves), moves === 1 ? 'move' : 'moves'],
            [String(sets), sets === 1 ? 'set' : 'sets'],
          ].map(([v, k]) => (
            <View key={k} style={s.stat}>
              <Text style={s.statV}>{v}</Text>
              <Text style={s.statK}>{k}</Text>
            </View>
          ))}
        </View>
        <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={[s.weekTile, week >= WEEKLY_LIFT_TARGET && { backgroundColor: colors.greenSoft }]}>
            <Text style={[s.weekTileText, week >= WEEKLY_LIFT_TARGET && { color: colors.green }]}>
              {Math.min(week, WEEKLY_LIFT_TARGET)}/{WEEKLY_LIFT_TARGET}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.moveName}>Strength, last 7 days</Text>
            <Text style={s.moveMeta}>Counts toward your Muscle Guard score. Next: {workoutName(next)}.</Text>
          </View>
        </Card>
        <View style={[s.note, { marginTop: 12 }]}>
          <Icon name="nutrition-outline" size={19} color={colors.blueText} />
          <Text style={s.noteText}>
            <Text style={{ fontFamily: font.bold, color: colors.text }}>Next meal: </Text>
            25 to 40 g of protein helps your muscles use this session.
          </Text>
        </View>
      </View>
      <GButton title="Back to today" onPress={home} />
    </Screen>
  );
}

const s = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: 14, padding: 4, marginTop: 22 },
  segBtn: { flex: 1, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.blue },
  segText: { color: colors.text2, fontSize: 15, fontFamily: font.bold },
  label: { color: colors.text2, fontSize: 14, fontFamily: font.bold, marginTop: 22 },
  note: { flexDirection: 'row', gap: 10, padding: 13, borderRadius: 14, backgroundColor: colors.blueSoft, marginTop: 16 },
  noteText: { flex: 1, color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20 },
  lede: { color: colors.text2, fontSize: 15, fontFamily: font.regular, lineHeight: 22, marginTop: 6 },
  moveRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  moveName: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  moveMeta: { color: colors.text2, fontSize: 13, fontFamily: font.regular, lineHeight: 18, marginTop: 1 },
  sheetSub: { color: colors.text2, fontSize: 15, fontFamily: font.regular, marginTop: 2 },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center', marginTop: 0 },
  stepNumText: { color: colors.blueText, fontSize: 12.5, fontFamily: font.heavy },
  stepText: { flex: 1, color: colors.text, fontSize: 14.5, fontFamily: font.regular, lineHeight: 21 },
  easier: { marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: colors.surface2 },
  easierTitle: { color: colors.text, fontSize: 14.5, fontFamily: font.bold },
  easierText: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20, marginTop: 3 },
  kit: { color: colors.text3, fontSize: 13, fontFamily: font.regular, marginTop: 12 },
  playerHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  moveOf: { flex: 1, color: colors.blue, fontSize: 14, fontFamily: font.bold },
  setOf: { color: colors.text2, fontSize: 14, fontFamily: font.regular },
  exName: { color: colors.text, fontSize: 28, lineHeight: 34, fontFamily: font.bold, letterSpacing: -0.5, marginTop: 14 },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
  amount: { color: colors.text, fontSize: 44, lineHeight: 50, fontFamily: font.heavy, letterSpacing: -1.5 },
  amountUnit: { color: colors.text2, fontSize: 16, fontFamily: font.semibold },
  sets: { flexDirection: 'row', gap: 6, marginTop: 8 },
  setBar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track },
  secondary: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  eyebrow: { color: colors.blue, fontSize: 14, fontFamily: font.bold },
  restClock: { color: colors.text, fontSize: 72, lineHeight: 80, fontFamily: font.heavy, letterSpacing: -2, textAlign: 'center', marginTop: 6 },
  upNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 26,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  upNextKicker: { color: colors.blueText, fontSize: 13, fontFamily: font.bold },
  doneIcon: { alignSelf: 'center', width: 88, height: 88, borderRadius: 44, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 10, marginTop: 22 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  statV: { color: colors.text, fontSize: 26, fontFamily: font.heavy, letterSpacing: -0.5 },
  statK: { color: colors.text2, fontSize: 13, fontFamily: font.semibold, marginTop: 1 },
  weekTile: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  weekTileText: { color: colors.blueText, fontSize: 18, fontFamily: font.heavy },
});
