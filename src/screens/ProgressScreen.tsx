import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { Art } from '../components/Art';
import { useScrollToTop } from '@react-navigation/native';
import Svg, { Circle, Line, Polygon, Polyline, Rect } from 'react-native-svg';
import { colors, font } from '../theme';
import { Card, TabHeader } from '../components/ui';
import { WeighInForm } from '../components/WeighInForm';
import { useStore, floorG, proteinOn, guardScore, currentStreak, hitDaysLast7, type WeighIn } from '../store';
import { dateKey, daysAgo, weekdayMon0, DAY_LABELS } from '../lib/dates';
import { weightPrecise, weightAmount, type Unit } from '../lib/units';
import { checkDue, nextCheckDate, sortedChecks } from '../lib/muscleCheck';
import type { TabProps } from '../nav';

const SHIELDS: Array<[string, number]> = [
  ['Bronze', 7],
  ['Silver', 30],
  ['Gold', 90],
];

function shortDate(at: number): string {
  return new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** The Progress tab: weight trend, Muscle Guard, streak and the last 7 days of protein. */
export function ProgressScreen({ navigation }: TabProps<'Progress'>) {
  const state = useStore();
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const [weighOpen, setWeighOpen] = useState(false);
  const unit = state.profile.unit;
  const floor = floorG(state.profile);
  const score = guardScore(state);
  const streak = currentStreak(state);
  const next = SHIELDS.find(([, days]) => streak < days);

  const weighIns = [...state.weighIns].sort((a, b) => a.at - b.at);
  const latest = weighIns[weighIns.length - 1];
  const first = weighIns[0];
  const change = weighIns.length >= 2 ? latest.weightLb - first.weightLb : null;

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = daysAgo(6 - i);
    return { label: i === 6 ? 'Today' : DAY_LABELS[weekdayMon0(d)], grams: proteinOn(state, dateKey(d)) };
  });
  const hits = hitDaysLast7(state);
  const checks = useMemo(() => sortedChecks(state.muscleChecks), [state.muscleChecks]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.ground }}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <TabHeader
          title="Progress"
          right={
            <Pressable onPress={() => navigation.navigate('Share')} style={s.pill} hitSlop={6} accessibilityRole="button" accessibilityLabel="Share your progress">
              <Icon name="share-outline" size={15} color={colors.blueText} />
              <Text style={s.pillText}>Share</Text>
            </Pressable>
          }
        />

        <Card style={{ marginTop: 14 }}>
          <View style={s.cardHead}>
            <Text style={s.cardTitle}>Weight</Text>
            {!weighOpen ? (
              <Pressable onPress={() => setWeighOpen(true)} style={s.pill} hitSlop={6} accessibilityRole="button">
                <Icon name="add" size={15} color={colors.blueText} />
                <Text style={s.pillText}>Log weight</Text>
              </Pressable>
            ) : null}
          </View>
          {latest ? (
            <>
              <Text style={s.bigNumber}>
                {weightPrecise(latest.weightLb, unit)}
                <Text style={s.bigUnit}> {unit}</Text>
              </Text>
              <Text style={[s.note, change !== null && change < 0 && { color: colors.flameDeep, fontFamily: font.bold }]}>
                {change === null
                  ? 'Weigh in again next week to start your trend.'
                  : `${change < 0 ? '−' : '+'}${weightPrecise(Math.abs(change), unit)} ${unit} since ${shortDate(first.at)}`}
              </Text>
              {weighIns.length >= 2 ? <WeightChart points={weighIns} unit={unit} /> : null}
            </>
          ) : (
            <>
              <Text style={s.bigNumber}>
                {weightAmount(state.profile.weightLb, unit)}
                <Text style={s.bigUnit}> {unit}</Text>
              </Text>
              <Text style={s.note}>Your starting weight. Weigh in once a week, at the same time of day, to see your trend.</Text>
            </>
          )}
        </Card>
        {weighOpen ? <WeighInForm onDone={() => setWeighOpen(false)} style={{ marginTop: 10 }} /> : null}

        <MuscleCheckCard
          checks={checks}
          onStart={() => navigation.navigate('CheckIntro', { from: 'app' })}
          onOpen={() => navigation.navigate('CheckTrend')}
        />

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Pressable onPress={() => navigation.navigate('Guard')} style={({ pressed }) => [s.tile, pressed && { opacity: 0.85 }]}>
            <View style={[s.tileBadge, { backgroundColor: colors.greenSoft }]}>
              <Text style={{ color: colors.green, fontSize: 20, fontFamily: font.heavy, letterSpacing: -0.5 }}>{score}</Text>
            </View>
            <Text style={s.tileTitle}>Muscle Guard</Text>
            <Text style={s.tileSub}>Score this week</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Streaks')} style={({ pressed }) => [s.tile, pressed && { opacity: 0.85 }]}>
            <View style={[s.tileBadge, { backgroundColor: colors.flameSoft }]}>
              <Art name="fire" size={34} />
            </View>
            <Text style={s.tileTitle}>{streak}-day streak</Text>
            <Text style={s.tileSub}>
              {next ? `${next[1] - streak} ${next[1] - streak === 1 ? 'day' : 'days'} to ${next[0]}` : 'Gold shield earned'}
            </Text>
          </Pressable>
        </View>

        <Card style={{ marginTop: 12 }}>
          <View style={s.cardHead}>
            <Text style={s.cardTitle}>Protein, last 7 days</Text>
            <Text style={[s.note, { marginTop: 0, color: hits >= 5 ? colors.green : colors.text2, fontFamily: font.bold }]}>
              {hits} of 7 at {floor}g
            </Text>
          </View>
          <ProteinWeek days={week} floor={floor} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Baseline prompt, then chair stands since the baseline and when the next check is due. */
