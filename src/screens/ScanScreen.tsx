import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { Icon, type IconName } from '../components/Icon';
import * as Haptics from 'expo-haptics';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { GButton, GhostButton } from '../components/ui';
import { useStore, floorG, todayProtein } from '../store';
import { scanMeal, scanIsMock, isNotFood, type ScanResult } from '../lib/scan';
import { track } from '../lib/analytics';
import { designCapture, designCaptureCamera, designCaptureScanResult } from '../lib/designCapture';
import type { RootStackParamList } from '../nav';
import { Field } from '../components/Field';

type Props = NativeStackScreenProps<RootStackParamList, 'Scan'>;

const MAX_MANUAL_G = 300;

/** The sample result shown when exporting screens for design (see lib/designCapture). */
const CAPTURE_RESULT: ScanResult = {
  food: 'Salmon poke bowl',
  portion: '1 small bowl',
  proteinG: 32,
  calories: 540,
  carbsG: 58,
  confidence: 'high',
};

const PORTIONS: Array<[string, number]> = [
  ['½', 0.5],
  ['¾', 0.75],
  ['1', 1],
  ['1½', 1.5],
  ['2', 2],
];

type Numbers = { name: string; proteinG: number; calories: number; carbsG: number };

export function ScanScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestPermission] = useCameraPermissions();
  const permission = designCapture
    ? { granted: designCaptureCamera === null, canAskAgain: designCaptureCamera !== 'off' }
    : cameraPermission;
  const camRef = useRef<CameraView>(null);
  const mounted = useRef(true);
  const logging = useRef(false);
  // The last photo sent, so "Fix with AI" can re-read it with a note.
  const lastPhoto = useRef<{ base64: string; mediaType: 'image/jpeg' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(designCaptureScanResult ? CAPTURE_RESULT : null);
  const [portion, setPortion] = useState(1);
  const [editing, setEditing] = useState(false);
  const [edited, setEdited] = useState<Numbers | null>(null);
  const [updatedByAi, setUpdatedByAi] = useState(false);
  const [note, setNote] = useState('');
  const [fixing, setFixing] = useState(false);
  const [saveFood, setSaveFood] = useState(true);
  const [manual, setManual] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualG, setManualG] = useState('');

  const state = useStore();
  const logMeal = useStore((st) => st.logMeal);
  const saveToFoods = useStore((st) => st.saveFood);
  const floor = floorG(state.profile);
  const current = todayProtein(state);
  const today = new Date();
  const nauseaToday = state.sideEffects.some(
    (e) => new Date(e.at).toDateString() === today.toDateString() && (e.symptoms.nausea || e.symptoms.vomiting)
  );

  useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );

  /** Asks once before any photo goes to OpenAI (App Review 5.1.2(i)); returns true when allowed. */
  const consent = (then: () => void): boolean => {
    // Read live state: the Allow button re-enters before this render's state updates.
    if (useStore.getState().aiConsent) return true;
    Alert.alert(
      'Scan with AI?',
      "To estimate protein, Keep sends your meal photo to OpenAI. Keep doesn't store your photos, and OpenAI doesn't use them to train its models.",
      [
        { text: 'Type it instead', onPress: () => setManual(true) },
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Allow',
          onPress: () => {
            useStore.getState().setAiConsent(true);
            then();
          },
        },
      ]
    );
    return false;
  };

  const analyze = async (base64: string) => {
    lastPhoto.current = { base64, mediaType: 'image/jpeg' };
    const r = await scanMeal(base64);
    // The user may have closed the scanner while the photo was being analyzed.
    if (!mounted.current) return;
    if (isNotFood(r)) {
      Alert.alert("Couldn't find food", 'Get closer so the plate fills the frame, or pick another photo.');
      return;
    }
    setResult(r);
    setPortion(1);
    setEdited(null);
    setUpdatedByAi(false);
    track('scan_complete', { protein: r.proteinG, mock: scanIsMock });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const capture = async () => {
    if (busy || !camRef.current || !consent(capture)) return;
    setBusy(true);
    try {
      const photo = await camRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo?.uri) throw new Error('No image captured');
      await analyze(await prepareForUpload(photo.uri, photo.width, photo.height));
    } catch (e: any) {
      if (mounted.current) Alert.alert('Scan failed', e?.message ?? 'Try again.');
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  const pickPhoto = async () => {
    if (busy || !consent(pickPhoto)) return;
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (picked.canceled || !picked.assets?.[0]) return;
      const a = picked.assets[0];
      setBusy(true);
      await analyze(await prepareForUpload(a.uri, a.width, a.height));
      track('scan_from_photos');
    } catch (e: any) {
      if (mounted.current) Alert.alert('Scan failed', e?.message ?? 'Try another photo.');
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  /** Re-reads the last photo with the person's note ("Fix with AI"). */
  const fixWithAi = async () => {
    const text = note.trim();
    if (!text || !lastPhoto.current || fixing) return;
    setFixing(true);
    try {
      const r = await scanMeal(lastPhoto.current.base64, lastPhoto.current.mediaType, text);
      if (!mounted.current) return;
      if (!r.noteApplied) {
        Alert.alert("Couldn't use your note yet", 'Change the numbers by hand below instead.');
        return;
      }
      setResult(r);
      setPortion(1);
      setEdited({ name: r.food, proteinG: r.proteinG, calories: r.calories, carbsG: r.carbsG });
      setUpdatedByAi(true);
      setNote('');
      track('scan_fixed_with_note');
    } catch (e: any) {
      if (mounted.current) Alert.alert('Update failed', e?.message ?? 'Try again.');
    } finally {
      if (mounted.current) setFixing(false);
    }
  };

  const log = (name: string, proteinG: number, extra?: { calories?: number; carbsG?: number }) => {
    // A fast double tap must not log the meal twice (or pop two screens).
    if (logging.current) return;
    logging.current = true;
    const source = manual ? 'manual' : 'scan';
    logMeal({ name, proteinG, calories: extra?.calories, carbsG: extra?.carbsG, source });
    if (!manual && saveFood) saveToFoods({ name, proteinG, calories: extra?.calories, carbsG: extra?.carbsG });
    track('meal_logged', { protein: proteinG, source, saved: !manual && saveFood });
    navigation.goBack();
  };

  const manualEntry = <ManualEntry {...{ manualName, setManualName, manualG, setManualG, log }} onCancel={() => setManual(false)} />;

  if (!permission) return <View style={s.page} />;

  if (!permission.granted && permission.canAskAgain) {
    // App Review 5.1.1(iv): the message before the iOS prompt has one neutral button and no way to
    // close it or skip the prompt. Declining in the prompt leads to the screen below, which can close.
    return (
      <View style={[s.page, { padding: 24, paddingTop: insets.top + 24, justifyContent: 'center' }]}>
        <Text style={s.title}>Camera access</Text>
        <Text style={s.sub}>Keep uses the camera for one thing: pointing it at food to count protein.</Text>
        <GButton title="Continue" onPress={requestPermission} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (!permission.granted) {
    // After one denial iOS never shows the prompt again; only Settings can turn the camera back on.
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[s.page, { padding: 24, paddingTop: insets.top + 24, justifyContent: 'center' }]}
      >
        <Text style={s.title}>Camera access</Text>
        <Text style={s.sub}>Camera access is turned off for Keep. Turn it on in Settings to scan meals, or type the meal instead.</Text>
        {manual ? (
          manualEntry
        ) : (
          <>
            <GButton title="Open Settings" onPress={() => Linking.openSettings()} style={{ marginTop: 20 }} />
            <GhostButton title="Type the meal instead" onPress={() => setManual(true)} />
          </>
        )}
        <GhostButton title="Close" onPress={() => navigation.goBack()} />
      </KeyboardAvoidingView>
    );
  }

  // What gets logged: the edited numbers, or the scan scaled by the portion eaten.
  const shown: Numbers | null = result
    ? edited ?? {
        name: result.food,
        proteinG: Math.round(result.proteinG * portion),
        calories: Math.round(result.calories * portion),
        carbsG: Math.round(result.carbsG * portion),
      }
    : null;
  const after = shown ? current + shown.proteinG : current;

  const saveRow = (
    <View style={s.saveRow}>
      <Icon name="bookmark" size={18} color={colors.blueText} />
      <Text style={s.saveText}>Save to My foods</Text>
      <Switch
        value={saveFood}
        onValueChange={setSaveFood}
        trackColor={{ true: colors.blue, false: colors.lineStrong }}
        ios_backgroundColor={colors.lineStrong}
        thumbColor="#FFFFFF"
        accessibilityLabel="Save to My foods"
      />
    </View>
  );

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      {designCapture ? (
        // Explicit size: on iOS an absolutely positioned Image without one keeps its own pixel size.
        <Image source={require('../../assets/meal-poke.jpg')} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" />
      ) : (
        <CameraView ref={camRef} style={StyleSheet.absoluteFill} facing="back" />
      )}
      <Pressable onPress={() => navigation.goBack()} style={[s.close, { top: insets.top + 12 }]} hitSlop={8} accessibilityLabel="Close scanner">
        <Icon name="close" size={18} color="#FFFFFF" />
      </Pressable>

      {!result || !shown ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.bottomLayer} pointerEvents="box-none">
          {manual ? (
            <View style={[s.manualSheet, { paddingBottom: insets.bottom + 16 }]}>{manualEntry}</View>
          ) : (
            <View style={[s.bottomBar, { paddingBottom: insets.bottom + 22 }]}>
              {__DEV__ && scanIsMock ? <Text style={s.hint}>Demo mode: scan backend not configured</Text> : null}
              {busy ? <Text style={s.hint}>Counting protein…</Text> : null}
              <View style={s.camRow}>
                <CamSide icon="images-outline" label="Photos" onPress={pickPhoto} disabled={busy} />
                <Pressable onPress={capture} style={s.shutter} disabled={busy} accessibilityRole="button" accessibilityLabel="Take photo of meal">
                  {busy ? <ActivityIndicator color="#fff" /> : <View style={s.shutterInner} />}
                </Pressable>
                <CamSide icon="bookmark-outline" label="My foods" onPress={() => navigation.navigate('MyFoods')} disabled={busy} />
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      ) : editing ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.bottomLayer} pointerEvents="box-none">
          <ScrollView style={[s.sheet, { maxHeight: '88%' }]} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }} keyboardShouldPersistTaps="handled">
            <View style={s.grab} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={s.sheetTitle}>Edit details</Text>
              <Pressable onPress={() => setEditing(false)} accessibilityRole="button" accessibilityLabel="Back to result" hitSlop={8} style={s.round}>
                <Icon name="chevron-down" size={18} color={colors.text2} />
              </Pressable>
            </View>
            {lastPhoto.current ? (
              <View style={s.fixBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon name="sparkles" size={16} color={colors.blueText} />
                  <Text style={s.fixTitle}>Fix with AI</Text>
                </View>
                <Text style={s.fixSub}>Tell Keep what's different. It re-reads your photo with your note.</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <Field
                    value={note}
                    onChangeText={setNote}
                    placeholder="e.g. it was a double portion, no rice"
                    placeholderTextColor={colors.text3}
                    maxLength={200}
                    returnKeyType="done"
                    onSubmitEditing={fixWithAi}
                    style={[s.input, { flex: 1, paddingVertical: 11, backgroundColor: colors.surface }]}
                  />
                  <Pressable
                    onPress={fixWithAi}
                    disabled={!note.trim() || fixing}
                    accessibilityRole="button"
                    style={[s.update, (!note.trim() || fixing) && { opacity: 0.5 }]}
                  >
                    {fixing ? <ActivityIndicator color={colors.blueText} /> : <Text style={s.updateText}>Update</Text>}
                  </Pressable>
                </View>
              </View>
            ) : null}
            <Text style={s.fieldLabel}>Name</Text>
            <TextInput
              value={shown.name}
              onChangeText={(t) => setEdited({ ...shown, name: t })}
              maxLength={60}
              style={s.input}
              accessibilityLabel="Name"
            />
            <Text style={s.fieldLabel}>{updatedByAi ? 'Nutrition, updated by AI' : 'Nutrition'}</Text>
            <View style={s.nutri}>
              <NumberRow label="Protein" unit="g" value={shown.proteinG} step={1} max={300} onChange={(v) => setEdited({ ...shown, proteinG: v })} />
              <NumberRow label="Calories" unit="" value={shown.calories} step={10} max={3000} onChange={(v) => setEdited({ ...shown, calories: v })} sep />
              <NumberRow label="Carbs" unit="g" value={shown.carbsG} step={1} max={400} onChange={(v) => setEdited({ ...shown, carbsG: v })} sep />
            </View>
            {saveRow}
            <GButton
              title={`Log ${shown.proteinG}g protein`}
              disabled={!shown.name.trim()}
              onPress={() => log(shown.name.trim(), shown.proteinG, shown)}
              style={{ marginTop: 16 }}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[s.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={s.grab} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.foodName}>{shown.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 }}>
                <View style={[s.confDot, result.confidence !== 'high' && { backgroundColor: colors.amber }]} />
                <Text style={s.confText}>
                  {result.confidence === 'high' ? 'High confidence' : 'Best estimate'}
                  {result.portion ? ` · est. ${result.portion}` : ''}
                </Text>
              </View>
            </View>
            <Pressable onPress={() => setEditing(true)} accessibilityRole="button" accessibilityLabel="Edit details" hitSlop={6} style={s.editPill}>
              <Icon name="pencil" size={14} color={colors.blueText} />
              <Text style={s.editText}>Edit</Text>
            </Pressable>
          </View>
          {edited ? null : (
            <>
              <Text style={s.fieldLabel}>How much did you eat?</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {PORTIONS.map(([l, v]) => (
                  <Pressable
                    key={l}
                    onPress={() => setPortion(v)}
                    accessibilityRole="button"
                    accessibilityLabel={`${l} portion`}
                    accessibilityState={{ selected: portion === v }}
                    style={[s.portion, portion === v && s.portionOn]}
                  >
                    <Text style={[s.portionText, portion === v && { color: colors.blueText }]}>{l}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Macro v={`${shown.proteinG}g`} k="Protein" hi />
            <Macro v={`${shown.calories}`} k="Calories" />
            <Macro v={`${shown.carbsG}g`} k="Carbs" />
          </View>
          <View style={s.verdict}>
            <Text style={{ color: colors.text2, fontSize: 14.5, fontFamily: font.regular, lineHeight: 21 }}>
              {nauseaToday ? (
                <>
                  <Text style={{ color: colors.text, fontFamily: font.bold }}>Nausea today: </Text>
                  smaller portions go down easier. If you fill up, pick ½ and we log the half you eat.
                </>
              ) : (
                <>
                  <Text style={{ color: colors.text, fontFamily: font.bold }}>{after >= floor ? 'Goal hit. ' : 'Good pick. '}</Text>
                  This takes you to {after}/{floor}g
                  {after >= floor ? ". That covers today's goal." : '. One protein-dense snack later helps close the gap.'}
                </>
              )}
            </Text>
          </View>
          {saveRow}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <GhostButton title="Retake" onPress={() => setResult(null)} style={{ flex: 1 }} />
            <GButton title={`Log ${shown.proteinG}g protein`} onPress={() => log(shown.name, shown.proteinG, shown)} style={{ flex: 2 }} />
          </View>
        </View>
      )}
    </View>
  );
}

function CamSide({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={({ pressed }) => [s.camSide, pressed && { opacity: 0.7 }]}>
      <View style={s.camSideIcon}>
        <Icon name={icon} size={24} color="#FFFFFF" />
      </View>
      <Text style={s.camSideText}>{label}</Text>
    </Pressable>
  );
}

/** One nutrition value with − and + buttons; the number can be typed. */
function NumberRow({
  label,
  unit,
  value,
  step,
  max,
  onChange,
  sep,
}: {
  label: string;
  unit: string;
  value: number;
  step: number;
  max: number;
  onChange: (v: number) => void;
  sep?: boolean;
}) {
  const clamp = (v: number) => Math.max(0, Math.min(max, Math.round(v)));
  return (
    <View style={[s.numRow, sep && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong }]}>
      <Text style={s.numLabel}>{label}</Text>
      <Pressable onPress={() => onChange(clamp(value - step))} accessibilityRole="button" accessibilityLabel={`Less ${label.toLowerCase()}`} style={s.numBtn}>
        <Icon name="remove" size={18} color={colors.blueText} />
      </Pressable>
      <TextInput
        value={String(value)}
        onChangeText={(t) => {
          const v = parseInt(t.replace(/[^0-9]/g, ''), 10);
          onChange(Number.isFinite(v) ? clamp(v) : 0);
        }}
        keyboardType="number-pad"
        maxLength={4}
        accessibilityLabel={label}
        style={s.numValue}
      />
      <Text style={s.numUnit}>{unit}</Text>
      <Pressable onPress={() => onChange(clamp(value + step))} accessibilityRole="button" accessibilityLabel={`More ${label.toLowerCase()}`} style={s.numBtn}>
        <Icon name="add" size={18} color={colors.blueText} />
      </Pressable>
    </View>
  );
}

/**
 * Longest side of the photo sent to the backend. Plenty for a portion estimate, and keeps the
 * upload around 100–250 KB instead of the 1–3 MB a raw iPhone capture produces (which made every
 * scan a 20–60 s wait and pushed the request past the fetch timeout on slow connections).
 */
const MAX_UPLOAD_SIDE = 1024;

/** Downscales and re-encodes a capture, returning raw base64 JPEG (no data-URI prefix). */
async function prepareForUpload(uri: string, width: number, height: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_UPLOAD_SIDE) {
    ctx.resize(width >= height ? { width: MAX_UPLOAD_SIDE, height: null } : { width: null, height: MAX_UPLOAD_SIDE });
  }
  const image = await ctx.renderAsync();
  try {
    const out = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.6, base64: true });
    if (!out.base64) throw new Error('Could not encode the photo');
    return out.base64;
  } finally {
    image.release();
  }
}

