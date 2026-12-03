import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Art, type ArtName } from './Art';
import { colors, font, gradients, radius } from '../theme';

/** Round back button shown at the top of every non-root screen. */
export function BackButton({ onPress, style }: { onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [
        {
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.line,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'flex-start',
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Icon name="chevron-back" size={20} color={colors.text2} />
    </Pressable>
  );
}

export function Screen({
  children,
  scroll = false,
  style,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const inner = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[{ padding: 24, paddingBottom: 48 }, style]}
      showsVerticalScrollIndicator={false}
      // Without this the first tap on a button while the keyboard is up only dismisses the keyboard.
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, padding: 24 }, style]}>{children}</View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ground }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {inner}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function GButton({
  title,
  onPress,
  style,
  disabled,
}: {
  title: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [{ opacity: pressed && !disabled ? 0.85 : 1 }, style]}
    >
      {disabled ? (
        // A flat grey reads as "not yet" on the light theme; a faded gradient looked broken.
        <View style={[s.cta, s.ctaOff]}>
          <Text style={[s.ctaText, s.ctaTextOff]}>{title}</Text>
        </View>
      ) : (
        <LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={s.cta}>
          <Text style={s.ctaText}>{title}</Text>
        </LinearGradient>
      )}
    </Pressable>
  );
}

export function GhostButton({
  title,
  onPress,
  style,
  textColor,
}: {
  title: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  /** For ghost buttons drawn over the dark camera. */
  textColor?: string;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.ghost, { opacity: pressed ? 0.7 : 1 }, style]}>
      <Text style={[s.ghostText, textColor ? { color: textColor } : null]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Eyebrow({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.eyebrow, style]}>{children}</Text>;
}

export function H1({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.h1, style]}>{children}</Text>;
}

export function Lede({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.lede, style]}>{children}</Text>;
}

export function ProgressDots({ step, total = 5 }: { step: number; total?: number }) {
  return (
    <View style={s.progressRow}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[s.progressBar, i < step && { backgroundColor: colors.blue }]} />
      ))}
    </View>
  );
}

export function OptionCard({
  title,
  sub,
  selected,
  onPress,
}: {
  title: string;
  sub?: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.opt,
        selected && { borderColor: colors.blue, backgroundColor: colors.blueSoft },
        pressed && { opacity: 0.9 },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={s.optTitle}>{title}</Text>
        {sub ? <Text style={s.optSub}>{sub}</Text> : null}
      </View>
      <View style={[s.tick, selected && { borderColor: colors.blue, backgroundColor: colors.blue }]}>
        {selected ? <View style={s.tickInner} /> : null}
      </View>
    </Pressable>
  );
}

/** Title row at the top of a tab, with an optional action on the right. */
export function TabHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={s.tabHead}>
      <Text style={s.tabTitle} accessibilityRole="header">
        {title}
      </Text>
      {right}
    </View>
  );
}

const TINTS = {
  blue: { bg: colors.blueSoft, fg: colors.blueText },
  green: { bg: colors.greenSoft, fg: colors.green },
  flame: { bg: colors.flameSoft, fg: colors.flame },
};

/** A tappable card: tinted icon tile, a title, a line under it, and a chevron. */
export function LinkCard({
  icon,
  art,
  tint = 'blue',
  title,
  sub,
  onPress,
  style,
}: {
  icon: IconName;
  /** 3D art for the tile instead of the flat icon (the Today cards). */
  art?: ArtName;
  tint?: keyof typeof TINTS;
  title: string;
  sub?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const t = TINTS[tint];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.card, s.linkCard, pressed && { opacity: 0.85 }, style]}
    >
      <View style={[s.linkTile, { backgroundColor: t.bg }]}>
        {art ? <Art name={art} size={32} /> : <Icon name={icon} size={22} color={t.fg} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.linkTitle}>{title}</Text>
        {sub ? <Text style={s.linkSub}>{sub}</Text> : null}
      </View>
      <Icon name="chevron-forward" size={17} color={colors.text3} />
    </Pressable>
  );
}

