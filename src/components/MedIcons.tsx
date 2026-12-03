import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

// Lucide's syringe and pill (ISC license, credited on the Acknowledgements screen).
const SYRINGE = ['m18 2 4 4', 'm17 7 3-3', 'M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5', 'm9 11 4 4', 'm5 19-3 3', 'm14 4 6 6'];
const PILL = ['m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z', 'm8.5 8.5 7 7'];

type IconProps = { size?: number; color?: string; strokeWidth?: number };

function StrokeIcon({ paths, size = 22, color = colors.blueText, strokeWidth = 2 }: IconProps & { paths: string[] }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {paths.map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}

export function SyringeIcon(p: IconProps) {
  return <StrokeIcon paths={SYRINGE} {...p} />;
}

export function PillIcon(p: IconProps) {
  return <StrokeIcon paths={PILL} {...p} />;
}
