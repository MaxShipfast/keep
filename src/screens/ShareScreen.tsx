import React, { useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Eyebrow, GButton, H1, Screen } from '../components/ui';
import { KeepLogo } from '../components/Logo';
import { useStore } from '../store';
import { shareHeadline, shareStats, type WeightShow } from '../lib/shareCard';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'Share'>;

/** A progress card to share: the person picks how weight shows, and no body photos are ever used. */
export function ShareScreen({ navigation }: Props) {
  const state = useStore();
  const unit = state.profile.unit;
  const [show, setShow] = useState<WeightShow>('percent');
  const [busy, setBusy] = useState(false);
  const card = useRef<View>(null);
  const s = shareStats(state);
  const rows: Array<[string, string]> = [
    ['Protein goal hit', `${s.floor.hit} of ${s.floor.of} days`],
    ['Strength sessions', `${s.sessionsPerWeek} a week`],
    ...(s.chair ? [['Chair stands', `${s.chair.from} → ${s.chair.to}`] as [string, string]] : []),
  ];

  const share = async () => {
    if (busy) return;
    if (Platform.OS === 'web') {
      Alert.alert('Share from the app', 'Sharing the card works in the iPhone app.');
      return;
    }
    setBusy(true);
    try {
      const { captureRef } = await import('react-native-view-shot');
      const Sharing = await import('expo-sharing');
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share your progress' });
      track('progress_card_shared', { weight: show });
    } catch {
      Alert.alert("Couldn't make the image", 'Update Keep to the latest version and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Share your progress</Eyebrow>
      <H1>Make a progress card</H1>

      <View ref={card} collapsable={false} style={st.cardWrap}>
        <LinearGradient colors={['#4A7BFA', '#2546C8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <KeepLogo height={24} fontSize={19} color="#FFFFFF" mono />
            <Text style={st.month}>Month {s.month}</Text>
          </View>
          <Text style={st.kicker}>Protecting muscle on my GLP-1</Text>
          <Text style={st.headline} testID="share-headline">
            {shareHeadline(s, show, unit)}
          </Text>
          <View style={{ gap: 6, marginTop: 16 }}>
            {rows.map(([k, v]) => (
              <View key={k} style={st.statRow}>
                <Text style={st.statKey}>{k}</Text>
                <Text style={st.statVal}>{v}</Text>
              </View>
            ))}
          </View>
          <Text style={st.footer}>Tracked with Keep · protein and strength for GLP-1s</Text>
        </LinearGradient>
      </View>

      <Text style={st.label}>Show weight as</Text>
      <View style={st.seg} accessibilityRole="tablist">
        {(
          [
            ['percent', 'Percent'],
            ['amount', unit === 'kg' ? 'Kilograms' : 'Pounds'],
            ['hide', 'Hide'],
          ] as Array<[WeightShow, string]>
        ).map(([k, l]) => (
          <Pressable
            key={k}
            onPress={() => setShow(k)}
            accessibilityRole="tab"
            accessibilityState={{ selected: show === k }}
            style={[st.segBtn, show === k && st.segOn]}
          >
            <Text style={[st.segText, show === k && { color: '#fff' }]}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={st.note}>No body photos, ever. You choose what shows.</Text>
      <GButton title={busy ? 'One moment…' : 'Share image'} onPress={share} disabled={busy} style={{ marginTop: 20 }} />
      <Text style={st.fine}>Use Save Image in the share sheet to keep a copy in Photos.</Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  cardWrap: { marginTop: 18, borderRadius: 24, overflow: 'hidden' },
  card: { padding: 20, borderRadius: 24 },
  month: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, fontFamily: font.bold },
  kicker: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontFamily: font.semibold, marginTop: 22 },
  headline: { color: '#FFFFFF', fontSize: 28, lineHeight: 34, fontFamily: font.heavy, letterSpacing: -0.6, marginTop: 6 },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  statKey: { color: 'rgba(255,255,255,0.9)', fontSize: 14.5, fontFamily: font.semibold },
  statVal: { color: '#FFFFFF', fontSize: 14.5, fontFamily: font.heavy },
  footer: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontFamily: font.semibold, marginTop: 18 },
  label: { color: colors.text, fontSize: 15, fontFamily: font.bold, marginTop: 22, marginBottom: 10 },
  seg: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: 14, padding: 4 },
  segBtn: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.blue },
  segText: { color: colors.text2, fontSize: 14.5, fontFamily: font.bold },
  note: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 10 },
  fine: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, textAlign: 'center', marginTop: 10 },
});
