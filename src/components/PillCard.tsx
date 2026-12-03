import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Icon } from './Icon';
import { colors, font } from '../theme';
import { Card, LinkCard, PillButton } from './ui';
import { PillIcon } from './MedIcons';
import { useStore, floorG } from '../store';
import { dateKey } from '../lib/dates';
import { PILL_WAIT_MIN, clockTime, formatDose, pillHasWait, pillPhase } from '../lib/meds';
import { perMeal } from '../lib/plan';
import { track } from '../lib/analytics';

/** Protein-first breakfasts offered until the user has saved foods of their own. */
export const QUICK_PICKS = [
  { name: 'Greek yogurt + whey', proteinG: 34, calories: 290 },
  { name: '2 eggs + turkey bacon', proteinG: 22, calories: 250 },
  { name: 'Protein coffee', proteinG: 30, calories: 180 },
];

/** Re-renders every `ms` so countdowns stay current. */
export function useNow(ms = 15_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function Countdown({ left, total }: { left: number; total: number }) {
  const size = 64;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-90deg' }] }]}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.blue}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - left / total)}
        />
      </Svg>
      <Text style={s.cdBig}>{left}</Text>
      <Text style={s.cdUnit}>min</Text>
    </View>
  );
}

/** Today's pill: take it, wait (Wegovy pill), then a protein-first breakfast. */
export function PillCard({ onLogEarlier, onOpenMeds }: { onLogEarlier: () => void; onOpenMeds: () => void }) {
  const profile = useStore((st) => st.profile);
  const doseLogs = useStore((st) => st.doseLogs);
  const mealsByDate = useStore((st) => st.mealsByDate);
  const myFoods = useStore((st) => st.myFoods);
  const remindersOn = useStore((st) => st.remindersOn);
  const logDose = useStore((st) => st.logDose);
  const logMeal = useStore((st) => st.logMeal);
  const logSavedFood = useStore((st) => st.logSavedFood);
  // The tick only triggers re-renders; read the clock fresh so a pill logged a moment ago never
  // shows more than the full 30 minutes.
  useNow();
  const now = new Date();
  const meals = mealsByDate[dateKey(now)] ?? [];
  const phase = pillPhase(profile.med, doseLogs, meals.map((m) => m.at), now);
  const med = `${profile.med}${profile.doseMg !== null ? ` ${formatDose(profile.doseMg)}` : ''}`;
  const wait = pillHasWait(profile.med);

  if (phase.kind === 'due') {
    return (
      <Card style={{ marginTop: 16 }}>
        <View style={s.row}>
          <View style={s.tile}>
            <PillIcon size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>Morning pill</Text>
            <Text style={s.sub}>
              {med} · {wait ? 'with up to 4 oz of water' : 'any time, with or without food'}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 }}>
          <PillButton
            title="I took it"
            icon="checkmark"
            onPress={() => {
              logDose({ at: Date.now(), doseMg: profile.doseMg, site: null });
              // Only that a dose was logged: no medication details in analytics.
              track('dose_logged', { form: 'pill' });
            }}
          />
          <Pressable onPress={onLogEarlier} accessibilityRole="button" hitSlop={8}>
            <Text style={s.link}>Took it earlier?</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  if (phase.kind === 'wait') {
    const left = Math.min(PILL_WAIT_MIN, Math.max(1, Math.ceil((phase.until - now.getTime()) / 60_000)));
    return (
      <Card style={{ marginTop: 16 }}>
        <View style={s.row}>
          <Countdown left={left} total={PILL_WAIT_MIN} />
          <View style={{ flex: 1 }}>
            <Text style={s.title}>Pill taken at {clockTime(phase.takenAt)}</Text>
            <Text style={s.sub}>
              Water only until {clockTime(phase.until)}. No food, coffee or other medicines yet.
            </Text>
          </View>
        </View>
        <View style={s.then}>
          <Icon name="restaurant-outline" size={17} color={colors.blueText} />
          <Text style={s.thenText}>
            Then: breakfast with <Text style={{ fontFamily: font.bold, color: colors.text }}>{perMeal(floorG(profile))} g protein</Text>
          </Text>
        </View>
        <Text style={s.note}>
          {remindersOn ? "We send one quiet alert when it's time to eat." : "Turn on reminders in Settings for an alert when it's time to eat."}
        </Text>
      </Card>
    );
  }

  if (phase.kind === 'eat') {
    const saved = [...myFoods].sort((a, b) => b.uses - a.uses || b.lastAt - a.lastAt).slice(0, 3);
    const picks = saved.length >= 3 ? saved : [...saved, ...QUICK_PICKS.filter((q) => !saved.some((f) => f.name === q.name))].slice(0, 3);
    return (
      <Card style={{ marginTop: 16 }}>
        <View style={s.row}>
          <View style={[s.tile, { backgroundColor: colors.greenSoft }]}>
            <Icon name="restaurant" size={22} color={colors.green} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>You can eat now</Text>
            <Text style={s.sub}>Start with protein. One tap to log{saved.length ? ' from My foods' : ''}:</Text>
          </View>
        </View>
        {picks.map((f, i) => (
          <View key={f.name} style={[s.pick, i === 0 && { marginTop: 10 }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.pickName}>{f.name}</Text>
              <Text style={s.pickMeta}>
                {f.proteinG} g protein{f.calories ? ` · ${f.calories} cal` : ''}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                if ('id' in f) logSavedFood(f.id);
                else logMeal({ name: f.name, proteinG: f.proteinG, calories: f.calories, source: 'manual' });
                track('meal_logged', { source: 'pill_breakfast' });
              }}
              accessibilityRole="button"
              accessibilityLabel={`Log ${f.name}`}
              hitSlop={6}
              style={s.add}
            >
              <Icon name="add" size={20} color={colors.blueText} />
            </Pressable>
          </View>
        ))}
      </Card>
    );
  }

  return (
    <LinkCard
      icon="checkmark-circle"
      art="check"
      tint="green"
      title={`Pill taken at ${clockTime(phase.takenAt)}`}
      sub={`${med} · next one tomorrow`}
      onPress={onOpenMeds}
      style={{ marginTop: 16 }}
    />
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  sub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 2 },
  link: { color: colors.blueText, fontSize: 14, fontFamily: font.bold },
  cdBig: { color: colors.text, fontSize: 19, fontFamily: font.heavy, lineHeight: 21 },
  cdUnit: { color: colors.text2, fontSize: 10.5, fontFamily: font.semibold },
  then: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  thenText: { flex: 1, color: colors.text2, fontSize: 14, fontFamily: font.regular },
  note: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 17, marginTop: 8 },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  pickName: { color: colors.text, fontSize: 15, fontFamily: font.semibold },
  pickMeta: { color: colors.text2, fontSize: 13, fontFamily: font.regular, marginTop: 1 },
  add: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
});