function MuscleCheckCard({
  checks,
  onStart,
  onOpen,
}: {
  checks: ReturnType<typeof sortedChecks>;
  onStart: () => void;
  onOpen: () => void;
}) {
  if (checks.length === 0) {
    return (
      <Card style={{ marginTop: 12 }}>
        <View style={s.cardHead}>
          <Text style={s.cardTitle}>Muscle check</Text>
          <Pressable onPress={onStart} style={s.pill} hitSlop={6} accessibilityRole="button">
            <Text style={s.pillText}>Start</Text>
          </Pressable>
        </View>
        <Text style={s.note}>Set your starting strength: a 3-minute chair test and push-ups. Every 4 weeks we chart it next to your weight.</Text>
      </Card>
    );
  }
  const first = checks[0];
  const last = checks[checks.length - 1];
  const due = checkDue(checks);
  const next = nextCheckDate(checks);
  // The header's "Check now" and the tappable body are siblings: a button inside a button hides the
  // inner one from VoiceOver (and is invalid on the web).
  return (
    <Card style={{ marginTop: 12 }}>
      <View style={s.cardHead}>
        <Text style={s.cardTitle}>Muscle check</Text>
        {due ? (
          <Pressable onPress={onStart} style={s.pill} hitSlop={6} accessibilityRole="button">
            <Text style={s.pillText}>Check now</Text>
          </Pressable>
        ) : next ? (
          <Text style={[s.note, { marginTop: 0 }]}>Next on {shortDate(next.getTime())}</Text>
        ) : null}
      </View>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityHint="Opens your muscle check trend"
        style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10 }, pressed && { opacity: 0.7 }]}
      >
        <View style={{ flex: 1 }}>
          {checks.length > 1 ? (
            <>
              <Text style={s.note}>Chair stands in 30 seconds</Text>
              <Text style={s.checkBig}>
                {first.chairStands} → {last.chairStands}
              </Text>
            </>
          ) : (
            <Text style={s.note}>
              Your baseline: {first.chairStands} chair stands{first.pushups !== null ? `, ${first.pushups} push-ups` : ''}. Every 4 weeks we chart
              it next to your weight.
            </Text>
          )}
          {due ? <Text style={[s.note, { color: colors.blueText, fontFamily: font.bold }]}>Time for this month's check. It takes 3 minutes.</Text> : null}
        </View>
        <Icon name="chevron-forward" size={17} color={colors.text3} />
      </Pressable>
    </Card>
  );
}

