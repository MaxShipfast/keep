import React, { useId } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { colors, font } from '../theme';

// The app icon's flame (design/icon/icon.mjs), cropped to its own bounds.
const OUTER =
  'M300 748 C148 748 52 640 52 500 C52 402 98 330 150 268 C162 332 196 372 238 390 C214 282 256 150 352 40 C368 150 420 214 ' +
  '462 262 C470 228 474 196 470 162 C530 238 552 368 552 500 C552 642 452 748 300 748 Z';
const CORE =
  'M300 740 C206 740 148 676 148 590 C148 520 188 468 232 424 C240 470 262 498 292 510 C284 446 306 380 352 322 C372 392 424 440 ' +
  '446 512 C460 560 456 610 440 650 C416 708 364 740 300 740 Z';

/** The flame from the app icon. `mono` draws it white, for coloured backgrounds. */
export function FlameMark({ height, mono = false }: { height: number; mono?: boolean }) {
  // Gradient ids are global on web, so each flame gets its own.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const width = (height * 516) / 724;
  return (
    <Svg width={width} height={height} viewBox="44 32 516 724">
      {mono ? null : (
        <Defs>
          <LinearGradient id={`o${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="748">
            <Stop offset="0" stopColor="#94B8FF" />
            <Stop offset="0.3" stopColor="#74A2FF" />
            <Stop offset="0.62" stopColor="#407DFF" />
            <Stop offset="1" stopColor="#2F58DA" />
          </LinearGradient>
          <RadialGradient id={`i${id}`} gradientUnits="userSpaceOnUse" cx="300" cy="700" r="430">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.45" stopColor="#DCE8FF" />
            <Stop offset="1" stopColor="#9DBDFF" />
          </RadialGradient>
        </Defs>
      )}
      <Path d={OUTER} fill={mono ? '#FFFFFF' : `url(#o${id})`} />
      <Path d={CORE} fill={mono ? '#BFD3FF' : `url(#i${id})`} />
    </Svg>
  );
}

/** The Keep lockup: the flame next to the word "Keep". */
export function KeepLogo({
  height = 30,
  fontSize = 24,
  color = colors.text,
  mono = false,
  style,
}: {
  height?: number;
  fontSize?: number;
  color?: string;
  mono?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Keep"
      style={[{ flexDirection: 'row', alignItems: 'center', gap: Math.round(fontSize * 0.3) }, style]}
    >
      <FlameMark height={height} mono={mono} />
      <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.2), fontFamily: font.heavy, letterSpacing: -0.5, color }}>Keep</Text>
    </View>
  );
}
