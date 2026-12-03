import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { colors, font } from '../theme';
import { Card, GButton } from './ui';
import { useStore } from '../store';
import { DAY_FULL, weekdayMon0 } from '../lib/dates';
import { maintenanceMonth, maintenanceStatus, rangePosition, resetDaysLeft, type Maintenance } from '../lib/maintenance';
import { sortedChecks } from '../lib/muscleCheck';
import { track } from '../lib/analytics';

const RESET_STEPS = ['Log every meal for 7 days', 'Add a fourth strength session this week', 'Ask your prescriber about a maintenance dose'];

function fmt(lb: number, unit: 'lb' | 'kg'): string {
  return unit === 'kg' ? (lb * 0.45359237).toFixed(1) : lb.toFixed(1);
}

function whole(lb: number, unit: 'lb' | 'kg'): number {
  return Math.round(unit === 'kg' ? lb * 0.45359237 : lb);
}

/** The range bar: 5 lb of room either side, the range itself tinted, a dot for the latest weigh-in. */
export function RangeBar({ m, weightLb, unit }: { m: Maintenance; weightLb: number | null; unit: 'lb' | 'kg' }) {
  const start = rangePosition(m, m.lowLb);
  const end = rangePosition(m, m.highLb);
  const pos = weightLb !== null ? rangePosition(m, weightLb) : null;
  const above = weightLb !== null && weightLb > m.highLb;
  return (
    <View style={{ marginTop: 14 }} accessible accessibilityLabel={`Range ${whole(m.lowLb, unit)} to ${whole(m.highLb, unit)} ${unit}`}>
      <View style={s.track}>
        <View style={[s.range, { left: `${start * 100}%`, width: `${(end - start) * 100}%` }]} />
        {pos !== null ? <View style={[s.dot, { left: `${pos * 100}%` }, above && { backgroundColor: colors.flame }]} /> : null}
      </View>
      <View style={s.scale}>
        <Text style={s.scaleText}>{whole(m.lowLb - 5, unit)}</Text>
        <Text style={[s.scaleText, { color: colors.green, fontFamily: font.bold }]}>
          {whole(m.lowLb, unit)} to {whole(m.highLb, unit)} {unit}
        </Text>
        <Text style={s.scaleText}>{whole(m.highLb + 5, unit)}</Text>
      </View>
    </View>
  );
}

