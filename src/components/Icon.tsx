import React from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import type { Icon as PhosphorIcon, IconProps, IconWeight } from 'phosphor-react-native';
// One file per icon: importing the package root would bundle all 1,500 of them.
import { AlarmIcon } from 'phosphor-react-native/src/icons/Alarm';
import { AppleLogoIcon } from 'phosphor-react-native/src/icons/AppleLogo';
import { AppStoreLogoIcon } from 'phosphor-react-native/src/icons/AppStoreLogo';
import { ArrowSquareOutIcon } from 'phosphor-react-native/src/icons/ArrowSquareOut';
import { ArrowsLeftRightIcon } from 'phosphor-react-native/src/icons/ArrowsLeftRight';
import { ArrowsOutCardinalIcon } from 'phosphor-react-native/src/icons/ArrowsOutCardinal';
import { BarbellIcon } from 'phosphor-react-native/src/icons/Barbell';
import { BellIcon } from 'phosphor-react-native/src/icons/Bell';
import { BookmarkSimpleIcon } from 'phosphor-react-native/src/icons/BookmarkSimple';
import { BowlFoodIcon } from 'phosphor-react-native/src/icons/BowlFood';
import { CalendarBlankIcon } from 'phosphor-react-native/src/icons/CalendarBlank';
import { CaretDownIcon } from 'phosphor-react-native/src/icons/CaretDown';
import { CaretLeftIcon } from 'phosphor-react-native/src/icons/CaretLeft';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { CaretUpIcon } from 'phosphor-react-native/src/icons/CaretUp';
import { ChartBarIcon } from 'phosphor-react-native/src/icons/ChartBar';
import { ChartLineUpIcon } from 'phosphor-react-native/src/icons/ChartLineUp';
import { ChatsCircleIcon } from 'phosphor-react-native/src/icons/ChatsCircle';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';
import { CheckSquareIcon } from 'phosphor-react-native/src/icons/CheckSquare';
import { CircleIcon } from 'phosphor-react-native/src/icons/Circle';
import { CloudCheckIcon } from 'phosphor-react-native/src/icons/CloudCheck';
import { DotsThreeIcon } from 'phosphor-react-native/src/icons/DotsThree';
import { DropIcon } from 'phosphor-react-native/src/icons/Drop';
import { EnvelopeSimpleIcon } from 'phosphor-react-native/src/icons/EnvelopeSimple';
import { ExportIcon } from 'phosphor-react-native/src/icons/Export';
import { EyeIcon } from 'phosphor-react-native/src/icons/Eye';
import { EyeSlashIcon } from 'phosphor-react-native/src/icons/EyeSlash';
import { FacebookLogoIcon } from 'phosphor-react-native/src/icons/FacebookLogo';
import { FileTextIcon } from 'phosphor-react-native/src/icons/FileText';
import { FireIcon } from 'phosphor-react-native/src/icons/Fire';
import { FirstAidKitIcon } from 'phosphor-react-native/src/icons/FirstAidKit';
import { ForkKnifeIcon } from 'phosphor-react-native/src/icons/ForkKnife';
import { GaugeIcon } from 'phosphor-react-native/src/icons/Gauge';
import { GearSixIcon } from 'phosphor-react-native/src/icons/GearSix';
import { GenderFemaleIcon } from 'phosphor-react-native/src/icons/GenderFemale';
import { GenderMaleIcon } from 'phosphor-react-native/src/icons/GenderMale';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { ImagesIcon } from 'phosphor-react-native/src/icons/Images';
import { InfoIcon } from 'phosphor-react-native/src/icons/Info';
import { InstagramLogoIcon } from 'phosphor-react-native/src/icons/InstagramLogo';
import { LeafIcon } from 'phosphor-react-native/src/icons/Leaf';
import { LightningIcon } from 'phosphor-react-native/src/icons/Lightning';
import { LinkIcon } from 'phosphor-react-native/src/icons/Link';
import { LockIcon } from 'phosphor-react-native/src/icons/Lock';
import { LockOpenIcon } from 'phosphor-react-native/src/icons/LockOpen';
import { MinusIcon } from 'phosphor-react-native/src/icons/Minus';
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple';
import { PencilSimpleLineIcon } from 'phosphor-react-native/src/icons/PencilSimpleLine';
import { PersonIcon } from 'phosphor-react-native/src/icons/Person';
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus';
import { RadioButtonIcon } from 'phosphor-react-native/src/icons/RadioButton';
import { RulerIcon } from 'phosphor-react-native/src/icons/Ruler';
import { ScanIcon } from 'phosphor-react-native/src/icons/Scan';
import { ShieldIcon } from 'phosphor-react-native/src/icons/Shield';
import { ShieldCheckIcon } from 'phosphor-react-native/src/icons/ShieldCheck';
import { SparkleIcon } from 'phosphor-react-native/src/icons/Sparkle';
import { StethoscopeIcon } from 'phosphor-react-native/src/icons/Stethoscope';
import { SunIcon } from 'phosphor-react-native/src/icons/Sun';
import { TiktokLogoIcon } from 'phosphor-react-native/src/icons/TiktokLogo';
import { TimerIcon } from 'phosphor-react-native/src/icons/Timer';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import { TrendDownIcon } from 'phosphor-react-native/src/icons/TrendDown';
import { TrendUpIcon } from 'phosphor-react-native/src/icons/TrendUp';
import { UsersIcon } from 'phosphor-react-native/src/icons/Users';
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { YoutubeLogoIcon } from 'phosphor-react-native/src/icons/YoutubeLogo';
import { colors } from '../theme';

