import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { Chip, GButton, Screen, SheetHeader } from '../components/ui';
import { BodyMap, LegendDot } from '../components/BodyMap';
import { useStore, type InjectionSite } from '../store';
import { SITE_LABEL, doseText, parseDose, shortDay } from '../lib/meds';
import { figureFor, recentSites } from '../lib/bodyMap';
import { drugOf } from '../lib/plan';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';
import { SourcesLink } from '../components/SourcesLink';
import { Field } from '../components/Field';

type Props = NativeStackScreenProps<RootStackParamList, 'LogDose'>;

const WHEN = ['Today', 'Yesterday', '2 days ago'];
/** Pills are daily, so "when" is minutes ago rather than days. */
const PILL_WHEN: Array<[string, number]> = [
  ['Now', 0],
  ['30 min ago', 30],
  ['1 hour ago', 60],
  ['2 hours ago', 120],
];

/**
 * Sheet for logging a shot (when, the dose, where it went) or a daily pill.
 * App Review 1.4.2: nothing here proposes a dose or a site. The dose box starts with the person's
 * own last dose, and the body map only shows where earlier shots went.
 */
export function LogDoseScreen({ navigation }: Props) {
  const profile = useStore((st) => st.profile);
  const pill = profile.medForm === 'pill';
  const logs = useStore((st) => st.doseLogs);
  const logDose = useStore((st) => st.logDose);

  const [daysAgo, setDaysAgo] = useState(0);
  const [typed, setTyped] = useState(doseText(profile.doseMg));
  const [site, setSite] = useState<InjectionSite | null>(null);
  const last = [...logs]
    .sort((a, b) => a.at - b.at)
    .reverse()
    .find((d) => d.site);
  const lastUse = site ? [...logs].filter((d) => d.site === site).sort((a, b) => b.at - a.at)[0] : undefined;

  const save = () => {
    const mg = parseDose(typed);
    if (mg === 'invalid') {
      Alert.alert('Check the dose', 'Type the dose in mg as a number, or leave it empty.');
      return;
    }
    const at = new Date();
    if (pill) at.setMinutes(at.getMinutes() - PILL_WHEN[daysAgo][1]);
    else at.setDate(at.getDate() - daysAgo);
    logDose({ at: at.getTime(), doseMg: mg, site: pill ? null : site });
    // No medication details go to analytics: only that a dose was logged.
    track('dose_logged', { form: pill ? 'pill' : 'shot' });
    navigation.goBack();
  };

  return (
    <Screen scroll>
      <SheetHeader title={pill ? 'Log your pill' : 'Log your shot'} onClose={() => navigation.goBack()} />
      <Text style={s.sub}>{profile.med}</Text>

      <Text style={s.label}>When</Text>
      <View style={s.row}>
        {(pill ? PILL_WHEN.map(([w]) => w) : WHEN).map((w, i) => (
          <Chip key={w} label={w} selected={daysAgo === i} onPress={() => setDaysAgo(i)} style={{ flexGrow: 1 }} />
        ))}
      </View>

      <Text style={s.label}>Dose (optional)</Text>
      <View style={s.doseRow}>
        <Field
          value={typed}
          onChangeText={setTyped}
          placeholder="As prescribed"
          placeholderTextColor={colors.text3}
          keyboardType="decimal-pad"
          maxLength={6}
          accessibilityLabel="Dose in mg"
          testID="dose-input"
          style={[s.input, { flex: 1 }]}
        />
        <Text style={s.unit}>mg</Text>
      </View>
      <Text style={s.note}>The dose your prescriber set, for your own records.</Text>

      {pill ? null : (
        <>
          <Text style={s.label}>Injection site (optional)</Text>
          <View style={s.siteRow}>
            <BodyMap
              figure={figureFor(profile.sex)}
              height={280}
              selected={site}
              last={last?.site ?? null}
              used={recentSites(logs)}
              onSelect={(x) => setSite((cur) => (cur === x ? null : x))}
            />
            <View style={s.legend}>
              <View>
                <View style={s.legendHead}>
                  <LegendDot kind="selected" />
                  <Text style={[s.legendKey, { color: colors.blueText }]}>This shot</Text>
                </View>
                <Text style={s.legendMain} testID="site-selected">
                  {site ? SITE_LABEL[site] : 'Tap a dot'}
                </Text>
                {site ? (
                  <Text style={s.legendSub}>
                    {!lastUse ? 'Not used yet' : lastUse.id === last?.id ? 'Where your last shot went' : `Last used ${shortDay(lastUse.at)}`}
                  </Text>
                ) : null}
              </View>
              {last?.site ? (
                <View>
                  <View style={s.legendHead}>
                    <LegendDot kind="last" />
                    <Text style={s.legendKey}>Last shot</Text>
                  </View>
                  <Text style={s.legendMain}>{SITE_LABEL[last.site]}</Text>
                  <Text style={s.legendSub}>{shortDay(last.at)}</Text>
                </View>
              ) : null}
              <Text style={s.legendNote}>
                Tap where this shot went; left and right are your own sides. Grey dots are your recent spots, so you can change the spot each week.
                {drugOf(profile.med) === 'tirzepatide' ? ' For the upper arm, have someone else inject.' : ''}
              </Text>
            </View>
          </View>
          <SourcesLink topic="injection-sites" style={{ marginTop: 8 }} />
        </>
      )}

      <GButton title={pill ? 'Save' : 'Save shot'} onPress={save} style={{ marginTop: 26 }} />
    </Screen>
  );
}

const s = StyleSheet.create({
  sub: { color: colors.text2, fontSize: 15, fontFamily: font.regular, marginTop: 2 },
  label: { color: colors.text, fontSize: 15, fontFamily: font.bold, marginTop: 22, marginBottom: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  doseRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unit: { color: colors.text2, fontSize: 16, fontFamily: font.semibold },
  siteRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  legend: { flex: 1, gap: 16 },
  legendHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendKey: { color: colors.text2, fontSize: 13, fontFamily: font.bold },
  legendMain: { color: colors.text, fontSize: 15.5, fontFamily: font.bold, marginTop: 3 },
  legendSub: { color: colors.text2, fontSize: 13, fontFamily: font.regular, lineHeight: 18, marginTop: 1 },
  input: {
    backgroundColor: colors.surface2,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    fontFamily: font.regular,
  },
  note: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 17, marginTop: 8 },
  legendNote: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 17 },
});
