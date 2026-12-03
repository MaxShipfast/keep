import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { Screen, Eyebrow, H1, BackButton } from '../components/ui';
import { useStore, floorG } from '../store';
import { DAY_FULL } from '../lib/dates';
import { formatWeight } from '../lib/units';
import { dailyCalories, heightText, holdingWeight } from '../lib/plan';
import { clockLabel } from './QuizScreens';
import { syncEnabled, currentEmail, signOut, deleteAccount, backupNow } from '../lib/sync';
import { reminderPermission, enableReminders, disableReminders } from '../lib/reminders';
import { WRITE_REVIEW_URL } from '../lib/review';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export function SettingsScreen({ navigation }: Props) {
  const state = useStore();
  const resetAll = useStore((st) => st.resetAll);
  const setAccountId = useStore((st) => st.setAccountId);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    currentEmail().then(setEmail);
  }, []);

  const setProfile = useStore((st) => st.setProfile);
  const p = state.profile;
  const cal = dailyCalories(p, state.maintenance !== null || holdingWeight(p));
  const when = p.medForm === 'pill' ? (p.pillTime ? `daily at ${clockLabel(p.pillTime)}` : 'daily') : DAY_FULL[p.shotDay];
  const rows: Array<[string, string]> = [
    ['Medication', `${p.med}${p.doseMg !== null ? ` ${p.doseMg} mg` : ''} · ${when}`],
    ...(p.heightIn ? [['Height', heightText(p.heightIn, p.unit)] as [string, string]] : []),
    ['Weight', formatWeight(p.weightLb, p.unit)],
    ...(p.goalLb !== null ? [['Goal weight', formatWeight(p.goalLb, p.unit)] as [string, string]] : []),
    ['Protein goal', `${floorG(p)} g / day`],
    ...(cal !== null ? [['Calories', `${cal.toLocaleString('en-US')} / day`] as [string, string]] : []),
  ];
  const pickSex = () =>
    Alert.alert('Sex', 'Used for your calorie and protein numbers, and for the body figure on your injection-site map.', [
      { text: 'Female', onPress: () => setProfile({ sex: 'female' }) },
      { text: 'Male', onPress: () => setProfile({ sex: 'male' }) },
      { text: 'Prefer not to say', onPress: () => setProfile({ sex: 'unspecified' }) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Settings</Eyebrow>
      <H1 style={{ fontSize: 24 }}>Your plan</H1>

      <Text style={s.groupTitle}>Profile</Text>
      <View style={s.group}>
        {rows.map(([k, v], i) => (
          <View key={k} style={[s.row, i > 0 && s.sep]}>
            <Text style={s.rowKey}>{k}</Text>
            <Text style={s.rowVal}>{v}</Text>
          </View>
        ))}
        <Pressable style={[s.row, s.sep]} onPress={pickSex} accessibilityRole="button" accessibilityHint="Changes your calorie and protein numbers and the body figure on your injection-site map">
          <Text style={s.rowKey}>Sex</Text>
          <Text style={s.rowVal}>{SEX_LABEL[state.profile.sex ?? 'unset']}</Text>
        </Pressable>
      </View>

      <Text style={s.groupTitle}>Account</Text>
      <View style={s.group}>
        {!syncEnabled ? (
          <View style={s.row}>
            <Text style={s.rowKey}>Cloud backup</Text>
            <Text style={s.rowVal}>Coming soon</Text>
          </View>
        ) : email ? (
          <>
            <View style={s.row}>
              <Text style={s.rowKey}>Signed in</Text>
              <Text style={s.rowVal} numberOfLines={1}>
                {/* Apple's relay address means nothing to the user. */}
                {email.endsWith('@privaterelay.appleid.com') ? 'with Apple' : email}
              </Text>
            </View>
            <Pressable
              style={[s.row, s.sep]}
              onPress={() =>
                Alert.alert('Sign out?', 'Your plan and logs are backed up to your account and come back when you log in.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Sign out',
                    onPress: async () => {
                      // Signing out clears this phone, so the latest changes must reach the backup first.
                      if (!(await backupNow())) {
                        Alert.alert("Couldn't back up your latest changes", 'Check your internet connection, then sign out again.');
                        return;
                      }
                      await signOut();
                      resetAll();
                      setAccountId(null);
                      navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
                    },
                  },
                ])
              }
            >
              <Text style={s.rowKey}>Sign out</Text>
            </Pressable>
            <Pressable
              style={[s.row, s.sep]}
              onPress={() =>
                Alert.alert(
                  'Delete your account?',
                  'This permanently deletes your account, your cloud backup, and your plan and history on this phone. Your subscription is billed by Apple: cancel it separately in Settings > your name > Subscriptions.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete account',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await deleteAccount();
                        } catch (e: any) {
                          Alert.alert("Couldn't delete the account", e?.message ?? 'Check your connection and try again.');
                          return;
                        }
                        // A deleted account leaves nothing behind: fresh app, back to the start.
                        resetAll();
                        setAccountId(null);
                        navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
                        Alert.alert('Account deleted', 'Your account, backup and data on this phone have been deleted.');
                      },
                    },
                  ]
                )
              }
            >
              <Text style={[s.rowKey, { color: colors.red }]}>Delete account</Text>
            </Pressable>
          </>
        ) : (
          <Pressable style={s.row} onPress={() => navigation.navigate('SignIn', { source: 'settings' })}>
            <Text style={s.rowKey}>Sign in to back up your data</Text>
            <Text style={s.rowVal}>›</Text>
          </Pressable>
        )}
      </View>

      <Text style={s.groupTitle}>Reminders</Text>
      <View style={s.group}>
        <View style={s.row}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={s.rowKey}>Daily protein reminders</Text>
            <Text style={s.rowHint}>An evening check when you're short, shot-day tips, your Sunday score and a trial heads-up</Text>
          </View>
          <Switch
            value={state.remindersOn}
            trackColor={{ true: colors.blue, false: colors.lineStrong }}
            ios_backgroundColor={colors.lineStrong}
            thumbColor="#FFFFFF"
            onValueChange={async (on) => {
              if (!on) {
                await disableReminders();
                return;
              }
              if ((await reminderPermission()) === 'denied') {
                Alert.alert('Notifications are off for Keep', 'Turn them on in Settings to get reminders.', [
                  { text: 'Not now', style: 'cancel' },
                  { text: 'Open Settings', onPress: () => Linking.openSettings() },
                ]);
                return;
              }
              await enableReminders();
            }}
          />
        </View>
      </View>

      <Text style={s.groupTitle}>Subscription</Text>
      <View style={s.group}>
        <View style={s.row}>
          <Text style={s.rowKey}>Keep Pro</Text>
          <Text style={s.rowVal}>{state.entitled ? 'Active' : 'Inactive'}</Text>
        </View>
        <LinkRow title="Manage or cancel subscription" url={MANAGE_SUBSCRIPTIONS_URL} />
      </View>

      <Text style={s.groupTitle}>Feedback</Text>
      <View style={s.group}>
        <LinkRow title="Rate Keep" url={WRITE_REVIEW_URL} first />
      </View>

      <Text style={s.groupTitle}>Legal</Text>
      <View style={s.group}>
        <LinkRow title="Privacy Policy" url={PRIVACY_URL} first />
        <LinkRow title="Terms of Use" url={TERMS_URL} />
        <Pressable style={[s.row, s.sep]} onPress={() => navigation.navigate('Sources')} accessibilityRole="button">
          <Text style={s.rowKey}>Health sources</Text>
          <Icon name="chevron-forward" size={16} color={colors.text3} />
        </Pressable>
        <Pressable style={[s.row, s.sep]} onPress={() => navigation.navigate('Acknowledgements')} accessibilityRole="button">
          <Text style={s.rowKey}>Acknowledgements</Text>
          <Icon name="chevron-forward" size={16} color={colors.text3} />
        </Pressable>
      </View>

      <Text style={s.groupTitle}>Data</Text>
      <View style={s.group}>
        <Pressable
          style={s.row}
          onPress={() =>
            Alert.alert('Start over?', 'This erases your plan and all logged data, on this phone and in your account backup. Your subscription stays active.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Erase everything',
                style: 'destructive',
                onPress: () => {
                  resetAll();
                  navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
                },
              },
            ])
          }
        >
          <Text style={[s.rowKey, { color: colors.red }]}>Reset app</Text>
        </Pressable>
      </View>

      <Text style={s.disc}>
        Keep provides general nutrition tracking and is not medical advice. Protein and calorie goals follow published
        nutrition guidance (see Health sources). Always follow your prescriber's instructions for medication and diet.
      </Text>
    </Screen>
  );
}

