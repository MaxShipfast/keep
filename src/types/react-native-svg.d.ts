// Phosphor's icon source (imported one file per icon, see components/Icon.tsx) passes a web-only
// className to <Svg>. react-native-svg ignores it on iOS; this only teaches TypeScript the prop.
import 'react-native-svg';

declare module 'react-native-svg' {
  interface SvgProps {
    className?: string;
  }
}
