import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Card, Eyebrow, GButton, GhostButton, H1, Lede, Screen } from '../components/ui';
import { RangeBar } from '../components/MaintenanceCard';
import { useStore, floorG } from '../store';
import { defaultRange, maintenanceMonth } from '../lib/maintenance';
import { confirmAction } from '../lib/confirm';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';
import { SourcesLink } from '../components/SourcesLink';

type Props = NativeStackScreenProps<RootStackParamList, 'Maintenance'>;

/** Start maintenance mode (stopping or tapering), or adjust and turn it off. */
export function MaintenanceScreen({ navigation }: Props) {
  const profile = useStore((st) => st.profile);
  const m = useStore((st) => st.maintenance);
  const setMaintenance = useStore((st) => st.setMaintenance);
  const unit = profile.unit;
  const [range, setRange] = useState(m ? { lowLb: m.lowLb, highLb: m.highLb } : defaultRange(profile.weightLb));
  const show = (lb: number) => Math.round(unit === 'kg' ? lb * 0.45359237 : lb);
  const shift = (d: number) => setRange((r) => ({ lowLb: r.lowLb + d, highLb: r.highLb + d }));
  const rows: Array<[IconName, string, string]> = [
    ['nutrition-outline', 'Keep your protein goal', `${floorG(profile)} g a day, the same as now`],
    ['barbell-outline', 'Keep 3 strength sessions a week', 'Strength training helps you keep your muscle'],
    ['resize-outline', 'Hold a weight range', `${show(range.lowLb)} to ${show(range.highLb)} ${unit}. We warn you early if you drift up.`],
    ['scale-outline', 'Weigh in twice a week', 'Mondays and Thursdays'],
  ];
  const draft = { startedAt: m?.startedAt ?? Date.now(), resetUntil: m?.resetUntil ?? null, ...range };

  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>{m ? `Maintenance · month ${maintenanceMonth(m)}` : 'Stopping or tapering'}</Eyebrow>
      <H1>{m ? 'Maintenance mode is on' : "Keep what you've built"}</H1>
      <Lede>
        In the SURMOUNT-4 trial, after 36 weeks on tirzepatide, people switched to placebo saw their weight rise 14% on average over the next year. A plan
        helps you notice early.
      </Lede>
      <Card style={{ marginTop: 18, paddingVertical: 4 }}>
        {rows.map(([icon, title, sub], i) => (
          <View key={title} style={[s.row, i > 0 && s.sep]}>
            <View style={s.icon}>
              <Icon name={icon} size={19} color={colors.blueText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{title}</Text>
              <Text style={s.sub}>{sub}</Text>
            </View>
          </View>
        ))}
      </Card>
      <Card style={{ marginTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.title}>Your range</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => shift(-1)} accessibilityRole="button" accessibilityLabel="Lower the range" style={s.shift}>
              <Icon name="remove" size={18} color={colors.blueText} />
            </Pressable>
            <Pressable onPress={() => shift(1)} accessibilityRole="button" accessibilityLabel="Raise the range" style={s.shift}>
              <Icon name="add" size={18} color={colors.blueText} />
            </Pressable>
          </View>
        </View>
        <RangeBar m={draft} weightLb={profile.weightLb} unit={unit} />
      </Card>
      <Text style={s.fine}>Only change or stop your medication with your prescriber.</Text>
      <SourcesLink topic="maintenance" style={{ marginTop: 4 }} />
      {m ? (
        <>
          <GButton
            title="Save range"
            onPress={() => {
              setMaintenance({ ...m, ...range });
              navigation.goBack();
            }}
            style={{ marginTop: 18 }}
          />
          <GhostButton
            title="Turn off maintenance mode"
            onPress={() =>
              confirmAction({
                title: 'Turn off maintenance mode?',
                message: 'Your range and weigh-in reminders stop. Your logs stay.',
                confirm: 'Turn off',
                onConfirm: () => {
                  setMaintenance(null);
                  track('maintenance_stopped');
                  navigation.goBack();
                },
              })
            }
          />
        </>
      ) : (
        <GButton
          title="Start maintenance mode"
          onPress={() => {
            setMaintenance({ startedAt: Date.now(), resetUntil: null, ...range });
            track('maintenance_started');
            navigation.popTo('Home', { screen: 'Today' });
          }}
          style={{ marginTop: 18 }}
        />
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  icon: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  sub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 1 },
  shift: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  fine: { color: colors.text3, fontSize: 13, fontFamily: font.regular, textAlign: 'center', marginTop: 14 },
});
