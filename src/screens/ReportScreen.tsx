import React, { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Chip, Eyebrow, GButton, H1, Lede, Screen } from '../components/ui';
import { useStore } from '../store';
import { formatDose } from '../lib/meds';
import { reportHtml, type ReportInclude, type ReportRange } from '../lib/report';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';
import { Field } from '../components/Field';

type Props = NativeStackScreenProps<RootStackParamList, 'Report'>;

const RANGES: Array<[ReportRange, string]> = [
  [30, 'Last 30 days'],
  [90, 'Last 90 days'],
  ['all', 'All time'],
];

/**
 * Prints the report to a PDF and opens the share sheet (Mail, Print, AirDrop, Files). The web build
 * opens the page in a new tab instead. The native modules load on demand, so a build without them
 * explains itself rather than crashing.
 */
async function sharePdf(html: string): Promise<void> {
  if (Platform.OS === 'web') {
    const w = (globalThis as { open?: (url: string, target: string) => { document: { write: (h: string) => void; close: () => void } } | null }).open?.(
      '',
      '_blank'
    );
    if (w) {
      w.document.write(html);
      w.document.close();
    }
    return;
  }
  const Print = await import('expo-print');
  const Sharing = await import('expo-sharing');
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf', dialogTitle: 'Share your visit summary' });
  }
}

/** Set up the doctor visit report: time range, what to include, and questions for the visit. */
export function ReportScreen({ navigation }: Props) {
  const state = useStore();
  const setQuestions = useStore((st) => st.setReportQuestions);
  const pill = state.profile.medForm === 'pill';
  const [range, setRange] = useState<ReportRange>(30);
  const [include, setInclude] = useState<ReportInclude>({ doses: true, weight: true, sideEffects: true, protein: true, strength: true });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const questions = state.reportQuestions;
  const dose = state.profile.doseMg !== null ? formatDose(state.profile.doseMg) : 'my current dose';
  const suggestions = [`Should I stay on ${dose} for another month?`, 'Is a protein shake every day okay for me?', 'What should I do if I miss a dose?'].filter(
    (x) => !questions.includes(x)
  );
  const rows: Array<[keyof ReportInclude, string, string]> = [
    ['doses', pill ? 'Doses' : 'Doses and sites', pill ? 'Every pill, with dose changes' : 'Every shot, with dose changes'],
    ['weight', 'Weight', 'Trend with your dose changes marked'],
    ['sideEffects', 'Side effects', 'Days, severity and timing'],
    ['protein', 'Protein and meals', 'Days you hit your protein goal, average protein'],
    ['strength', 'Strength checks', 'Chair stands and push-ups'],
  ];

  const add = (q: string) => {
    const t = q.trim();
    if (!t || questions.includes(t)) return;
    setQuestions([...questions, t]);
    setDraft('');
  };

  const create = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const html = reportHtml(
        {
          profile: state.profile,
          doseLogs: state.doseLogs,
          weighIns: state.weighIns,
          sideEffects: state.sideEffects,
          mealsByDate: state.mealsByDate,
          muscleChecks: state.muscleChecks,
        },
        range,
        include,
        questions
      );
      await sharePdf(html);
      // Only the settings, never the content.
      track('report_created', { range: String(range), sections: Object.values(include).filter(Boolean).length });
    } catch {
      Alert.alert("Couldn't create the PDF", 'Update Keep to the latest version and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Doctor visit report</Eyebrow>
      <H1>Get ready for your visit</H1>
      <Lede>A one-page PDF your prescriber can read in a minute. Share it by email, print it or AirDrop it.</Lede>

      <Text style={s.label}>Time range</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {RANGES.map(([r, l]) => (
          <Chip key={l} label={l} selected={range === r} onPress={() => setRange(r)} style={{ flex: 1, paddingHorizontal: 4 }} />
        ))}
      </View>

      <Text style={s.label}>Include</Text>
      <View style={s.group}>
        {rows.map(([key, title, sub], i) => (
          <View key={key} style={[s.row, i > 0 && s.sep]}>
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{title}</Text>
              <Text style={s.rowSub}>{sub}</Text>
            </View>
            <Switch
              value={include[key]}
              onValueChange={(v) => setInclude((cur) => ({ ...cur, [key]: v }))}
              trackColor={{ true: colors.blue, false: colors.lineStrong }}
              ios_backgroundColor={colors.lineStrong}
              thumbColor="#FFFFFF"
              accessibilityLabel={title}
            />
          </View>
        ))}
      </View>

      <Text style={s.label}>Questions for your prescriber</Text>
      {questions.length > 0 ? (
        <View style={s.group}>
          {questions.map((q, i) => (
            <View key={q} style={[s.row, i > 0 && s.sep]}>
              <Text style={[s.rowTitle, { flex: 1, fontFamily: font.semibold }]}>{q}</Text>
              <Pressable
                onPress={() => setQuestions(questions.filter((x) => x !== q))}
                accessibilityRole="button"
                accessibilityLabel={`Remove: ${q}`}
                hitSlop={8}
                style={s.remove}
              >
                <Icon name="close" size={16} color={colors.text3} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <View style={s.addRow}>
        <Field
          value={draft}
          onChangeText={setDraft}
          placeholder="Add a question"
          placeholderTextColor={colors.text3}
          returnKeyType="done"
          onSubmitEditing={() => add(draft)}
          maxLength={140}
          style={s.input}
        />
        <Pressable onPress={() => add(draft)} accessibilityRole="button" accessibilityLabel="Add question" style={s.addBtn}>
          <Icon name="add" size={22} color={colors.blueText} />
        </Pressable>
      </View>
      {suggestions.length > 0 ? (
        <View style={s.suggest}>
          {suggestions.map((q) => (
            <Pressable key={q} onPress={() => add(q)} accessibilityRole="button" style={s.suggestChip}>
              <Icon name="add" size={14} color={colors.blueText} />
              <Text style={s.suggestText}>{q}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <GButton title={busy ? 'Creating…' : 'Create PDF'} onPress={create} disabled={busy} style={{ marginTop: 26 }} />
      <Text style={s.fine}>Made from your own logs. It isn't a medical record, and nothing leaves your phone until you share it.</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  label: { color: colors.text, fontSize: 15, fontFamily: font.bold, marginTop: 24, marginBottom: 10 },
  group: { borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  rowTitle: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  rowSub: { color: colors.text2, fontSize: 13, fontFamily: font.regular, marginTop: 2 },
  remove: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  input: {
    flex: 1,
    height: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 15,
    fontFamily: font.regular,
  },
  addBtn: { width: 48, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  suggest: { gap: 8, marginTop: 10 },
  suggestChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.blueSoft },
  // flexShrink lets a long suggestion wrap inside the chip instead of running past the margin.
  suggestText: { flexShrink: 1, color: colors.blueText, fontSize: 13.5, fontFamily: font.semibold },
  fine: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 17, textAlign: 'center', marginTop: 12 },
});