/**
 * Phosphor has no bathroom scale (only a balance), so this one is drawn on its 256 grid with its
 * stroke widths, and supports the same weights the app uses.
 */
const BathroomScaleIcon: PhosphorIcon = ({ size = 24, color = colors.text, weight = 'regular', style }: IconProps) => {
  const stroke = weight === 'bold' ? 24 : 16;
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style}>
      {weight === 'duotone' ? <Rect x={40} y={40} width={176} height={176} rx={40} fill={color} opacity={0.2} /> : null}
      <Rect x={40} y={40} width={176} height={176} rx={40} fill={filled ? color : 'none'} stroke={color} strokeWidth={stroke} />
      <Path
        d="M88 112 A40 40 0 0 1 168 112 Z M128 112 L144 84"
        fill="none"
        stroke={filled ? colors.ground : color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

/**
 * Keep's flat icons, Phosphor duotone by default. Keys keep the Ionicons names the screens used
 * before: "-outline" names draw duotone, plain names draw filled (for selected and done states), and
 * small controls (arrows, plus, close, check) draw bold so they stay crisp at 14 to 18 pt.
 */
const ICONS = {
  add: [PlusIcon, 'bold'],
  'alarm-outline': [AlarmIcon, 'duotone'],
  'alert-circle-outline': [WarningCircleIcon, 'duotone'],
  'analytics-outline': [ChartLineUpIcon, 'duotone'],
  barbell: [BarbellIcon, 'fill'],
  'barbell-outline': [BarbellIcon, 'duotone'],
  'body-outline': [PersonIcon, 'duotone'],
  bookmark: [BookmarkSimpleIcon, 'fill'],
  'bookmark-outline': [BookmarkSimpleIcon, 'duotone'],
  'calendar-outline': [CalendarBlankIcon, 'duotone'],
  'chatbubbles-outline': [ChatsCircleIcon, 'duotone'],
  checkbox: [CheckSquareIcon, 'fill'],
  checkmark: [CheckIcon, 'bold'],
  'checkmark-circle': [CheckCircleIcon, 'fill'],
  'checkmark-circle-outline': [CheckCircleIcon, 'duotone'],
  'chevron-back': [CaretLeftIcon, 'bold'],
  'chevron-down': [CaretDownIcon, 'bold'],
  'chevron-forward': [CaretRightIcon, 'bold'],
  'chevron-up': [CaretUpIcon, 'bold'],
  close: [XIcon, 'bold'],
  'cloud-done-outline': [CloudCheckIcon, 'duotone'],
  create: [PencilSimpleLineIcon, 'duotone'],
  'document-text-outline': [FileTextIcon, 'duotone'],
  'ellipse-outline': [CircleIcon, 'regular'],
  'ellipsis-horizontal': [DotsThreeIcon, 'bold'],
  'eye-off-outline': [EyeSlashIcon, 'duotone'],
  'eye-outline': [EyeIcon, 'duotone'],
  female: [GenderFemaleIcon, 'bold'],
  flame: [FireIcon, 'fill'],
  'flame-outline': [FireIcon, 'duotone'],
  'flash-outline': [LightningIcon, 'duotone'],
  home: [HouseIcon, 'fill'],
  'home-outline': [HouseIcon, 'duotone'],
  images: [ImagesIcon, 'fill'],
  'images-outline': [ImagesIcon, 'duotone'],
  'information-circle-outline': [InfoIcon, 'duotone'],
  'leaf-outline': [LeafIcon, 'duotone'],
  link: [LinkIcon, 'bold'],
  'lock-closed': [LockIcon, 'fill'],
  'lock-open': [LockOpenIcon, 'fill'],
  'logo-apple': [AppleLogoIcon, 'fill'],
  // Brand marks for "Where did you hear about Keep?", duotone to sit with the other list icons.
  'logo-app-store': [AppStoreLogoIcon, 'duotone'],
  'logo-facebook': [FacebookLogoIcon, 'duotone'],
  'logo-instagram': [InstagramLogoIcon, 'duotone'],
  'logo-tiktok': [TiktokLogoIcon, 'duotone'],
  'logo-youtube': [YoutubeLogoIcon, 'duotone'],
  'mail-outline': [EnvelopeSimpleIcon, 'duotone'],
  male: [GenderMaleIcon, 'bold'],
  medkit: [FirstAidKitIcon, 'fill'],
  'medkit-outline': [FirstAidKitIcon, 'duotone'],
  move: [ArrowsOutCardinalIcon, 'bold'],
  notifications: [BellIcon, 'fill'],
  'notifications-outline': [BellIcon, 'duotone'],
  nutrition: [BowlFoodIcon, 'fill'],
  'nutrition-outline': [BowlFoodIcon, 'duotone'],
  'open-outline': [ArrowSquareOutIcon, 'duotone'],
  pencil: [PencilSimpleIcon, 'duotone'],
  'people-outline': [UsersIcon, 'duotone'],
  radio: [RadioButtonIcon, 'fill'],
  remove: [MinusIcon, 'bold'],
  'resize-outline': [RulerIcon, 'duotone'],
  restaurant: [ForkKnifeIcon, 'fill'],
  'restaurant-outline': [ForkKnifeIcon, 'duotone'],
  'scale-outline': [BathroomScaleIcon, 'duotone'],
  scan: [ScanIcon, 'bold'],
  settings: [GearSixIcon, 'fill'],
  'settings-outline': [GearSixIcon, 'duotone'],
  'share-outline': [ExportIcon, 'duotone'],
  'shield-checkmark': [ShieldCheckIcon, 'fill'],
  'shield-checkmark-outline': [ShieldCheckIcon, 'duotone'],
  'shield-outline': [ShieldIcon, 'duotone'],
  sparkles: [SparkleIcon, 'fill'],
  'sparkles-outline': [SparkleIcon, 'duotone'],
  speedometer: [GaugeIcon, 'duotone'],
  'stats-chart': [ChartBarIcon, 'fill'],
  'stats-chart-outline': [ChartBarIcon, 'duotone'],
  'stethoscope-outline': [StethoscopeIcon, 'duotone'],
  'sunny-outline': [SunIcon, 'duotone'],
  'swap-horizontal': [ArrowsLeftRightIcon, 'bold'],
  'timer-outline': [TimerIcon, 'duotone'],
  'trash-outline': [TrashIcon, 'duotone'],
  'trending-down': [TrendDownIcon, 'bold'],
  'trending-up': [TrendUpIcon, 'bold'],
  'trending-up-outline': [TrendUpIcon, 'bold'],
  water: [DropIcon, 'fill'],
  'water-outline': [DropIcon, 'duotone'],
} as const satisfies Record<string, readonly [PhosphorIcon, IconWeight]>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 24,
  color = colors.text,
  weight,
  style,
}: {
  name: IconName;
  size?: number;
  color?: string;
  /** Overrides the weight the name implies. */
  weight?: IconWeight;
  style?: StyleProp<ViewStyle | TextStyle>;
}) {
  const [Glyph, defaultWeight] = ICONS[name];
  return <Glyph size={size} color={color} weight={weight ?? defaultWeight} style={style} />;
}
