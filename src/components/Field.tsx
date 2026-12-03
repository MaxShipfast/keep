import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { colors } from '../theme';

/** Style keys that place the field in its parent: they go on the wrapper so the hint can sit inside the box. */
const OUTER = new Set([
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginHorizontal',
  'marginVertical',
  'marginStart',
  'marginEnd',
  'width',
  'minWidth',
  'maxWidth',
  'position',
  'top',
  'bottom',
  'left',
  'right',
  'zIndex',
]);

const first = (...values: unknown[]): number => {
  const v = values.find((x) => typeof x === 'number');
  return typeof v === 'number' ? v : 0;
};

/**
 * A one-line text input that draws its own grey hint on iOS. On some iPhones the system hint of a
 * one-line field renders below the box (typed text is fine), so Keep never hands the hint to iOS.
 * Multi-line fields, web and Android keep the native placeholder.
 */
export function Field({ placeholder, placeholderTextColor = colors.text3, style, value, defaultValue, onChangeText, ...props }: TextInputProps) {
  const [typed, setTyped] = useState(defaultValue ?? '');

  if (Platform.OS !== 'ios' || !placeholder || props.multiline) {
    return (
      <TextInput
        {...props}
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor}
        style={style}
        value={value}
        defaultValue={defaultValue}
        onChangeText={onChangeText}
      />
    );
  }

  const outer: ViewStyle = {};
  const inner: TextStyle = {};
  for (const [k, v] of Object.entries(StyleSheet.flatten(style) ?? {})) {
    (OUTER.has(k) ? (outer as Record<string, unknown>) : (inner as Record<string, unknown>))[k] = v;
  }
  const left = first(inner.borderLeftWidth, inner.borderWidth) + first(inner.paddingLeft, inner.paddingHorizontal, inner.padding);
  const right = first(inner.borderRightWidth, inner.borderWidth) + first(inner.paddingRight, inner.paddingHorizontal, inner.padding);
  const empty = !(value ?? typed);

  return (
    <View style={outer}>
      <TextInput
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? placeholder}
        style={inner}
        value={value}
        defaultValue={defaultValue}
        onChangeText={(t) => {
          if (value === undefined) setTyped(t);
          onChangeText?.(t);
        }}
      />
      {empty ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { left, right, justifyContent: 'center' }]}>
          <Text
            numberOfLines={1}
            allowFontScaling={props.allowFontScaling}
            maxFontSizeMultiplier={props.maxFontSizeMultiplier}
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={{
              color: placeholderTextColor,
              fontSize: inner.fontSize,
              fontFamily: inner.fontFamily,
              fontWeight: inner.fontWeight,
              letterSpacing: inner.letterSpacing,
              textAlign: inner.textAlign,
            }}
          >
            {placeholder}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
