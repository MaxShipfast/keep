import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { Screen, Eyebrow, Card, InsightCard, BackButton } from '../components/ui';
import { WeighInForm } from '../components/WeighInForm';
import { useStore, guardBreakdown, hitDaysLast7, liftsLast7, dayHit } from '../store';
import { DAY_LABELS, currentWeekDates, dateKey } from '../lib/dates';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'Guard'>;

export function GuardScreen({ navigation }: Props) {
  const state = useStore();
  const logLift = useStore((st) => st.logLift);
  const [weighOpen, setWeighOpen] = useState(false);

  const breakdown = guardBreakdown(state);
  const score = breakdown.total;
  const hit7 = hitDaysLast7(state);
  const lifts = liftsLast7(state);
  const pace = breakdown.paceRate;
  const liftedToday = Boolean(state.liftDates[dateKey()]);

  const week = currentWeekDates();
  const today = new Date();
  const todayKey = dateKey(today);
  // Only finished days can be misses; today is still in progress.
  const finished = week.filter((d) => d <= today && dateKey(d) !== todayKey);
  const isWeekend = (d: Date) => [5, 6].includes((d.getDay() + 6) % 7);
  const weekendMisses = finished.filter((d) => isWeekend(d) && !dayHit(state, d)).length;
  const weekdayMisses = finished.filter((d) => !isWeekend(d) && !dayHit(state, d)).length;
  const hasLogs = Object.keys(state.mealsByDate).length > 0;
  const insight = !hasLogs
    ? 'log meals daily so Keep can spot your pattern and tell you exactly what to fix.'
    : weekendMisses > 0 && weekdayMisses === 0
      ? "your misses land on weekends. A Saturday-morning protein shake is the easiest way to lift next week's score."
      : hit7 >= 5
        ? 'strong week. Consistency is what protects muscle, so keep the protein streak alive.'
        : 'protein at breakfast is the easiest win on a smaller appetite. Front-load it and the goal gets easier.';

  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Muscle Guard score</Eyebrow>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 8 }}>
        <Text style={{ color: colors.green, fontSize: 46, fontFamily: font.heavy, letterSpacing: -1.5 }}>{score}</Text>
        <Text style={{ color: colors.text2, fontSize: 14, fontFamily: font.regular }}>this week</Text>
      </View>

      <Text style={s.sechead}>How it's built</Text>
      <View style={{ gap: 7 }}>
        <BreakdownRow
          icon="nutrition"
          title="Protein goal · 60% of score"
          pts={`${breakdown.protein}/60`}
          frac={breakdown.protein / 60}
          note={`Hit ${hit7} of 7 days this week`}
        />
        <BreakdownRow
          icon="barbell"
          title="Strength training · 25%"
          pts={`${breakdown.lift}/25`}
          frac={breakdown.lift / 25}
          note={`${lifts} of 3 target sessions this week`}
          action={liftedToday ? '✓ Logged today' : '+ Log lift'}
          actionDone={liftedToday}
          onAction={() => {
            if (liftedToday) return;
            logLift();
            track('lift_logged');
          }}
        />
        <BreakdownRow
          icon="speedometer"
          title="Loss pace · 15%"
          pts={`${breakdown.pace}/15`}
          frac={breakdown.pace / 15}
          note={
            pace === null
              ? state.weighIns.length === 0
                ? 'Add a weekly weigh-in to track pace'
                : 'Weigh in again in a few days to see your pace'
              : `${pace >= 0 ? '−' : '+'}${Math.abs(pace).toFixed(1)}%/week · ${pace <= 1.25 ? 'steady pace' : 'a fast week: keep up protein and strength, and tell your prescriber if it continues'}`
          }
          action={weighOpen ? undefined : '+ Weigh-in'}
          onAction={() => setWeighOpen(true)}
        />
      </View>

      {weighOpen ? <WeighInForm onDone={() => setWeighOpen(false)} style={{ marginTop: 8 }} /> : null}

      <Text style={s.sechead}>This week's pattern</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {week.map((d, i) => {
          const past = d <= today;
          const hit = past && dayHit(state, d);
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center' }}>
              <View
                style={[
                  s.pday,
                  hit && { backgroundColor: 'rgba(61,220,151,0.16)', borderColor: 'rgba(61,220,151,0.55)' },
                  !past && { opacity: 0.35 },
                ]}
              />
              <Text style={{ color: colors.text2, fontSize: 12, fontFamily: font.semibold, marginTop: 5 }}>
                {DAY_LABELS[i]}
              </Text>
            </View>
          );
        })}
      </View>

      <InsightCard style={{ marginTop: 10 }}>
        <Text style={{ color: colors.text, fontFamily: font.bold }}>Your pattern: </Text>
        {insight}
      </InsightCard>
    </Screen>
  );
}

function BreakdownRow({
  icon,
  title,
  pts,
  frac,
  note,
  action,
  actionDone,
  onAction,
}: {
  icon: IconName;
  title: string;
  pts: string;
  frac: number;
  note: string;
  action?: string;
  actionDone?: boolean;
  onAction?: () => void;
}) {
  return (
    <Card style={{ padding: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
          <Icon name={icon} size={14} color={colors.blueText} />
          <Text style={{ color: colors.text, fontSize: 14, fontFamily: font.bold }}>{title}</Text>
        </View>
        <Text style={{ color: colors.text2, fontSize: 14, fontFamily: font.bold }}>{pts}</Text>
      </View>
      <View style={s.bar}>
        <View style={[s.barFill, { width: `${Math.round(Math.min(1, Math.max(0, frac)) * 100)}%` }]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
        <Text style={{ color: colors.text2, fontSize: 13, fontFamily: font.regular, flex: 1 }}>{note}</Text>
        {action && onAction ? (
          <Pressable onPress={onAction} style={[s.miniBtn, actionDone && s.miniBtnDone]}>
            <Text
              style={{
                color: actionDone ? colors.green : colors.blue,
                fontSize: 13,
                fontFamily: font.bold,
              }}
            >
              {action}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  sechead: { color: colors.text, fontSize: 15, fontFamily: font.bold, marginTop: 14, marginBottom: 7 },
  bar: { marginTop: 8, height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3, backgroundColor: colors.blue },
  miniBtn: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 8,
    backgroundColor: colors.blueSoft,
    borderWidth: 1,
    borderColor: 'rgba(61,123,255,0.35)',
  },
  miniBtnDone: { backgroundColor: 'rgba(61,220,151,0.1)', borderColor: 'rgba(61,220,151,0.35)' },
  pday: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
});
