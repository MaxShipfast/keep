import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { useScrollToTop } from '@react-navigation/native';
import { colors, font } from '../theme';
import { Card, Chip, LinkCard, PillButton } from '../components/ui';
import { ProteinRing } from '../components/ProteinRing';
import { SyringeIcon } from '../components/MedIcons';
import { PillCard } from '../components/PillCard';
import { MaintenanceCard } from '../components/MaintenanceCard';
import { useStore, floorG, todayProtein, liftsLast7, currentStreak, type Symptom } from '../store';
import { dateKey, DAY_FULL } from '../lib/dates';
import { SITE_LABEL, dayDiff, daysSinceDoseChange, daysSinceShot, formatDose, shortDay, shotStatus, shotWhen } from '../lib/meds';
import { WEEKLY_LIFT_TARGET, nextWorkout, planDef, workoutName } from '../lib/strength';
import { dailyCalories, holdingWeight } from '../lib/plan';
import { track } from '../lib/analytics';
import { askForReviewSoon } from '../lib/review';
import type { TabProps } from '../nav';
import { SourcesLink } from '../components/SourcesLink';

const CHECK_IN: Array<[Symptom, string]> = [
  ['nausea', 'Nausea'],
  ['tired', 'Tired'],
  ['constipation', 'Constipated'],
];

