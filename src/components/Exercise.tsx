import React from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { colors, font } from '../theme';
import { EXERCISES } from '../lib/strength';
import { EXERCISE_IMAGES } from '../lib/exerciseImages';

/** The light blue behind RepDB's artwork, so images blend while they load. */
const IMAGE_BG = '#DAF1FD';

/** Square picture of a move in its starting position. */
export function ExerciseThumb({ ex, size = 56, radius = 12, style }: { ex: string; size?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const frame = EXERCISES[ex].frames[0];
  const src = EXERCISE_IMAGES[ex]?.[frame];
  return (
    <View style={[{ width: size, height: size, borderRadius: radius, backgroundColor: IMAGE_BG, overflow: 'hidden' }, style]}>
      {src ? <Image source={src} style={{ width: size, height: size }} accessibilityIgnoresInvertColors /> : null}
    </View>
  );
}

/** The move's start and end positions side by side, or one picture for holds. */
export function ExerciseFrames({ ex, style }: { ex: string; style?: StyleProp<ViewStyle> }) {
  const e = EXERCISES[ex];
  const images = EXERCISE_IMAGES[ex] ?? {};
  const labels = e.frames.length === 1 ? ['Hold'] : ['Start', 'Then'];
  const { width } = useWindowDimensions();
  // Holds have one picture: a centred square, so tall and wide poses both fit uncropped.
  const side = Math.min(280, Math.round(width * 0.62));
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'center', gap: 10 }, style]}>
      {e.frames.map((f, i) => (
        <View
          key={f}
          style={[s.frame, e.frames.length === 1 ? { width: side, height: side } : s.half]}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${e.name}: ${i === 0 ? e.steps[0] : e.steps[1]}`}
        >
          {/* Explicit 100% sizes: without them the web build draws the picture at its own 512 px. */}
          {images[f] ? <Image source={images[f]} style={s.fill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
          <View style={s.tag}>
            <Text style={s.tagText}>{labels[i]}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { borderRadius: 20, overflow: 'hidden', backgroundColor: IMAGE_BG },
  half: { flex: 1, aspectRatio: 1 },
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  tag: { position: 'absolute', left: 10, top: 10, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: '#FFFFFF' },
  tagText: { color: colors.text, fontSize: 12.5, fontFamily: font.bold },
});
