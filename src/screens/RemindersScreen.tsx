import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../components/Icon';
import { Art } from '../components/Art';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { Screen, GButton, Eyebrow, H1, Lede } from '../components/ui';
import { useStore } from '../store';
import { DAY_FULL } from '../lib/dates';
import { nextCheckDate } from '../lib/muscleCheck';
import { clockLabel } from './QuizScreens';
import { reminderPermission, enableReminders } from '../lib/reminders';
import { track } from '../lib/analytics';
import { designCapture } from '../lib/designCapture';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'Reminders'>;

/**
 * Explains exactly which reminders Keep sends before iOS shows its one-time permission prompt.
 * Shown once after purchase; if the question was already answered it forwards straight to Home.
 */
export function RemindersScreen({ navigation }: Props) {
  const profile = useStore((st) => st.profile);
  const trialEndsAt = useStore((st) => st.trialEndsAt);
  const checks = useStore((st) => st.muscleChecks);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  const toHome = () => navigation.reset({ index: 0, routes: [{ name: 'Home' }] });

  useEffect(() => {
    reminderPermission().then((p) => {
      if (!mounted.current) return;
      if (designCapture) {
        setReady(true);
        return;
      }
      if (p === 'granted') {
        useStore.getState().setRemindersOn(true);
        toHome();
      } else if (p === 'denied') {
        toHome();
      } else {
        setReady(true);
      }
    });
    return () => {
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.ground }} />;

  const reminderDay = trialEndsAt
    ? new Date(trialEndsAt - 30 * 3600 * 1000).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
    : null;
  const rows: Array<[IconName, string, string]> = [];
  if (reminderDay) rows.push(['calendar-outline', 'Trial reminder', `${reminderDay}, a day before your trial ends`]);
  const pill = profile.medForm === 'pill';
  if (pill) rows.push(['sunny-outline', 'Pill mornings', `${profile.pillTime ? clockLabel(profile.pillTime) : '7:00'} each day, worded discreetly on your lock screen`]);
  else rows.push(['sunny-outline', 'Shot day', `${DAY_FULL[profile.shotDay]} mornings, worded discreetly on your lock screen`]);
  rows.push(['flame-outline', 'Evening protein check', "7:30 pm, only if you're short"]);
  const check = nextCheckDate(checks);
  if (check) rows.push(['trending-up-outline', 'Monthly muscle check', `Every 4 weeks, next on ${check.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`]);
  rows.push(['shield-checkmark-outline', 'Weekly Muscle Guard score', 'Sunday evenings']);

  const onEnable = async () => {
    if (busy) return;
    setBusy(true);
    const granted = await enableReminders().catch(() => false);
    track('reminders_prompt', { granted });
    if (mounted.current) toHome();
  };

  return (
    <Screen scroll>
      <View style={st.iconWrap}>
        <Art name="bell" size={64} />
      </View>
      <Eyebrow style={{ textAlign: 'center', marginTop: 20 }}>{reminderDay ? 'Your trial has started' : 'Stay on track'}</Eyebrow>
      <H1 style={{ textAlign: 'center' }}>{reminderDay ? "We'll remind you before it ends" : 'Nudges that protect your streak'}</H1>
      <Lede style={{ textAlign: 'center' }}>
        {profile.medForm === 'pill'
          ? 'Your pill reminder, and one protein nudge a day at most. Nothing about your medication shows on your lock screen.'
          : 'One nudge a day at most. Nothing about your medication shows on your lock screen.'}
      </Lede>
      <View style={st.list}>
        {rows.map(([icon, title, sub]) => (
          <View key={title} style={st.row}>
            <View style={st.rowIcon}>
              <Icon name={icon} size={20} color={colors.blueText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.rowTitle}>{title}</Text>
              <Text style={st.rowSub}>{sub}</Text>
            </View>
          </View>
        ))}
      </View>
      <GButton title={busy ? 'One moment…' : 'Continue'} onPress={onEnable} disabled={busy} style={{ marginTop: 24 }} />
    </Screen>
  );
}

const st = StyleSheet.create({
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 12,
  },
  list: { marginTop: 22, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { color: colors.text, fontSize: 16.5, fontFamily: font.bold },
  rowSub: { color: colors.text2, fontSize: 15, fontFamily: font.regular, marginTop: 2, lineHeight: 21 },
});