/** A selectable option: days, doses, injection sites, symptoms. */
export function Chip({
  label,
  selected,
  onPress,
  hint,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Small second line, e.g. "Suggested". */
  hint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      style={({ pressed }) => [s.chip, selected && s.chipOn, pressed && { opacity: 0.85 }, style]}
    >
      <Text style={[s.chipText, selected && s.chipTextOn]} numberOfLines={1}>
        {label}
      </Text>
      {hint ? <Text style={s.chipHint}>{hint}</Text> : null}
    </Pressable>
  );
}

/** Small rounded button for actions inside cards. */
export function PillButton({
  title,
  onPress,
  kind = 'primary',
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'plain';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const color = kind === 'primary' ? '#fff' : kind === 'soft' ? colors.blueText : colors.text2;
  const inner = (
    <>
      {icon ? <Icon name={icon} size={16} color={color} /> : null}
      <Text style={[s.pillText, { color }]}>{title}</Text>
    </>
  );
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={4} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }, style]}>
      {kind === 'primary' ? (
        <LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={s.pill}>
          {inner}
        </LinearGradient>
      ) : (
        <View style={[s.pill, kind === 'soft' ? { backgroundColor: colors.blueSoft } : { backgroundColor: colors.surface2 }]}>{inner}</View>
      )}
    </Pressable>
  );
}

/** Title row for screens shown as a sheet, with a close button. */
export function SheetHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View style={s.sheetHead}>
      <Text style={s.sheetTitle} accessibilityRole="header">
        {title}
      </Text>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} style={s.sheetClose}>
        <Icon name="close" size={20} color={colors.text2} />
      </Pressable>
    </View>
  );
}

export function InsightCard({ children, style, icon }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; icon?: IconName }) {
  // The icon sits beside the text, not inside it: an SVG nested in a line of text can sit off the baseline.
  return (
    <View style={[s.insight, icon && s.insightRow, style]}>
      {icon ? <Icon name={icon} size={14} color={colors.blue} style={{ marginTop: 2 }} /> : null}
      <Text style={[s.insightText, icon && { flex: 1 }]}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  cta: {
    padding: 17,
    borderRadius: radius.card,
    alignItems: 'center',
  },
  ctaText: { color: '#fff', fontSize: 17, fontFamily: font.bold },
  ctaOff: { backgroundColor: colors.surface2 },
  ctaTextOff: { color: colors.text3 },
  ghost: { padding: 12, alignItems: 'center' },
  ghostText: { color: colors.text2, fontSize: 15, fontFamily: font.semibold },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: 16,
  },
  eyebrow: { color: colors.blue, fontSize: 14, fontFamily: font.bold },
  h1: { color: colors.text, fontSize: 30, fontFamily: font.heavy, letterSpacing: -0.5, lineHeight: 36, marginTop: 10 },
  lede: { color: colors.text2, fontSize: 16, fontFamily: font.regular, lineHeight: 25, marginTop: 12 },
  progressRow: { flexDirection: 'row', gap: 5, marginBottom: 26, marginTop: 8 },
  progressBar: { height: 3, flex: 1, borderRadius: 2, backgroundColor: colors.track },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 17,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    marginTop: 10,
  },
  optTitle: { color: colors.text, fontSize: 16.5, fontFamily: font.semibold },
  optSub: { color: colors.text2, fontSize: 14, fontFamily: font.regular, marginTop: 3 },
  tick: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    marginLeft: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
  tabHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  tabTitle: { color: colors.text, fontSize: 28, fontFamily: font.heavy, letterSpacing: -0.5 },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  linkTile: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  linkTitle: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  linkSub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 2 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { borderColor: colors.blue, borderWidth: 1.5, backgroundColor: colors.blueSoft },
  chipText: { color: colors.text, fontSize: 15, fontFamily: font.semibold },
  chipTextOn: { color: colors.blueText, fontFamily: font.bold },
  chipHint: { color: colors.blueText, fontSize: 11.5, fontFamily: font.bold, marginTop: 1 },
  pill: { height: 38, paddingHorizontal: 15, borderRadius: 19, flexDirection: 'row', alignItems: 'center', gap: 6 },
  pillText: { fontSize: 14.5, fontFamily: font.bold },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  sheetTitle: { color: colors.text, fontSize: 22, fontFamily: font.heavy, letterSpacing: -0.4, flex: 1 },
  sheetClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  insight: {
    backgroundColor: colors.blueSoft,
    borderColor: 'rgba(61,123,255,0.3)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
  },
  insightText: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 21 },
});
