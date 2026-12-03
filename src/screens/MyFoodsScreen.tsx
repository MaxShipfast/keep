import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { useStore } from '../store';
import { dateKey } from '../lib/dates';
import { confirmAction } from '../lib/confirm';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'MyFoods'>;

/** Meals saved from scans, most recent first, each one tap to log again (with an undo). */
export function MyFoodsScreen({ navigation }: Props) {
  const foods = useStore((st) => st.myFoods);
  const logSavedFood = useStore((st) => st.logSavedFood);
  const removeMeal = useStore((st) => st.removeMeal);
  const deleteFood = useStore((st) => st.deleteFood);
  const [toast, setToast] = useState<{ name: string; g: number; mealId: string } | null>(null);
  const loggedAny = useRef(false);
  const sorted = useMemo(() => [...foods].sort((a, b) => b.lastAt - a.lastAt), [foods]);

  // The undo offer fades after a few seconds.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const add = (id: string) => {
    logSavedFood(id);
    const today = useStore.getState().mealsByDate[dateKey()] ?? [];
    const meal = today[today.length - 1];
    if (meal) setToast({ name: meal.name, g: meal.proteinG, mealId: meal.id });
    loggedAny.current = true;
    track('meal_logged', { source: 'my_foods' });
  };

  // After logging, Done goes straight back to Today (closing the scanner too).
  const done = () => (loggedAny.current ? navigation.popTo('Home', { screen: 'Today' }) : navigation.goBack());

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ground }}>
      <View style={s.head}>
        <Text style={s.title} accessibilityRole="header">
          My foods
        </Text>
        <Pressable onPress={done} accessibilityRole="button" hitSlop={10}>
          <Text style={s.done}>Done</Text>
        </Pressable>
      </View>
      {sorted.length === 0 ? (
        <View style={s.empty}>
          <View style={s.emptyIcon}>
            <Icon name="bookmark-outline" size={28} color={colors.blueText} />
          </View>
          <Text style={s.emptyTitle}>Nothing saved yet</Text>
          <Text style={s.emptySub}>Scan a meal with "Save to My foods" on, and it shows here for one-tap logging next time.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}>
          <View style={s.meta}>
            <Text style={s.metaText}>Saved · {sorted.length}</Text>
            <Text style={s.metaText}>Recent</Text>
          </View>
          <View style={s.list}>
            {sorted.map((f, i) => (
              <Pressable
                key={f.id}
                onLongPress={() =>
                  confirmAction({
                    title: `Remove ${f.name}?`,
                    message: 'It comes off My foods. Meals you already logged stay.',
                    confirm: 'Remove',
                    destructive: true,
                    onConfirm: () => deleteFood(f.id),
                  })
                }
                accessibilityHint="Long press to remove it from My foods"
                style={[s.row, i > 0 && s.sep]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{f.name}</Text>
                  <Text style={s.sub}>
                    {f.proteinG}g protein{f.calories ? ` · ${f.calories} cal` : ''}
                  </Text>
                </View>
                <Pressable onPress={() => add(f.id)} accessibilityRole="button" accessibilityLabel={`Log ${f.name}`} hitSlop={6} style={s.add}>
                  <Icon name="add" size={22} color={colors.blueText} />
                </Pressable>
              </Pressable>
            ))}
          </View>
          <Text style={s.hint}>Long press a food to remove it.</Text>
        </ScrollView>
      )}
      {toast ? (
        <View style={s.toast} accessibilityLiveRegion="polite">
          <Icon name="checkmark-circle" size={20} color={colors.green} />
          <Text style={s.toastText} numberOfLines={1}>
            Logged {toast.name} · +{toast.g}g
          </Text>
          <Pressable
            onPress={() => {
              removeMeal(toast.mealId);
              setToast(null);
              track('meal_undo');
            }}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={s.undo}>Undo</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  title: { color: colors.text, fontSize: 24, fontFamily: font.heavy, letterSpacing: -0.4 },
  done: { color: colors.blueText, fontSize: 16, fontFamily: font.bold },
  meta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 8 },
  metaText: { color: colors.text2, fontSize: 13.5, fontFamily: font.semibold },
  list: { borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  name: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  sub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 2 },
  add: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  hint: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, textAlign: 'center', marginTop: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingBottom: 80 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.text, fontSize: 18, fontFamily: font.bold, marginTop: 14 },
  emptySub: { color: colors.text2, fontSize: 14.5, fontFamily: font.regular, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    shadowColor: '#101828',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  toastText: { flex: 1, color: colors.text, fontSize: 14.5, fontFamily: font.semibold },
  undo: { color: colors.blueText, fontSize: 15, fontFamily: font.bold },
});
