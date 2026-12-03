import React, { useEffect, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font } from '../theme';

const ROW = 44;
const VISIBLE = 5;

/**
 * An iOS-style picker wheel: scroll or tap a row; the middle row is the value. VoiceOver users
 * swipe up or down on it (it's an adjustable control).
 */
export function Wheel({
  items,
  index,
  onChange,
  label,
  testID,
}: {
  items: string[];
  index: number;
  onChange: (i: number) => void;
  label: string;
  testID?: string;
}) {
  const ref = useRef<FlatList<string>>(null);
  // The last index the list scrolled to by itself, so a scroll we caused isn't reported back.
  const settled = useRef(index);

  // Keep the list on the value when it changes from outside (a unit switch rebuilds the items).
  useEffect(() => {
    if (settled.current === index) return;
    settled.current = index;
    ref.current?.scrollToOffset({ offset: index * ROW, animated: false });
  }, [index, items]);

  const go = (i: number, animated = true) => {
    const next = Math.max(0, Math.min(items.length - 1, i));
    settled.current = next;
    onChange(next);
    ref.current?.scrollToOffset({ offset: next * ROW, animated });
  };

  return (
    <View
      style={s.wrap}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: items[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => go(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1), false)}
      testID={testID}
    >
      <View pointerEvents="none" style={s.band} />
      <FlatList
        ref={ref}
        data={items}
        keyExtractor={(t) => t}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
        contentContainerStyle={{ paddingVertical: ROW * Math.floor(VISIBLE / 2) }}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const i = Math.max(0, Math.min(items.length - 1, Math.round(e.nativeEvent.contentOffset.y / ROW)));
          if (i !== settled.current) {
            settled.current = i;
            onChange(i);
          }
        }}
        windowSize={5}
        initialNumToRender={15}
        renderItem={({ item, index: i }) => {
          const d = Math.abs(i - index);
          return (
            <Pressable onPress={() => go(i)} style={s.row} importantForAccessibility="no" accessibilityElementsHidden>
              <Text style={[s.text, d === 0 ? s.on : d === 1 ? s.near : s.far]}>{item}</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    height: ROW * VISIBLE,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: ROW * Math.floor(VISIBLE / 2),
    height: ROW,
    borderRadius: 12,
    backgroundColor: colors.surface2,
  },
  row: { height: ROW, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: font.semibold },
  on: { color: colors.text, fontSize: 19, fontFamily: font.heavy },
  near: { color: colors.text2, fontSize: 16 },
  far: { color: colors.text3, fontSize: 14, opacity: 0.6 },
});