function ManualEntry({
  manualName,
  setManualName,
  manualG,
  setManualG,
  log,
  onCancel,
}: {
  manualName: string;
  setManualName: (v: string) => void;
  manualG: string;
  setManualG: (v: string) => void;
  log: (name: string, g: number) => void;
  onCancel: () => void;
}) {
  const name = manualName.trim();
  const grams = Math.round(parseFloat(manualG.replace(',', '.')));
  const gramsValid = Number.isFinite(grams) && grams >= 1 && grams <= MAX_MANUAL_G;
  const valid = name.length > 0 && gramsValid;
  const hint =
    manualG.trim() && !gramsValid ? `Enter protein between 1 and ${MAX_MANUAL_G} grams` : null;

  return (
    <View style={{ width: '100%', gap: 10, marginTop: 8 }}>
      <Text style={s.manualTitle}>Log a meal</Text>
      <Field
        placeholder="What did you eat?"
        placeholderTextColor={colors.text3}
        value={manualName}
        onChangeText={setManualName}
        returnKeyType="next"
        maxLength={60}
        style={s.input}
      />
      <Field
        placeholder="Protein grams (e.g. 25)"
        placeholderTextColor={colors.text3}
        value={manualG}
        onChangeText={setManualG}
        keyboardType="decimal-pad"
        maxLength={5}
        style={s.input}
      />
      {hint ? <Text style={s.hintWarn}>{hint}</Text> : null}
      <GButton title={valid ? `Log ${grams}g protein` : 'Log it'} disabled={!valid} onPress={() => log(name, grams)} />
      <GhostButton title="Cancel" onPress={onCancel} />
    </View>
  );
}

