import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from './Icon';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors, font, gradients } from '../theme';
import { track } from '../lib/analytics';
import type { TabParamList } from '../nav';

const TABS: Record<keyof TabParamList, { label: string; on: IconName; off: IconName }> = {
  Today: { label: 'Today', on: 'home', off: 'home-outline' },
  Progress: { label: 'Progress', on: 'stats-chart', off: 'stats-chart-outline' },
  Strength: { label: 'Strength', on: 'barbell', off: 'barbell-outline' },
  Meds: { label: 'Meds', on: 'medkit', off: 'medkit-outline' },
};

/** Four tabs with a raised Scan button in the middle, the app's most frequent action. */
export function KeepTabBar({ state, navigation, insets }: BottomTabBarProps) {
  const tabs = state.routes.map((route, index) => {
    const meta = TABS[route.name as keyof TabParamList];
    const focused = state.index === index;
    const onPress = () => {
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) {
        navigation.navigate(route.name, route.params);
        track('tab_open', { tab: route.name });
      }
    };
    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={meta.label}
        style={s.item}
      >
        <Icon name={focused ? meta.on : meta.off} size={24} color={focused ? colors.blue : colors.text3} />
        <Text style={[s.label, focused && s.labelOn]} numberOfLines={1}>
          {meta.label}
        </Text>
      </Pressable>
    );
  });

  const scan = (
    <Pressable
      key="scan"
      onPress={() => {
        track('tab_open', { tab: 'Scan' });
        navigation.navigate('Scan');
      }}
      accessibilityRole="button"
      accessibilityLabel="Scan a meal"
      style={s.item}
    >
      <View style={s.scanRing}>
        <LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={s.scanBtn}>
          <Icon name="scan" size={26} color="#fff" />
        </LinearGradient>
      </View>
      <Text style={[s.label, s.scanLabel]}>Scan</Text>
    </Pressable>
  );

  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {tabs.slice(0, 2)}
      {scan}
      {tabs.slice(2)}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  item: { flex: 1, alignItems: 'center', gap: 3, paddingTop: 2, minHeight: 44 },
  label: { color: colors.text3, fontSize: 11, fontFamily: font.semibold },
  labelOn: { color: colors.blue, fontFamily: font.bold },
  // The white ring lifts the button off the bar; the negative margin keeps its label level with the others.
  scanRing: {
    marginTop: -40,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.blue,
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  scanBtn: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  scanLabel: { color: colors.blueText, fontFamily: font.bold },
});