const SEX_LABEL = { female: 'Female', male: 'Male', unspecified: 'Prefer not to say', unset: 'Not set' } as const;

const MANAGE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';
const PRIVACY_URL = 'https://keep-scan.shipfastvc.workers.dev/privacy';
const TERMS_URL = 'https://keep-scan.shipfastvc.workers.dev/terms';

function LinkRow({ title, url, first }: { title: string; url: string; first?: boolean }) {
  return (
    <Pressable
      style={[s.row, !first && s.sep]}
      accessibilityRole="link"
      onPress={() => Linking.openURL(url).catch(() => Alert.alert("Couldn't open the link", url))}
    >
      <Text style={s.rowKey}>{title}</Text>
      <Icon name="open-outline" size={15} color={colors.text3} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  groupTitle: { color: colors.text, fontSize: 14, fontFamily: font.bold, marginTop: 22, marginBottom: 9 },
  // The border and fill live on the rounded group, never on rows: a square row border clipped by
  // the rounded corner renders as a fuzzy half-pixel edge.
  group: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  rowKey: { color: colors.text, fontSize: 16, fontFamily: font.semibold },
  rowHint: { color: colors.text2, fontSize: 14, fontFamily: font.regular, marginTop: 3, lineHeight: 19 },
  rowVal: { color: colors.text2, fontSize: 14, fontFamily: font.regular },
  disc: { color: colors.text2, opacity: 0.7, fontSize: 13, fontFamily: font.regular, lineHeight: 21, marginTop: 22 },
});