function WeightChart({ points, unit }: { points: WeighIn[]; unit: Unit }) {
  const [w, setW] = useState(0);
  const h = 118;
  const pad = 10;
  const bottom = h - 22;
  const t0 = points[0].at;
  const t1 = points[points.length - 1].at;
  const vals = points.map((p) => p.weightLb);
  const lo = Math.min(...vals) - 1;
  const hi = Math.max(...vals) + 1;
  const xs = points.map((p) => pad + ((p.at - t0) / Math.max(1, t1 - t0)) * (w - 2 * pad));
  const ys = vals.map((v) => 8 + ((hi - v) / (hi - lo)) * (bottom - 16));
  const line = xs.map((x, i) => `${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const last = points.length - 1;
  return (
    <View
      style={{ height: h, marginTop: 12 }}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Weight trend from ${weightPrecise(vals[0], unit)} to ${weightPrecise(vals[last], unit)} ${unit}`}
    >
      {w > 0 ? (
        <Svg width={w} height={h}>
          {[0, 1, 2, 3].map((k) => {
            const y = 8 + (k * (bottom - 8)) / 3;
            return <Line key={k} x1={pad} x2={w - pad} y1={y} y2={y} stroke={colors.track} strokeWidth={1} />;
          })}
          <Polygon points={`${xs[0]},${bottom} ${line} ${xs[last]},${bottom}`} fill={colors.flameSoft} />
          <Polyline points={line} fill="none" stroke={colors.flame} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={xs[last]} cy={ys[last]} r={4.5} fill={colors.flame} stroke="#fff" strokeWidth={2} />
        </Svg>
      ) : null}
      <View style={s.axis}>
        <Text style={s.axisText}>{shortDate(t0)}</Text>
        <Text style={s.axisText}>{shortDate(t1)}</Text>
      </View>
    </View>
  );
}

function ProteinWeek({ days, floor }: { days: Array<{ label: string; grams: number }>; floor: number }) {
  const [w, setW] = useState(0);
  const h = 104;
  const vmax = Math.max(floor * 1.25, ...days.map((d) => d.grams));
  const scale = (g: number) => (g / vmax) * h;
  const col = w / days.length;
  const barW = Math.min(24, col * 0.55);
  const floorY = h - scale(floor);
  return (
    <View style={{ marginTop: 14 }}>
      <View
        style={{ height: h }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        accessible
        accessibilityLabel={days.map((d) => `${d.label} ${d.grams} grams`).join(', ')}
      >
        {w > 0 ? (
          <Svg width={w} height={h}>
            {days.map((d, i) => {
              const bh = Math.max(d.grams > 0 ? 4 : 0, scale(d.grams));
              return (
                <Rect
                  key={i}
                  x={col * i + (col - barW) / 2}
                  y={h - bh}
                  width={barW}
                  height={bh}
                  rx={6}
                  fill={d.grams >= floor ? colors.blue : colors.blueSoft}
                />
              );
            })}
            <Line x1={0} x2={w} y1={floorY} y2={floorY} stroke={colors.text2} strokeWidth={1.2} strokeDasharray="4 4" />
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>
        {days.map((d, i) => (
          <Text key={i} style={[s.axisText, { flex: 1, textAlign: 'center' }, i === days.length - 1 && { color: colors.text, fontFamily: font.bold }]}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 },
  cardTitle: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingLeft: 9,
    paddingRight: 12,
    borderRadius: 16,
    backgroundColor: colors.blueSoft,
  },
  pillText: { color: colors.blueText, fontSize: 14, fontFamily: font.bold },
  bigNumber: { color: colors.text, fontSize: 32, fontFamily: font.heavy, letterSpacing: -1, marginTop: 4 },
  bigUnit: { color: colors.text2, fontSize: 16, fontFamily: font.bold, letterSpacing: 0 },
  checkBig: { color: colors.text, fontSize: 26, fontFamily: font.heavy, letterSpacing: -0.6, marginTop: 2 },
  note: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20, marginTop: 2 },
  axis: { position: 'absolute', left: 10, right: 10, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { color: colors.text3, fontSize: 12, fontFamily: font.regular },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 14,
  },
  tileBadge: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  tileTitle: { color: colors.text, fontSize: 15, fontFamily: font.bold },
  tileSub: { color: colors.text2, fontSize: 13, fontFamily: font.regular, marginTop: 2 },
});
