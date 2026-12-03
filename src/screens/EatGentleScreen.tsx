import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Card, Eyebrow, H1, Lede, Screen } from '../components/ui';
import { useStore, floorG, todayProtein } from '../store';
import { dateKey } from '../lib/dates';
import {
  FIBER_FOODS,
  FIBER_TARGET_G,
  NAUSEA_FOODS,
  SMALL_MEAL_TIMES,
  WATER_TARGET_CUPS,
  smallMealSplit,
  type GentleFood,
} from '../lib/gentleFoods';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';
import { SourcesLink } from '../components/SourcesLink';

type Props = NativeStackScreenProps<RootStackParamList, 'EatGentle'>;

/** Eating on a side-effect day: gentle protein for nausea, or fibre and fluids for constipation. */
export function EatGentleScreen({ navigation, route }: Props) {
  const kind = route.params.kind;
  const state = useStore();
  const logMeal = useStore((st) => st.logMeal);
  const addWater = useStore((st) => st.addWater);
  const floor = floorG(state.profile);
  const eaten = todayProtein(state);
  const today = dateKey();
  const meals = state.mealsByDate[today] ?? [];
  const fiber = meals.reduce((sum, m) => sum + (m.fiberG ?? 0), 0);
  const water = state.waterByDate[today] ?? 0;
  const nausea = kind === 'nausea';
  const small = smallMealSplit(floor);
  const smallDone = Math.min(5, Math.floor(eaten / Math.max(1, small)));
  const foods = nausea ? NAUSEA_FOODS : FIBER_FOODS;

  const log = (f: GentleFood) => {
    logMeal({ name: f.name, proteinG: f.proteinG, calories: f.calories, fiberG: f.fiberG, source: 'manual' });
    track('meal_logged', { source: nausea ? 'gentle_nausea' : 'gentle_fiber' });
  };

  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>{nausea ? 'Nausea logged today' : 'Constipation logged today'}</Eyebrow>
      <H1>{nausea ? 'Gentle protein for today' : 'Fiber and fluids, with protein'}</H1>
      <Lede>
        {nausea
          ? `Your ${floor} g split into 5 small meals is easier than 3 big ones.`
          : 'Keep your protein, and add fiber and water a little at a time.'}
      </Lede>

      {nausea ? (
        <>
          <View style={s.split} accessible accessibilityLabel={`${smallDone} of 5 small meals of ${small} grams eaten so far`}>
            {SMALL_MEAL_TIMES.map((t, i) => (
              <View key={t} style={[s.splitTile, i < smallDone && s.splitOn]}>
                <Text style={[s.splitG, i < smallDone && { color: colors.blueText }]}>{small} g</Text>
                <Text style={s.splitT}>{t}</Text>
              </View>
            ))}
          </View>
          <View style={s.tips}>
            {['Small portions', 'Cold or bland', 'Lower fat', "Sip, don't gulp"].map((t) => (
              <Text key={t} style={s.tipChip}>
                {t}
              </Text>
            ))}
          </View>
        </>
      ) : (
        <Card style={{ marginTop: 18, gap: 14 }}>
          <Meter label="Fiber" value={fiber} target={FIBER_TARGET_G} unit="g" />
          <View>
            <Meter label="Water" value={water} target={WATER_TARGET_CUPS} unit="cups" />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Pressable
                onPress={() => addWater(-1)}
                disabled={water === 0}
                accessibilityRole="button"
                accessibilityLabel="Remove a cup of water"
                style={[s.cupBtn, water === 0 && { opacity: 0.4 }]}
              >
                <Icon name="remove" size={18} color={colors.blueText} />
              </Pressable>
              <Pressable onPress={() => addWater(1)} accessibilityRole="button" accessibilityLabel="Add a cup of water" style={[s.cupBtn, { flex: 1 }]}>
                <Icon name="water" size={16} color={colors.blueText} />
                <Text style={s.cupText}>Add a cup</Text>
              </Pressable>
            </View>
          </View>
        </Card>
      )}

      <Card style={{ marginTop: 14, paddingVertical: 4 }}>
        {foods.map((f, i) => (
          <View key={f.name} style={[s.row, i > 0 && s.sep]}>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{f.name}</Text>
              <Text style={s.meta}>
                {f.amount} · {nausea ? 'about ' : ''}
                <Text style={{ color: colors.blueText, fontFamily: font.bold }}>{f.proteinG} g</Text> protein
                {f.fiberG ? ` · ${f.fiberG} g fiber` : ''}
              </Text>
            </View>
            <Pressable onPress={() => log(f)} accessibilityRole="button" accessibilityLabel={`Log ${f.name}`} hitSlop={6} style={s.add}>
              <Icon name="add" size={20} color={colors.blueText} />
            </Pressable>
          </View>
        ))}
      </Card>
      <Text style={s.fine}>
        {nausea
          ? "Protein amounts are typical values; check your labels. If you can't keep fluids down, contact your prescriber."
          : 'If it lasts more than a few days, or comes with bad stomach pain, contact your prescriber.'}
      </Text>
      <SourcesLink topic="side-effects" style={{ marginTop: 6 }} />
    </Screen>
  );
}

function Meter({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value} of ${target} ${unit}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={s.meterLabel}>{label}</Text>
        <Text style={s.meterVal}>
          <Text style={{ color: colors.text, fontFamily: font.heavy }}>{value}</Text> of {target} {unit}
        </Text>
      </View>
      <View style={s.track}>
        <View style={[s.fill, { width: `${Math.min(100, (value / target) * 100)}%` }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  split: { flexDirection: 'row', gap: 6, marginTop: 18 },
  splitTile: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  splitOn: { backgroundColor: colors.blueSoft, borderColor: 'rgba(47,99,238,0.35)' },
  splitG: { color: colors.text, fontSize: 15, fontFamily: font.heavy },
  splitT: { color: colors.text2, fontSize: 11.5, fontFamily: font.semibold, marginTop: 1 },
  tips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  tipChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    fontSize: 13,
    fontFamily: font.semibold,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  name: { color: colors.text, fontSize: 15.5, fontFamily: font.semibold },
  meta: { color: colors.text2, fontSize: 13, fontFamily: font.regular, marginTop: 2 },
  add: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  fine: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 17, marginTop: 12 },
  meterLabel: { color: colors.text, fontSize: 15, fontFamily: font.bold },
  meterVal: { color: colors.text2, fontSize: 14, fontFamily: font.regular },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.track, marginTop: 8, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.blue },
  cupBtn: {
    height: 40,
    minWidth: 48,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  cupText: { color: colors.blueText, fontSize: 14.5, fontFamily: font.bold },
});
