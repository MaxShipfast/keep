import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/Icon';
import { useScrollToTop } from '@react-navigation/native';
import { colors, font } from '../theme';
import { Card, Chip, GButton, OptionCard, PillButton, TabHeader } from '../components/ui';
import { BodyMap, LegendDot } from '../components/BodyMap';
import { PillIcon, SyringeIcon } from '../components/MedIcons';
import { useStore, type SideEffectLog } from '../store';
import { DAY_FULL, DAY_LABELS, dateKey, daysAgo, weekdayMon0 } from '../lib/dates';
import {
  MEDS,
  OTHER_MED,
  SITE_LABEL,
  dayDiff,
  clockTime,
  doseSteps,
  doseText,
  formatDose,
  medFormOf,
  parseDose,
  pillDaysLogged,
  pillHasWait,
  shortDay,
  shotStatus,
  shotWhen,
  sideEffectPattern,
} from '../lib/meds';
import { SYMPTOM_LABEL } from '../lib/sideEffects';
import { figureFor, recentSites } from '../lib/bodyMap';
import { clockLabel } from './QuizScreens';
import { track } from '../lib/analytics';
import type { TabProps } from '../nav';
import { Field } from '../components/Field';
import { SourcesLink } from '../components/SourcesLink';

/** Tints for the week strip: not logged, felt fine, mild, moderate, severe. */
const FEEL_TINT = ['#FCE3CF', '#F8C9A3', '#F2A071'];