/** The Today tab: this week's shot, a check-in after it, the protein ring, strength and today's meals. */
export function HomeScreen({ navigation }: TabProps<'Today'>) {
  const state = useStore();
  const logSideEffects = useStore((st) => st.logSideEffects);
  const skipShot = useStore((st) => st.skipShot);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const { profile, doseLogs, sideEffects, skippedShots } = state;
  const floor = floorG(profile);
  const protein = todayProtein(state);
  // The moment today's protein goal is reached (from any way of logging), Apple's rating prompt may
  // follow; lib/review decides whether it's due.
  const goalHit = protein >= floor;
  const wasGoalHit = useRef(goalHit);
  useEffect(() => {
    if (goalHit && !wasGoalHit.current) askForReviewSoon('goal_hit');
    wasGoalHit.current = goalHit;
  }, [goalHit]);
  const streak = currentStreak(state);
  const lifts = liftsLast7(state);
  const liftedToday = Boolean(state.liftDates[dateKey()]);
  // Local-date key, same as logMeal uses (toISOString would be the UTC date: wrong every evening
  // in the Americas and every morning in Australia).
  const todayMeals = state.mealsByDate[dateKey()] ?? [];
  const calTarget = dailyCalories(profile, state.maintenance !== null || holdingWeight(profile));
  const calories = todayMeals.reduce((sum, m) => sum + (m.calories ?? 0), 0);
  const firstShot = doseLogs.length === 0;
  const neverLifted = state.sessions.length === 0 && Object.keys(state.liftDates).length === 0;
  const strength = planDef(state.strengthPlan);
  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  const status = shotStatus(profile.shotDay, doseLogs, skippedShots, now);
  const medLine = `${profile.med}${profile.doseMg !== null ? ` ${formatDose(profile.doseMg)}` : ''}`;
  const sinceShot = daysSinceShot(doseLogs, now);
  const todayFeel = sideEffects.find((e) => dateKey(new Date(e.at)) === dateKey(now));
  const feltToday = Boolean(todayFeel);
  const queasyToday = Boolean(todayFeel && (todayFeel.symptoms.nausea || todayFeel.symptoms.vomiting));
  const slowToday = Boolean(todayFeel?.symptoms.constipation);
  const pill = profile.medForm === 'pill';
  // Pills are daily, so "days after the shot" doesn't apply: ask during the first two weeks on a
  // new dose (or of logging), once the day's pill is taken.
  const pillTakenToday = doseLogs.some((d) => dateKey(new Date(d.at)) === dateKey(now));
  const onDoseFor = daysSinceDoseChange(doseLogs, now) ?? (doseLogs.length ? dayDiff(doseLogs[0].at, now) : null);
  const showCheckIn = pill
    ? pillTakenToday && !feltToday && onDoseFor !== null && onDoseFor <= 14
    : sinceShot !== null && sinceShot >= 1 && sinceShot <= 3 && !feltToday;
  const logShot = () => navigation.navigate('LogDose');
  // In maintenance, the dose card only stays while doses are still being logged (tapering).
  const maintenance = state.maintenance;
  const dosing = !maintenance || doseLogs.some((d) => now.getTime() - d.at < 14 * 24 * 3600 * 1000);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.ground }}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 24, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text2, fontSize: 14, fontFamily: font.semibold }}>
              {pill && now.getHours() < 12 ? 'Good morning' : 'Today'}
            </Text>
            <Text style={{ color: colors.text, fontSize: 22, fontFamily: font.heavy, letterSpacing: -0.4, marginTop: 2 }}>
              {dateLabel}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={() => navigation.navigate('Streaks')}
              accessibilityRole="button"
              accessibilityLabel={`${streak}-day streak`}
              hitSlop={4}
              style={s.streakChip}
            >
              <Icon name="flame" size={17} color={colors.flame} />
              <Text style={{ color: colors.flameDeep, fontSize: 15, fontFamily: font.heavy }}>{streak}</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Settings')}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              hitSlop={4}
              style={s.round}
            >
              <Icon name="settings-outline" size={18} color={colors.text2} />
            </Pressable>
          </View>
        </View>

        {maintenance ? <MaintenanceCard /> : null}

        {!dosing ? null : pill ? (
          <PillCard onLogEarlier={logShot} onOpenMeds={() => navigation.navigate('Meds')} />
        ) : status.kind === 'due' ? (
          <Card style={{ marginTop: 16 }}>
            <View style={s.cardRow}>
              <View style={s.tile}>
                <SyringeIcon size={22} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Shot day</Text>
                <Text style={s.cardSub}>{medLine}</Text>
              </View>
              <PillButton title="Log" icon="add" onPress={logShot} />
            </View>
            <Text style={s.cardNote}>
              If you're less hungry today, small protein-rich portions are easier than big meals. Your streak is safe today.
            </Text>
            <SourcesLink topic="shot" style={{ marginTop: 6 }} />
          </Card>
        ) : status.kind === 'overdue' ? (
          <Card style={{ marginTop: 16 }}>
            <Text style={s.cardTitle}>Did you take your {DAY_FULL[profile.shotDay]} shot?</Text>
            <Text style={s.cardSub}>Log it so your history and side-effect pattern stay complete.</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <PillButton title="Log it" icon="add" onPress={logShot} />
              <PillButton
                title="I skipped it"
                kind="plain"
                onPress={() => {
                  skipShot(dateKey(status.due));
                  track('shot_skipped');
                }}
              />
            </View>
          </Card>
        ) : status.kind === 'done' && dayDiff(status.last.at, now) === 0 ? (
          <LinkCard
            icon="checkmark-circle"
            art="check"
            tint="green"
            title="Shot logged"
            sub={[
              status.last.site ? SITE_LABEL[status.last.site] : '',
              `next shot day ${shortDay(status.next)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
            onPress={() => navigation.navigate('Meds')}
            style={{ marginTop: 16 }}
          />
        ) : firstShot ? (
          <Card style={{ marginTop: 16 }}>
            <View style={s.cardRow}>
              <View style={s.tile}>
                <SyringeIcon size={22} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Log your first shot</Text>
                <Text style={s.cardSub}>
                  {medLine} · {DAY_FULL[profile.shotDay]}s
                </Text>
              </View>
              <PillButton title="Log" icon="add" onPress={logShot} />
            </View>
          </Card>
        ) : (
          <LinkCard
            icon="medkit-outline"
            art="syringe"
            title={`Next shot ${shotWhen(dayDiff(now, status.next)).toLowerCase()}`}
            sub={`${DAY_FULL[profile.shotDay]} · ${medLine}`}
            onPress={() => navigation.navigate('Meds')}
            style={{ marginTop: 16 }}
          />
        )}

        {showCheckIn ? (
          <Card style={{ marginTop: 12 }}>
            <Text style={s.cardTitle}>How are you feeling today?</Text>
            <Text style={s.cardSub}>
              {pill
                ? 'Side effects are most common in the first weeks on a new dose. A few seconds a day shows your pattern.'
                : `Day ${sinceShot} after your shot. A few seconds a day shows your pattern over time.`}
            </Text>
            <View style={s.chips}>
              <Chip
                label="All good"
                onPress={() => {
                  logSideEffects({ at: Date.now(), symptoms: {} });
                  track('side_effects_logged', { count: 0 });
                }}
                style={s.fineChip}
              />
              {CHECK_IN.map(([id, label]) => (
                <Chip key={id} label={label} onPress={() => navigation.navigate('SideEffects', { preset: id })} />
              ))}
              <Chip label="Something else" onPress={() => navigation.navigate('SideEffects')} />
            </View>
            <SourcesLink topic="side-effects" style={{ marginTop: 8 }} />
          </Card>
        ) : null}

        {queasyToday ? (
          <LinkCard
            icon="restaurant-outline"
            art="bowl"
            title="Gentle protein for today"
            sub={`5 small meals of about ${Math.round(floor / 5)} g, easy on the stomach`}
            onPress={() => navigation.navigate('EatGentle', { kind: 'nausea' })}
            style={{ marginTop: 12 }}
          />
        ) : slowToday ? (
          <LinkCard
            icon="water-outline"
            art="droplet"
            title="Fiber and fluids, with protein"
            sub="Foods that bring both, and a water count"
            onPress={() => navigation.navigate('EatGentle', { kind: 'constipation' })}
            style={{ marginTop: 12 }}
          />
        ) : null}

        <ProteinRing current={protein} floor={floor} />
        {calTarget !== null ? (
          <View style={s.calories} accessible accessibilityLabel={`Calories: ${calories} of ${calTarget}`}>
            <View style={s.calHead}>
              <Text style={s.calKey}>Calories</Text>
              <Text style={s.calVal}>
                <Text style={{ color: colors.text, fontFamily: font.heavy }}>{calories.toLocaleString('en-US')}</Text> of{' '}
                {calTarget.toLocaleString('en-US')}
              </Text>
            </View>
            <View style={s.calTrack}>
              <View style={[s.calFill, { width: `${Math.min(100, (calories / calTarget) * 100)}%` }, calories > calTarget && { backgroundColor: colors.flame }]} />
            </View>
          </View>
        ) : null}

        <LinkCard
          icon="barbell"
          art="biceps"
          tint={liftedToday ? 'green' : 'blue'}
          title={`Strength · ${Math.min(lifts, WEEKLY_LIFT_TARGET)} of ${WEEKLY_LIFT_TARGET} this week`}
          sub={
            liftedToday
              ? 'Session logged today. Nice work.'
              : neverLifted
                ? `Your first session: ${strength.minutes} minutes ${state.strengthPlan.where === 'gym' ? 'at the gym' : 'at home'}`
                : `Today: ${workoutName(nextWorkout(state.sessions))} · ${strength.minutes} min`
          }
          onPress={() => navigation.navigate('Strength')}
        />

        <View style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontFamily: font.bold }}>
              Today's meals <Text style={{ color: colors.text2, fontFamily: font.regular }}>· {todayMeals.length}</Text>
            </Text>
            <PillButton title="Add" icon="add" kind="soft" onPress={() => navigation.navigate('Scan')} />
          </View>
          {todayMeals.length === 0 ? (
            <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ color: colors.text2, fontSize: 14, fontFamily: font.regular, textAlign: 'center' }}>
                Nothing logged yet. Tap Scan below to start filling the ring.
              </Text>
            </Card>
          ) : (
            todayMeals.map((m) => (
              <Card key={m.id} style={{ flexDirection: 'row', alignItems: 'center', padding: 13, marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 15, fontFamily: font.semibold }}>{m.name}</Text>
                  <Text style={{ color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 1 }}>
                    {new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} ·{' '}
                    {m.source === 'scan' ? 'Scanned' : m.source === 'saved' ? 'From My foods' : 'Added manually'}
                  </Text>
                </View>
                <Text style={{ color: colors.blue, fontSize: 16, fontFamily: font.heavy }}>+{m.proteinG}g</Text>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  round: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakChip: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 10,
    paddingRight: 12,
    borderRadius: 19,
    backgroundColor: colors.flameSoft,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  cardSub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 2 },
  cardNote: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  fineChip: { backgroundColor: colors.greenSoft, borderColor: colors.greenSoft },
  calories: { marginTop: 4, marginBottom: 4 },
  calHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  calKey: { color: colors.text, fontSize: 14.5, fontFamily: font.bold },
  calVal: { color: colors.text2, fontSize: 14, fontFamily: font.regular },
  calTrack: { height: 6, borderRadius: 3, backgroundColor: colors.track, marginTop: 8, overflow: 'hidden' },
  calFill: { height: 6, borderRadius: 3, backgroundColor: colors.text3 },
});