/** Today's maintenance card: in range, a regain alert with a 7-day reset, or the reset itself. */
export function MaintenanceCard() {
  const m = useStore((st) => st.maintenance);
  const weighIns = useStore((st) => st.weighIns);
  const checks = useStore((st) => st.muscleChecks);
  const unit = useStore((st) => st.profile.unit);
  const setMaintenance = useStore((st) => st.setMaintenance);
  if (!m) return null;
  const now = new Date();
  const status = maintenanceStatus(m, weighIns, now);
  const reset = resetDaysLeft(m, now);
  const last = status.kind === 'no-data' ? null : status.last;

  if (status.kind === 'above' && reset === null) {
    return (
      <Card style={[{ marginTop: 16 }, s.alert]}>
        <View style={s.head}>
          <Icon name="trending-up" size={20} color={colors.flameDeep} />
          <Text style={s.alertTitle}>{status.upLb > 0 ? `Up ${fmt(status.upLb, unit)} ${unit} in ${status.overDays} days` : 'Above your range'}</Text>
        </View>
        <Text style={s.body}>
          You're at {fmt(status.last.weightLb, unit)} {unit}, just above your {whole(m.lowLb, unit)} to {whole(m.highLb, unit)} range. Acting early is easier
          than later.
        </Text>
        <RangeBar m={m} weightLb={status.last.weightLb} unit={unit} />
        <View style={{ marginTop: 12, gap: 8 }}>
          {RESET_STEPS.map((t) => (
            <View key={t} style={s.step}>
              <Icon name="ellipse-outline" size={16} color={colors.text3} />
              <Text style={s.stepText}>{t}</Text>
            </View>
          ))}
        </View>
        <GButton
          title="Start my 7-day reset"
          onPress={() => {
            setMaintenance({ ...m, resetUntil: Date.now() + 7 * 24 * 3600 * 1000 });
            track('maintenance_reset_started');
          }}
          style={{ marginTop: 14 }}
        />
      </Card>
    );
  }

  const latestChecks = sortedChecks(checks).slice(-2);
  const strength =
    latestChecks.length === 2
      ? latestChecks[1].chairStands > latestChecks[0].chairStands
        ? `${latestChecks[1].chairStands} chair stands, up from ${latestChecks[0].chairStands}`
        : latestChecks[1].chairStands === latestChecks[0].chairStands
          ? `${latestChecks[1].chairStands} chair stands, same as your last check`
          : `${latestChecks[1].chairStands} chair stands, down from ${latestChecks[0].chairStands}`
      : null;

  return (
    <Card style={{ marginTop: 16 }}>
      <Text style={s.kicker}>{reset !== null ? `7-day reset · ${reset} ${reset === 1 ? 'day' : 'days'} left` : `Maintenance · month ${maintenanceMonth(m, now)}`}</Text>
      <View style={[s.head, { justifyContent: 'space-between', marginTop: 6 }]}>
        <Text style={s.title}>Weight range</Text>
        <Text
          style={[
            s.pill,
            status.kind === 'in'
              ? { backgroundColor: colors.greenSoft, color: colors.green }
              : status.kind === 'above'
                ? { backgroundColor: colors.flameSoft, color: colors.flameDeep }
                : { backgroundColor: colors.blueSoft, color: colors.blueText },
          ]}
        >
          {status.kind === 'in' ? 'In range' : status.kind === 'above' ? 'Above range' : status.kind === 'below' ? 'Below range' : 'Weigh in'}
        </Text>
      </View>
      <Text style={s.body}>
        {last ? `${fmt(last.weightLb, unit)} ${unit} · ${DAY_FULL[weekdayMon0(new Date(last.at))]}` : 'Weigh in on Monday and Thursday mornings to track your range.'}
      </Text>
      <RangeBar m={m} weightLb={last ? last.weightLb : null} unit={unit} />
      {reset !== null ? (
        <View style={{ marginTop: 12, gap: 8 }}>
          {RESET_STEPS.map((t) => (
            <View key={t} style={s.step}>
              <Icon name="checkmark-circle-outline" size={16} color={colors.blueText} />
              <Text style={s.stepText}>{t}</Text>
            </View>
          ))}
        </View>
      ) : strength ? (
        <View style={[s.head, { marginTop: 12 }]}>
          <Icon name="barbell" size={17} color={colors.green} />
          <Text style={s.stepText}>
            <Text style={{ fontFamily: font.bold, color: colors.text }}>Strength · </Text>
            {strength}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const s = StyleSheet.create({
  alert: { borderColor: 'rgba(224,106,16,0.35)', backgroundColor: '#FFF8F2' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertTitle: { color: colors.text, fontSize: 17, fontFamily: font.heavy },
  kicker: { color: colors.blueText, fontSize: 13, fontFamily: font.bold },
  title: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: 'hidden', fontSize: 12.5, fontFamily: font.bold },
  body: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20, marginTop: 4 },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.track, justifyContent: 'center' },
  range: { position: 'absolute', top: 0, bottom: 0, borderRadius: 5, backgroundColor: 'rgba(11,138,87,0.28)' },
  dot: {
    position: 'absolute',
    width: 16,
    height: 16,
    marginLeft: -8,
    borderRadius: 8,
    backgroundColor: colors.green,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  scale: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  scaleText: { color: colors.text3, fontSize: 12, fontFamily: font.regular },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepText: { flex: 1, color: colors.text2, fontSize: 14, fontFamily: font.regular },
});