function monthDay(at: number): string {
  return new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** The Meds tab: this week's shot, how you've felt, dose history, recent shots and your medication. */
export function MedsScreen({ navigation }: TabProps<'Meds'>) {
  const profile = useStore((st) => st.profile);
  const doseLogs = useStore((st) => st.doseLogs);
  const sideEffects = useStore((st) => st.sideEffects);
  const skippedShots = useStore((st) => st.skippedShots);
  const remindersOn = useStore((st) => st.remindersOn);
  const setProfile = useStore((st) => st.setProfile);
  const deleteDose = useStore((st) => st.deleteDose);
  const skipShot = useStore((st) => st.skipShot);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const [picking, setPicking] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const [otherName, setOtherName] = useState('');

  const now = new Date();
  const status = shotStatus(profile.shotDay, doseLogs, skippedShots, now);
  const lastLog = status.kind === 'done' || status.kind === 'upcoming' ? status.last : undefined;
  const steps = doseSteps(doseLogs);
  const pattern = sideEffectPattern(doseLogs, sideEffects, now);
  const [doseDraft, setDoseDraft] = useState(doseText(profile.doseMg));
  // Logging a shot with a new dose updates the current dose; show it unless someone is mid-edit.
  const [editingDose, setEditingDose] = useState(false);
  useEffect(() => {
    if (!editingDose) setDoseDraft(doseText(profile.doseMg));
  }, [profile.doseMg, editingDose]);
  const saveDose = () => {
    setEditingDose(false);
    const mg = parseDose(doseDraft);
    if (mg === 'invalid') {
      Alert.alert('Check the dose', 'Type the dose in mg as a number, or leave it empty.');
      setDoseDraft(doseText(profile.doseMg));
      return;
    }
    if (mg === profile.doseMg) return;
    setProfile({ doseMg: mg });
    track('dose_changed');
  };
  const recent = [...doseLogs].reverse().slice(0, 6);
  const lastSite = recent.find((d) => d.site);
  const earlier = recentSites(doseLogs);
  const ingredient = MEDS.find(([name]) => name === profile.med && name !== OTHER_MED)?.[1];
  const logShot = () => navigation.navigate('LogDose');
  const logDose = useStore((st) => st.logDose);
  const pill = profile.medForm === 'pill';
  const maintenanceOn = useStore((st) => st.maintenance !== null);
  const takenToday = [...doseLogs].reverse().find((d) => dateKey(new Date(d.at)) === dateKey(now));

  const pickMed = (med: string, tracked: string) => {
    // A new medication means the old dose no longer applies.
    const form = medFormOf(med);
    setProfile({
      med,
      medForm: form,
      doseMg: med === profile.med ? profile.doseMg : null,
      pillTime: form === 'pill' ? (profile.pillTime ?? '07:00') : profile.pillTime,
    });
    // A typed name stays on the phone; analytics only learns that "other" was picked.
    track('med_changed', { med: tracked });
    setPicking(false);
    setOtherOpen(false);
  };

  const confirmDelete = (id: string, at: number) =>
    Alert.alert(`Delete the shot on ${shortDay(at)}?`, 'It comes off your history.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDose(id) },
    ]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.ground }}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <TabHeader title="Meds" />
        <Text style={s.lede}>
          {profile.med}
          {ingredient ? ` (${ingredient})` : ''}
          {profile.doseMg !== null ? ` · ${formatDose(profile.doseMg)}` : ''}
          {pill ? ` · daily${profile.pillTime ? ` at ${clockLabel(profile.pillTime)}` : ''}` : ` · weekly on ${DAY_FULL[profile.shotDay]}s`}
        </Text>

        {pill ? (
          <Card style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={[s.tile, takenToday && { backgroundColor: colors.greenSoft }]}>
                {takenToday ? <Icon name="checkmark-circle" size={26} color={colors.green} /> : <PillIcon size={24} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.kicker}>Today's pill</Text>
                <Text style={s.big}>{takenToday ? `Taken at ${clockTime(takenToday.at)}` : 'Not logged yet'}</Text>
                <Text style={s.sub}>
                  {takenToday
                    ? `Next one tomorrow${profile.pillTime ? ` at ${clockLabel(profile.pillTime)}` : ''}`
                    : `Usually at ${profile.pillTime ? clockLabel(profile.pillTime) : 'the same time each day'}`}
                </Text>
              </View>
            </View>
            {takenToday ? null : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 }}>
                <PillButton
                  title="I took it"
                  icon="checkmark"
                  onPress={() => {
                    logDose({ at: Date.now(), doseMg: profile.doseMg, site: null });
                    track('dose_logged', { form: 'pill' });
                  }}
                />
                <Pressable onPress={logShot} accessibilityRole="button" hitSlop={8}>
                  <Text style={{ color: colors.blueText, fontSize: 14, fontFamily: font.bold }}>Took it earlier?</Text>
                </Pressable>
              </View>
            )}
          </Card>
        ) : null}

        {/* This week's shot */}
        {pill ? null : (
          <Card style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={[s.tile, status.kind === 'done' && { backgroundColor: colors.greenSoft }]}>
                {status.kind === 'done' ? <Icon name="checkmark-circle" size={26} color={colors.green} /> : <SyringeIcon size={24} />}
              </View>
              <View style={{ flex: 1 }}>
                {status.kind === 'due' ? (
                  <>
                    <Text style={s.kicker}>Shot day</Text>
                    <Text style={s.big}>Today</Text>
                    {lastSite?.site ? <Text style={s.sub}>Last shot: {SITE_LABEL[lastSite.site].toLowerCase()}</Text> : null}
                  </>
                ) : status.kind === 'overdue' ? (
                  <>
                    <Text style={s.kicker}>Not logged yet</Text>
                    <Text style={s.big}>{DAY_FULL[profile.shotDay]}'s shot</Text>
                    <Text style={s.sub}>Did you take it? Log it so your history stays complete.</Text>
                  </>
                ) : (
                  <>
                    <Text style={s.kicker}>Next shot</Text>
                    <Text style={s.big}>{shortDay(status.next)}</Text>
                    <Text style={s.sub}>
                      {shotWhen(dayDiff(now, status.next))}
                      {lastLog ? ` · last one ${shortDay(lastLog.at)}${lastLog.site ? `, ${SITE_LABEL[lastLog.site].toLowerCase()}` : ''}` : ''}
                    </Text>
                  </>
                )}
              </View>
            </View>
            {status.kind === 'due' ? (
              <GButton title="Log shot" onPress={logShot} style={{ marginTop: 14 }} />
            ) : status.kind === 'overdue' ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                <PillButton title="Log it" icon="add" onPress={logShot} />
                <PillButton
                  title="I skipped it"
                  kind="plain"
                  onPress={() => {
                    skipShot(dateKey(status.due));
                    track('shot_skipped');
                  }}
                />
              </View>
            ) : (
              <View style={{ flexDirection: 'row', marginTop: 14 }}>
                <PillButton title="Log a shot" icon="add" kind="soft" onPress={logShot} />
              </View>
            )}
          </Card>
        )}

        {/* How you've felt */}
        <Card style={{ marginTop: 12 }}>
          <View style={s.cardHead}>
            <Text style={s.cardTitle}>How you've felt</Text>
            <PillButton title="Log today" kind="soft" onPress={() => navigation.navigate('SideEffects')} />
          </View>
          <FeelStrip effects={sideEffects} shotDays={pill ? new Set<string>() : new Set(doseLogs.map((d) => dateKey(new Date(d.at))))} />
          <View style={s.patternBox}>
            <Text style={s.patternText}>
              {pattern ? (
                <>
                  <Text style={{ fontFamily: font.bold }}>Pattern: </Text>
                  {pattern}
                </>
              ) : (
                'Log how you feel on the days after your shot. After a few weeks, your pattern shows here.'
              )}
            </Text>
          </View>
        </Card>

        {/* Dose history */}
        {steps.length > 0 ? (
          <Card style={{ marginTop: 12 }}>
            <Text style={s.cardTitle}>Dose history</Text>
            {steps.map((st, i) => (
              <View key={`${st.doseMg}-${st.from}`} style={[s.listRow, i > 0 && s.sep]}>
                <View style={[s.stepDot, st.to === null && { backgroundColor: colors.blue }]} />
                <Text style={s.listMain}>{formatDose(st.doseMg)}</Text>
                <Text style={[s.listMeta, { marginLeft: 'auto' }]}>
                  {st.to === null ? `since ${monthDay(st.from)}` : `${monthDay(st.from)} to ${monthDay(st.to)}`}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}

        {recent.length > 0 ? (
          <Card style={{ marginTop: 12 }}>
            <Text style={s.cardTitle}>{pill ? 'Last 14 days' : 'Recent shots'}</Text>
            {pill ? (
              <>
                <PillStrip logs={doseLogs} />
                <Text style={[s.listMeta, { marginTop: 8 }]}>{pillDaysLogged(doseLogs, 14, now)} of 14 days logged</Text>
              </>
            ) : (
              <View style={s.mapRow}>
                <BodyMap
                  figure={figureFor(profile.sex)}
                  height={190}
                  selected={null}
                  last={lastSite?.site ?? null}
                  used={recentSites(doseLogs)}
                  accessibilityLabel={`Body map of your recent injection sites.${
                    lastSite?.site ? ` Last shot: ${SITE_LABEL[lastSite.site].toLowerCase()}.` : ''
                  }`}
                />
                <View style={{ flex: 1, gap: 12 }}>
                  {lastSite?.site ? (
                    <View>
                      <View style={s.legendHead}>
                        <LegendDot kind="last" />
                        <Text style={s.legendKey}>Last shot</Text>
                      </View>
                      <Text style={s.legendMain}>{SITE_LABEL[lastSite.site]}</Text>
                      <Text style={s.listMeta}>{shortDay(lastSite.at)}</Text>
                    </View>
                  ) : (
                    <Text style={s.listMeta}>Where your shots went shows here once you log a site.</Text>
                  )}
                  {earlier.length > 0 ? (
                    <View>
                      <View style={s.legendHead}>
                        <LegendDot kind="used" />
                        <Text style={s.legendKey}>Before that</Text>
                      </View>
                      <Text style={s.listMeta}>{earlier.map((x) => SITE_LABEL[x]).join(' · ')}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            )}
            <View style={s.sepBlock} />
            {recent.map((d, i) => (
              <View key={d.id} style={[s.listRow, { paddingVertical: 9 }, i > 0 && s.sep]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.listMain}>{pill ? `${shortDay(d.at)}, ${clockTime(d.at)}` : shortDay(d.at)}</Text>
                  <Text style={s.listMeta}>
                    {[formatDose(d.doseMg), d.site ? SITE_LABEL[d.site] : ''].filter(Boolean).join(' · ') || 'No details'}
                  </Text>
                </View>
                <Pressable
                  onPress={() => confirmDelete(d.id, d.at)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete the shot on ${shortDay(d.at)}`}
                  hitSlop={8}
                  style={s.iconBtn}
                >
                  <Icon name="trash-outline" size={18} color={colors.text3} />
                </Pressable>
              </View>
            ))}
          </Card>
        ) : null}

        <Pressable
          onPress={() => navigation.navigate('Report')}
          accessibilityRole="button"
          style={({ pressed }) => [s.reportRow, pressed && { opacity: 0.85 }]}
        >
          <View style={s.reportIcon}>
            <Icon name="document-text-outline" size={20} color={colors.blueText} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={s.cardTitle}>Doctor visit report</Text>
              <View style={s.pro}>
                <Text style={s.proText}>Pro</Text>
              </View>
            </View>
            <Text style={[s.listMeta, { marginTop: 2 }]}>A PDF of doses, weight, side effects and protein</Text>
          </View>
          <Icon name="chevron-forward" size={17} color={colors.text3} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Maintenance')}
          accessibilityRole="button"
          style={({ pressed }) => [s.reportRow, pressed && { opacity: 0.85 }]}
        >
          <View style={s.reportIcon}>
            <Icon name="trending-down" size={20} color={colors.blueText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>{maintenanceOn ? 'Maintenance mode is on' : 'Stopping or tapering?'}</Text>
            <Text style={[s.listMeta, { marginTop: 2 }]}>
              {maintenanceOn ? 'Adjust your weight range or turn it off' : 'Maintenance mode keeps your protein and strength going'}
            </Text>
          </View>
          <Icon name="chevron-forward" size={17} color={colors.text3} />
        </Pressable>

        <Text style={s.section}>{pill ? 'Around your pill' : 'Around your shot'}</Text>
        {pill ? (
          <Card style={{ gap: 14 }}>
            {pillHasWait(profile.med) ? (
              <>
                <Tip icon="sunny-outline">Take it first thing, on an empty stomach, before food, coffee or other medicines.</Tip>
                <Tip icon="water-outline">Swallow it with up to 4 oz of plain water, about half a glass. No other drinks.</Tip>
                <Tip icon="timer-outline">Wait at least 30 minutes before eating, drinking or taking other medicines. Tap "I took it" and Keep times the wait.</Tip>
              </>
            ) : (
              <Tip icon="sunny-outline">Take it at the same time each day. There are no food or water rules to plan around.</Tip>
            )}
            <Tip icon="restaurant-outline">Start the day with protein. Smaller, protein-dense meals are easier when appetite is low.</Tip>
            <Tip icon="document-text-outline">Always follow your prescriber and the medicine guide.</Tip>
            <SourcesLink topic="pills" />
          </Card>
        ) : (
          <Card style={{ gap: 14 }}>
            <Tip icon="restaurant-outline">
              Your medicine peaks within about 3 days of your shot. If you're less hungry then, small protein-rich meals are easier: Greek yogurt, a
              shake, eggs or fish.
            </Tip>
            <Tip icon="flame-outline">Your streak is protected on shot day, even if you miss your protein goal.</Tip>
            <Tip icon="notifications-outline">
              {remindersOn
                ? 'You get a short "easy day" note on shot mornings. It never mentions medication on your lock screen.'
                : 'Turn on reminders in Settings for a short "easy day" note on shot mornings.'}
            </Tip>
            <SourcesLink topic="shot" />
          </Card>
        )}

        <Text style={s.section}>Your medication</Text>
        <Card>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.rowLabel}>Medication</Text>
              <Text style={s.rowValue}>{profile.med}</Text>
            </View>
            <PillButton
              title={picking ? 'Cancel' : 'Change'}
              kind="soft"
              onPress={() => {
                setPicking((v) => !v);
                setOtherOpen(false);
              }}
            />
          </View>
          {picking ? (
            <View style={{ marginTop: 4 }}>
              {MEDS.map(([name, sub]) => (
                <OptionCard
                  key={name}
                  title={name}
                  sub={sub}
                  selected={name === OTHER_MED ? otherOpen : name === profile.med}
                  onPress={() => (name === OTHER_MED ? setOtherOpen(true) : pickMed(name, name))}
                />
              ))}
              {otherOpen ? (
                <>
                  <Field
                    value={otherName}
                    onChangeText={setOtherName}
                    placeholder="e.g. compounded semaglutide"
                    placeholderTextColor={colors.text3}
                    autoFocus
                    autoCapitalize="none"
                    maxLength={40}
                    returnKeyType="done"
                    onSubmitEditing={() => pickMed(otherName.trim() || 'your GLP-1', 'other')}
                    style={s.input}
                  />
                  <GButton title="Save" onPress={() => pickMed(otherName.trim() || 'your GLP-1', 'other')} style={{ marginTop: 10 }} />
                </>
              ) : null}
            </View>
          ) : null}

          <View style={s.sepBlock} />
          <Text style={s.rowLabel}>Current dose (optional)</Text>
          <View style={s.doseRow}>
            <Field
              value={doseDraft}
              onChangeText={(t) => {
                setEditingDose(true);
                setDoseDraft(t);
              }}
              onBlur={saveDose}
              onSubmitEditing={saveDose}
              placeholder="As prescribed"
              placeholderTextColor={colors.text3}
              keyboardType="decimal-pad"
              returnKeyType="done"
              maxLength={6}
              accessibilityLabel="Current dose in mg"
              testID="current-dose"
              style={[s.input, { flex: 1, marginTop: 0 }]}
            />
            <Text style={s.unit}>mg</Text>
          </View>
          <Text style={s.fine}>The dose your prescriber set. Only change it when they change your dose.</Text>

          <View style={s.sepBlock} />
          <Text style={s.rowLabel}>{pill ? 'Pill time' : 'Shot day'}</Text>
          {pill ? (
            <View style={s.chips}>
              {Array.from(new Set(['06:00', '06:30', '07:00', '07:30', '08:00', ...(profile.pillTime ? [profile.pillTime] : [])]))
                .sort()
                .map((t) => (
                  <Chip
                    key={t}
                    label={clockLabel(t)}
                    selected={profile.pillTime === t}
                    onPress={() => {
                      if (profile.pillTime === t) return;
                      setProfile({ pillTime: t });
                      track('pill_time_changed');
                    }}
                    style={s.dayChip}
                  />
                ))}
            </View>
          ) : (
            <View style={s.chips}>
              {DAY_LABELS.map((d, i) => {
                const on = profile.shotDay === i;
                return (
                  <Chip
                    key={d}
                    label={d}
                    selected={on}
                    onPress={() => {
                      if (on) return;
                      setProfile({ shotDay: i });
                      track('shot_day_changed', { day: i });
                    }}
                    style={s.dayChip}
                  />
                );
              })}
            </View>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

/** The last 7 days, tinted by the strongest side effect logged that day, with a dot on shot days. */
function FeelStrip({ effects, shotDays }: { effects: SideEffectLog[]; shotDays: Set<string> }) {
  const byDay = new Map(effects.map((e) => [dateKey(new Date(e.at)), e]));
  return (
    <View style={{ flexDirection: 'row', marginTop: 14 }}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = daysAgo(6 - i);
        const key = dateKey(d);
        const entry = byDay.get(key);
        const sevs = entry ? Object.values(entry.symptoms) : [];
        const worst = sevs.length ? Math.max(...sevs) : 0;
        const bg = !entry ? colors.surface2 : worst === 0 ? colors.greenSoft : FEEL_TINT[worst - 1];
        const isToday = i === 6;
        const what = !entry
          ? 'not logged'
          : worst === 0
            ? 'felt fine'
            : Object.keys(entry.symptoms)
                .map((k) => SYMPTOM_LABEL[k as keyof typeof SYMPTOM_LABEL].toLowerCase())
                .join(', ');
        return (
          <View key={key} style={{ flex: 1, alignItems: 'center', gap: 5 }} accessible accessibilityLabel={`${DAY_FULL[weekdayMon0(d)]}: ${what}`}>
            <View style={[s.feelCell, { backgroundColor: bg }]}>
              {worst === 0 && entry ? <Icon name="checkmark" size={14} color={colors.green} /> : null}
            </View>
            <Text style={[s.feelDay, isToday && { color: colors.text, fontFamily: font.bold }]}>
              {isToday ? 'Today' : DAY_LABELS[weekdayMon0(d)]}
            </Text>
            <View style={[s.shotDot, !shotDays.has(key) && { backgroundColor: 'transparent' }]} />
          </View>
        );
      })}
    </View>
  );
}

/** The last 14 days: a filled square for each day with a pill logged. */
function PillStrip({ logs }: { logs: Array<{ at: number }> }) {
  const keys = new Set(logs.map((d) => dateKey(new Date(d.at))));
  return (
    <View style={{ flexDirection: 'row', gap: 4, marginTop: 12 }}>
      {Array.from({ length: 14 }, (_, i) => {
        const d = daysAgo(13 - i);
        const on = keys.has(dateKey(d));
        return (
          <View
            key={i}
            accessible
            accessibilityLabel={`${DAY_FULL[weekdayMon0(d)]}: ${on ? 'pill logged' : 'not logged'}`}
            style={[s.pillDay, on && { backgroundColor: colors.blue }, i === 13 && !on && { borderWidth: 1.5, borderColor: colors.blue }]}
          >
            {on ? <Icon name="checkmark" size={11} color="#fff" /> : null}
          </View>
        );
      })}
    </View>
  );
}

function Tip({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <Icon name={icon} size={19} color={colors.blueText} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, color: colors.text2, fontSize: 14.5, fontFamily: font.regular, lineHeight: 21 }}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  lede: { color: colors.text2, fontSize: 15, fontFamily: font.regular, lineHeight: 22, marginTop: 4 },
  tile: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  kicker: { color: colors.text2, fontSize: 13.5, fontFamily: font.bold },
  big: { color: colors.text, fontSize: 24, fontFamily: font.heavy, letterSpacing: -0.5, marginTop: 1 },
  sub: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20, marginTop: 1 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  feelCell: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  feelDay: { color: colors.text3, fontSize: 11.5, fontFamily: font.semibold },
  shotDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.blue },
  patternBox: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: colors.blueSoft },
  patternText: { color: colors.text, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  listMain: { color: colors.text, fontSize: 15, fontFamily: font.semibold },
  listMeta: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 1 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lineStrong },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  reportIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  pro: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.blue },
  proText: { color: '#FFFFFF', fontSize: 11.5, fontFamily: font.heavy },
  pillDay: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 22,
    borderRadius: 6,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12 },
  legendHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendKey: { color: colors.text2, fontSize: 13, fontFamily: font.bold },
  legendMain: { color: colors.text, fontSize: 15, fontFamily: font.bold, marginTop: 3 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  section: { color: colors.text, fontSize: 17, fontFamily: font.bold, marginTop: 24, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { color: colors.text2, fontSize: 13.5, fontFamily: font.semibold },
  rowValue: { color: colors.text, fontSize: 16, fontFamily: font.bold, marginTop: 2 },
  sepBlock: { height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong, marginVertical: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  doseRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  unit: { color: colors.text2, fontSize: 16, fontFamily: font.semibold },
  dayChip: { flex: 1, minHeight: 42, paddingHorizontal: 0 },
  fine: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, marginTop: 8 },
  input: {
    marginTop: 10,
    backgroundColor: colors.surface2,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    fontFamily: font.regular,
  },
});