function Macro({ v, k, hi }: { v: string; k: string; hi?: boolean }) {
  return (
    <View style={s.macro}>
      <Text style={{ color: hi ? colors.blue : colors.text, fontSize: 21, fontFamily: font.heavy }}>{v}</Text>
      <Text style={{ color: colors.text2, fontSize: 13, fontFamily: font.semibold, marginTop: 3 }}>{k}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  // The camera view stays dark; permission and typing screens use the app's light ground.
  root: { flex: 1, backgroundColor: colors.camera },
  page: { flex: 1, backgroundColor: colors.ground },
  title: { color: colors.text, fontSize: 24, fontFamily: font.heavy },
  sub: { color: colors.text2, fontSize: 15, fontFamily: font.regular, marginTop: 8, lineHeight: 22 },
  close: {
    position: 'absolute',
    right: 20,
    zIndex: 30,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(10,14,21,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  bottomBar: { paddingHorizontal: 24, alignItems: 'center', gap: 6 },
  manualSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderColor: colors.lineStrong,
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  manualTitle: { color: colors.text, fontSize: 17, fontFamily: font.heavy },
  hint: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: font.regular },
  hintWarn: { color: colors.amber, fontSize: 13.5, fontFamily: font.regular },
  shutter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderColor: colors.lineStrong,
    padding: 22,
  },
  grab: { width: 38, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong, alignSelf: 'center', marginBottom: 18 },
  sheetTitle: { color: colors.text, fontSize: 21, fontFamily: font.heavy },
  round: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  foodName: { color: colors.text, fontSize: 20, fontFamily: font.heavy, letterSpacing: -0.3 },
  confDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.green },
  confText: { color: colors.text2, fontSize: 14, fontFamily: font.regular },
  editPill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.blueSoft },
  editText: { color: colors.blueText, fontSize: 14, fontFamily: font.bold },
  fieldLabel: { color: colors.text2, fontSize: 14, fontFamily: font.semibold, marginTop: 16, marginBottom: 8 },
  portion: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  portionOn: { borderColor: colors.blue, borderWidth: 1.5, backgroundColor: colors.blueSoft },
  portionText: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingVertical: 8, paddingLeft: 14, paddingRight: 10, borderRadius: 14, backgroundColor: colors.surface2 },
  saveText: { flex: 1, color: colors.text, fontSize: 15, fontFamily: font.semibold },
  fixBox: { marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft },
  fixTitle: { color: colors.blueText, fontSize: 15, fontFamily: font.bold },
  fixSub: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 4 },
  update: { paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', minWidth: 76 },
  updateText: { color: colors.blueText, fontSize: 15, fontFamily: font.bold },
  nutri: { borderRadius: 14, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 },
  numRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  numLabel: { flex: 1, color: colors.text, fontSize: 15.5, fontFamily: font.semibold },
  numBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  numValue: { width: 56, textAlign: 'right', color: colors.text, fontSize: 18, fontFamily: font.heavy, padding: 0 },
  numUnit: { width: 14, color: colors.text2, fontSize: 14, fontFamily: font.semibold },
  camRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', alignSelf: 'stretch', paddingHorizontal: 6 },
  camSide: { width: 76, alignItems: 'center', gap: 6, marginTop: 10 },
  camSideIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(10,14,21,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  camSideText: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontFamily: font.semibold },
  conf: {
    borderWidth: 1,
    borderColor: 'rgba(61,220,151,0.35)',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 10,
  },
  macro: { flex: 1, padding: 13, borderRadius: 12, backgroundColor: colors.surface2, alignItems: 'center' },
  verdict: {
    marginTop: 14,
    padding: 13,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    borderWidth: 1,
    borderColor: 'rgba(61,123,255,0.3)',
  },
  input: {
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    fontFamily: font.regular,
  },
});
