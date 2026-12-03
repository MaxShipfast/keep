import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { Card, Chip, GButton, GhostButton, Screen, SheetHeader } from '../components/ui';
import { useStore, type Severity, type Symptom } from '../store';
import { SEVERITY_LABEL, SYMPTOMS, SYMPTOM_LABEL, TIPS, PRESCRIBER_NOTE, URGENT_NOTE } from '../lib/sideEffects';
import { track } from '../lib/analytics';
import type { RootStackParamList } from '../nav';
import { SourcesLink } from '../components/SourcesLink';

type Props = NativeStackScreenProps<RootStackParamList, 'SideEffects'>;

const SEVERITIES: Severity[] = [1, 2, 3];

/** Sheet for logging how someone feels today, then tips for what they logged. */
export function SideEffectsScreen({ navigation, route }: Props) {
  const logSideEffects = useStore((st) => st.logSideEffects);
  const preset = route.params?.preset;
  const [picked, setPicked] = useState<Partial<Record<Symptom, Severity>>>(preset ? { [preset]: 1 } : {});
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  const chosen = SYMPTOMS.filter((sym) => picked[sym.id] !== undefined);

  const toggle = (id: Symptom) =>
    setPicked((cur) => {
      const next = { ...cur };
      if (next[id] === undefined) next[id] = 1;
      else delete next[id];
      return next;
    });

  const save = (feelsFine: boolean) => {
    logSideEffects({ at: Date.now(), symptoms: feelsFine ? {} : picked, note: note.trim() || undefined });
    // Only the count goes to analytics, never which symptoms.
    track('side_effects_logged', { count: feelsFine ? 0 : chosen.length });
    if (feelsFine) navigation.goBack();
    else setSaved(true);
  };

  if (saved) {
    // Tips for the most severe symptom first.
    const worst = [...chosen].sort((a, b) => (picked[b.id] ?? 0) - (picked[a.id] ?? 0))[0];
    return (
      <Screen scroll>
        <SheetHeader title="Logged" onClose={() => navigation.goBack()} />
        <View style={s.loggedRow}>
          <Icon name="checkmark-circle" size={22} color={colors.green} />
          <Text style={s.loggedText}>
            {chosen.map((c) => `${c.label} (${SEVERITY_LABEL[picked[c.id] ?? 1].toLowerCase()})`).join(', ')}
          </Text>
        </View>
        <Text style={s.sub}>You'll see this on the Meds tab, next to your shot days.</Text>

        {worst ? (
          <>
            <Text style={s.label}>What often helps with {SYMPTOM_LABEL[worst.id].toLowerCase()}</Text>
            <Card style={{ gap: 12 }}>
              {TIPS[worst.id].map((t) => (
                <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                  <Icon name="checkmark" size={18} color={colors.blueText} style={{ marginTop: 1 }} />
                  <Text style={s.tip}>{t}</Text>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        {picked.nausea !== undefined || picked.vomiting !== undefined ? (
          <EatLink
            title="Gentle protein for today"
            sub="5 small meals, easy on the stomach"
            onPress={() => navigation.replace('EatGentle', { kind: 'nausea' })}
          />
        ) : null}
        {picked.constipation !== undefined ? (
          <EatLink
            title="Fiber and fluids, with protein"
            sub="Foods that bring both, and a water count"
            onPress={() => navigation.replace('EatGentle', { kind: 'constipation' })}
          />
        ) : null}

        <View style={s.urgent}>
          <Icon name="alert-circle-outline" size={19} color={colors.red} style={{ marginTop: 1 }} />
          <Text style={s.urgentText}>
            <Text style={{ fontFamily: font.bold }}>Get medical help now </Text>
            {URGENT_NOTE.replace('Get medical help now ', '')}
          </Text>
        </View>
        <Text style={s.fine}>{PRESCRIBER_NOTE}</Text>
        <SourcesLink topic="side-effects" style={{ marginTop: 8 }} />
        <GButton title="Done" onPress={() => navigation.goBack()} style={{ marginTop: 22 }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <SheetHeader title="How are you feeling?" onClose={() => navigation.goBack()} />
      <Text style={s.sub}>Pick anything you notice today. It takes a few seconds.</Text>

      <View style={[s.wrap, { marginTop: 18 }]}>
        {SYMPTOMS.map((sym) => (
          <Chip key={sym.id} label={sym.label} selected={picked[sym.id] !== undefined} onPress={() => toggle(sym.id)} style={s.symChip} />
        ))}
      </View>

      {chosen.length > 0 ? (
        <Card style={{ marginTop: 16, gap: 14 }}>
          {chosen.map((sym) => (
            <View key={sym.id}>
              <Text style={s.sevLabel}>{sym.label}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                {SEVERITIES.map((sev) => (
                  <Chip
                    key={sev}
                    label={SEVERITY_LABEL[sev]}
                    selected={picked[sym.id] === sev}
                    onPress={() => setPicked((cur) => ({ ...cur, [sym.id]: sev }))}
                    style={{ flex: 1, minHeight: 40, paddingHorizontal: 4 }}
                  />
                ))}
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Add a note (optional)"
        placeholderTextColor={colors.text3}
        maxLength={200}
        multiline
        style={s.input}
      />

      <GButton title="Save" onPress={() => save(false)} disabled={chosen.length === 0} style={{ marginTop: 20 }} />
      <GhostButton title="I feel fine today" onPress={() => save(true)} />
    </Screen>
  );
}

function EatLink({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.eat, pressed && { opacity: 0.85 }]}>
      <View style={s.eatIcon}>
        <Icon name="restaurant-outline" size={20} color={colors.blueText} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.eatTitle}>{title}</Text>
        <Text style={s.eatSub}>{sub}</Text>
      </View>
      <Icon name="chevron-forward" size={17} color={colors.text3} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  eat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  eatIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  eatTitle: { color: colors.text, fontSize: 15.5, fontFamily: font.bold },
  eatSub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 1 },
  sub: { color: colors.text2, fontSize: 15, fontFamily: font.regular, lineHeight: 21, marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  symChip: { flexGrow: 1 },
  sevLabel: { color: colors.text, fontSize: 15, fontFamily: font.bold },
  input: {
    marginTop: 16,
    minHeight: 52,
    backgroundColor: colors.surface2,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    fontFamily: font.regular,
  },
  loggedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  loggedText: { color: colors.text, fontSize: 17, fontFamily: font.bold, flex: 1 },
  label: { color: colors.text, fontSize: 16, fontFamily: font.bold, marginTop: 22, marginBottom: 10 },
  tip: { flex: 1, color: colors.text, fontSize: 15, fontFamily: font.regular, lineHeight: 21 },
  urgent: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#FDECEC',
  },
  urgentText: { flex: 1, color: colors.text, fontSize: 14, fontFamily: font.regular, lineHeight: 20 },
  fine: { color: colors.text3, fontSize: 13, fontFamily: font.regular, lineHeight: 18, marginTop: 10 },
});
