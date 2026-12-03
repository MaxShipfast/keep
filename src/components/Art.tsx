import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

/**
 * Glossy 3D art from Microsoft's Fluent Emoji (MIT, credited in Acknowledgements), for the big,
 * friendly spots: hero images, plan and feature tiles, and the Today cards. Flat UI stays on
 * Icon. The files are 256 px, so keep them at 85 pt or smaller to stay sharp on 3x screens.
 */
const ART = {
  alarm: require('../../assets/art/alarm.png'),
  bell: require('../../assets/art/bell.png'),
  biceps: require('../../assets/art/biceps.png'),
  bowl: require('../../assets/art/bowl.png'),
  check: require('../../assets/art/check.png'),
  cloud: require('../../assets/art/cloud.png'),
  droplet: require('../../assets/art/droplet.png'),
  drumstick: require('../../assets/art/drumstick.png'),
  fire: require('../../assets/art/fire.png'),
  lifter: require('../../assets/art/lifter.png'),
  lightning: require('../../assets/art/lightning.png'),
  magnifier: require('../../assets/art/magnifier.png'),
  party: require('../../assets/art/party.png'),
  salad: require('../../assets/art/salad.png'),
  shield: require('../../assets/art/shield.png'),
  syringe: require('../../assets/art/syringe.png'),
  timer: require('../../assets/art/timer.png'),
} as const;

export type ArtName = keyof typeof ART;

export function Art({ name, size = 64, style }: { name: ArtName; size?: number; style?: StyleProp<ImageStyle> }) {
  // Decorative: the text next to it carries the meaning, so screen readers skip it.
  return <Image source={ART[name]} style={[{ width: size, height: size }, style]} resizeMode="contain" accessible={false} />;
}
