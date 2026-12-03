import React, { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { useScrollToTop } from '@react-navigation/native';
import { colors, font } from '../theme';
import { Card, GButton, PillButton, TabHeader } from '../components/ui';
import { ExerciseThumb } from '../components/Exercise';
import { useStore, liftsLast7 } from '../store';
import { dateKey, daysAgo } from '../lib/dates';
import { shortDay } from '../lib/meds';
import {
  WEEKLY_LIFT_TARGET,
  nextWorkout,
  planDef,
  planName,
  sessionsLast7,
  type Session,
  workoutGear,
  workoutName,
  type WorkoutKey,
} from '../lib/strength';
import { track } from '../lib/analytics';
import type { TabProps } from '../nav';
import { SourcesLink } from '../components/SourcesLink';

/** The Strength tab: your standard plan, today's workout and this week's sessions. */
export function StrengthScreen({ navigation }: TabProps<'Strength'>) {
  const plan = useStore((st) => st.strengthPlan);
  const sessions = useStore((st) => st.sessions);
  const logLift = useStore((st) => st.logLift);
  const liftDates = useStore((st) => st.liftDates);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);

  const def = planDef(plan);
  const next = nextWorkout(sessions);
  const moves = def.workouts[next];
  const today = dateKey();
  // Last 7 days, like the Guard score. Lift days logged before sessions existed show as plain logs.
  const recent = sessionsLast7(sessions);
  const legacy: Session[] = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i))
    .filter((d) => liftDates[dateKey(d)] && !recent.some((x) => dateKey(new Date(x.at)) === dateKey(d)))
    .map((d) => ({ id: dateKey(d), at: new Date(d).setHours(12, 0, 0, 0), where: plan.where, level: plan.level, workout: 'own', minutes: 0, sets: 0, moves: 0 }));
  const week = [...recent, ...legacy].sort((a, b) => a.at - b.at);
  const days = liftsLast7({ liftDates });
  const doneToday = week.find((x) => dateKey(new Date(x.at)) === today && x.workout !== 'own');
  const ownToday = week.some((x) => dateKey(new Date(x.at)) === today && x.workout === 'own');
  const left = Math.max(0, WEEKLY_LIFT_TARGET - days);
  const upcoming: WorkoutKey[] = Array.from({ length: left }, (_, i) => ((next === 'A') === (i % 2 === 0) ? 'A' : 'B'));
  const start = () => navigation.navigate('Workout', { workout: next });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.ground }}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 24, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <TabHeader
          title="Strength"
          right={<PillButton title="Change plan" icon="swap-horizontal" kind="soft" onPress={() => navigation.navigate('StrengthPlan')} />}
        />

        <Card style={{ marginTop: 16 }}>
          <View style={s.row}>
            <View style={s.tile}>
              <Icon name={plan.where === 'home' ? 'home-outline' : 'barbell-outline'} size={20} color={colors.blueText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{planName(plan)}</Text>
              <Text style={s.cardSub}>Two workouts, A and B, 3 times a week</Text>
            </View>
          </View>
          <View style={s.levels} accessible accessibilityLabel={`Level ${plan.level} of 3`}>
            {[1, 2, 3].map((l) => (
              <View key={l} style={[s.levelBar, l <= plan.level && { backgroundColor: colors.blue }]} />
            ))}
          </View>
          <Text style={s.fine}>The workouts stay the same every week. Move up a level when every set feels easy.</Text>
        </Card>

        <View style={s.today}>
          <View style={s.todayHead}>
            <Text style={s.todayTitle}>
              {doneToday ? 'Next' : 'Today'}: {workoutName(next)}
            </Text>
            <Text style={s.meta}>
              {def.minutes} min · {moves.length} moves
            </Text>
          </View>
          {doneToday ? (
            <View style={s.doneRow}>
              <Icon name="checkmark-circle" size={18} color={colors.green} />
              <Text style={s.doneText}>{workoutName(doneToday.workout as WorkoutKey)} done today. Rest up; next session in a day or two.</Text>
            </View>
          ) : null}
          <View style={s.thumbs}>
            {moves.map((m, i) => (
              <ExerciseThumb key={`${m.ex}-${i}`} ex={m.ex} size={44} radius={10} />
            ))}
          </View>
          <View style={s.gear}>
            {workoutGear(moves).map((g) => (
              <Text key={g} style={s.gearChip}>
                {g}
              </Text>
            ))}
          </View>
          {doneToday ? (
            <View style={{ flexDirection: 'row', marginTop: 14 }}>
              <PillButton title={`Start ${workoutName(next)} anyway`} kind="soft" onPress={start} />
            </View>
          ) : (
            <GButton title="Start workout" onPress={start} style={{ marginTop: 14 }} />
          )}
        </View>

        <Card style={{ marginTop: 12, paddingBottom: 6 }}>
          <View style={s.weekHead}>
            <Text style={s.cardTitle}>Last 7 days</Text>
            <Text style={[s.weekCount, days >= WEEKLY_LIFT_TARGET && { color: colors.green }]}>
              {Math.min(days, WEEKLY_LIFT_TARGET)} of {WEEKLY_LIFT_TARGET} done
            </Text>
          </View>
          {week.map((x, i) => (
            <View key={x.id} style={[s.weekRow, i > 0 && s.sep]}>
              <View style={[s.mark, s.markDone]}>
                <Icon name="checkmark" size={16} color={colors.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.weekName}>{x.workout === 'own' ? 'Own workout' : workoutName(x.workout)}</Text>
                <Text style={s.weekMeta}>
                  {dateKey(new Date(x.at)) === today ? 'Today' : shortDay(x.at)}
                  {x.workout === 'own' || !x.minutes ? ' · logged' : ` · ${x.minutes} min`}
                </Text>
              </View>
            </View>
          ))}
          {upcoming.map((w, i) => (
            <View key={`up-${i}`} style={[s.weekRow, (week.length > 0 || i > 0) && s.sep]}>
              <View style={[s.mark, i === 0 && !doneToday ? s.markNext : null]} />
              <View style={{ flex: 1 }}>
                <Text style={s.weekName}>{workoutName(w)}</Text>
                <Text style={s.weekMeta}>{i === 0 ? (doneToday ? 'Next time' : 'Next') : 'After that'} · {def.minutes} min</Text>
              </View>
            </View>
          ))}
          {days >= WEEKLY_LIFT_TARGET ? (
            <Text style={[s.weekMeta, { paddingVertical: 10 }]}>3 sessions in the last 7 days. That's the target met.</Text>
          ) : null}
        </Card>

        {ownToday ? (
          <View style={s.ownLink}>
            <Text style={[s.ownText, { color: colors.green }]}>Your own workout is logged for today</Text>
          </View>
        ) : (
          <Pressable
            onPress={() => {
              logLift();
              track('lift_logged', { from: 'strength_tab_own' });
            }}
            accessibilityRole="button"
            style={({ pressed }) => [s.ownLink, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.ownText}>Did your own workout? Log it</Text>
          </Pressable>
        )}

        <Text style={s.small}>
          New to exercise or managing a health condition? Check with your doctor first, and stop if you feel dizzy, sick or in pain.
        </Text>
        <SourcesLink topic="strength" style={{ marginTop: 6 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  cardSub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 1 },
  levels: { flexDirection: 'row', gap: 4, marginTop: 14 },
  levelBar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track },
  fine: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 17, marginTop: 8 },
  today: {
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.blue,
  },
  todayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  todayTitle: { color: colors.text, fontSize: 18, fontFamily: font.bold, flexShrink: 1 },
  meta: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular },
  doneRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 8 },
  doneText: { flex: 1, color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19 },
  thumbs: { flexDirection: 'row', gap: 6, marginTop: 12 },
  gear: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  gearChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
    color: colors.text2,
    fontSize: 12.5,
    fontFamily: font.semibold,
  },
  weekHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 },
  weekCount: { color: colors.text2, fontSize: 13, fontFamily: font.bold },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  mark: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  markDone: { borderWidth: 0, backgroundColor: colors.greenSoft },
  markNext: { borderWidth: 2, borderColor: colors.blue },
  weekName: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  weekMeta: { color: colors.text2, fontSize: 13, fontFamily: font.regular, marginTop: 1 },
  ownLink: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 8, marginTop: 6 },
  ownText: { color: colors.blueText, fontSize: 14.5, fontFamily: font.bold },
  small: { color: colors.text3, fontSize: 13, fontFamily: font.regular, lineHeight: 19, marginTop: 4, textAlign: 'center' },
});
