import React, { useState } from 'react';
import { Alert, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, font } from '../theme';
import { Card } from './ui';
import { useStore } from '../store';
import { weightAmount, kgToLb } from '../lib/units';
import { track } from '../lib/analytics';
import { Field } from './Field';

/** Today's weigh-in, in the user's unit. Used on Progress and on the Muscle Guard screen. */
export function WeighInForm({ onDone, style }: { onDone: () => void; style?: StyleProp<ViewStyle> }) {
  const profile = useStore((st) => st.profile);
  const logWeighIn = useStore((st) => st.logWeighIn);
  const unit = profile.unit;
  const [value, setValue] = useState(String(weightAmount(profile.weightLb, unit)));

  const save = () => {
    const raw = parseFloat(value.replace(',', '.'));
    const lb = unit === 'kg' ? kgToLb(raw) : raw;
    if (!Number.isFinite(raw) || lb < 60 || lb > 600) {
      Alert.alert('Check the number', `Enter your weight in ${unit === 'kg' ? 'kilograms (27 to 272)' : 'pounds (60 to 600)'}.`);
      return;
    }
    logWeighIn(Math.round(lb * 10) / 10);
    track('weighin_logged');
    onDone();
  };

  return (
    <Card style={[{ gap: 10 }, style]}>
      <Text style={{ color: colors.text, fontSize: 15, fontFamily: font.bold }}>Today's weight ({unit})</Text>
      <Field
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        autoFocus
        selectTextOnFocus
        maxLength={6}
        style={s.input}
        placeholder={`Weight in ${unit}`}
        placeholderTextColor={colors.text3}
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable style={[s.btn, s.btnGhost]} onPress={onDone}>
          <Text style={{ color: colors.text2, fontFamily: font.bold, fontSize: 15 }}>Cancel</Text>
        </Pressable>
        <Pressable style={[s.btn, { flex: 1 }]} onPress={save}>
          <Text style={{ color: '#fff', fontFamily: font.bold, fontSize: 15 }}>Save weigh-in</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  input: {
    backgroundColor: colors.surface2,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    fontFamily: font.regular,
  },
  btn: { backgroundColor: colors.blue, borderRadius: 12, padding: 13, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.surface2, paddingHorizontal: 20 },
});
