import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Icon } from './Icon';
import { colors, font } from '../theme';
import type { TopicId } from '../lib/sources';
import type { RootStackParamList } from '../nav';

/** A small "Sources" link under health guidance; it opens the Sources screen on that topic. */
export function SourcesLink({ topic, style }: { topic: TopicId; style?: StyleProp<ViewStyle> }) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <Pressable
      onPress={() => navigation.navigate('Sources', { topic })}
      accessibilityRole="link"
      accessibilityLabel="Sources for this information"
      hitSlop={10}
      style={({ pressed }) => [s.link, pressed && { opacity: 0.7 }, style]}
    >
      <Icon name="document-text-outline" size={14} color={colors.blueText} />
      <Text style={s.text}>Sources</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingVertical: 4 },
  text: { color: colors.blueText, fontSize: 13.5, fontFamily: font.bold },
});
