import React, { memo, useRef } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
// Only the two front views are imported, so the back views stay out of the bundle.
import { bodyFemaleFront } from 'react-native-body-highlighter/dist/assets/bodyFemaleFront';
import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront';
import { colors } from '../theme';
import { FIGURES, SITE_PART, figureWidth, siteAt, sitePoint, type Figure } from '../lib/bodyMap';
import { SITES, SITE_LABEL } from '../lib/meds';
import type { InjectionSite } from '../store';

const PARTS = { female: bodyFemaleFront, male: bodyFront };
const SKIN = '#E6EAF2';
const HAIR = '#C9D2E0';
const ZONE = '#D5E1FF';
const ZONE_ON = '#BCD0FF';

/** Dot colours, shared with the legends next to the map. */
export const DOT = { last: '#5B6577', used: '#AEB8CA', openRing: '#8EA2C6' };

/** The figure's artwork with the six injection zones tinted; redrawn only when the figure or selection changes. */
const FigureArt = memo(function FigureArt({ figure, selected }: { figure: Figure; selected: InjectionSite | null }) {
  const zones = new Map<string, string>();
  for (const site of SITES) {
    const [slug, side] = SITE_PART[site];
    zones.set(`${slug}:${side}`, site === selected ? ZONE_ON : ZONE);
  }
  const paths: React.ReactNode[] = [];
  for (const part of PARTS[figure]) {
    for (const side of ['common', 'left', 'right'] as const) {
      (part.path?.[side] ?? []).forEach((d, i) => {
        const fill = zones.get(`${part.slug}:${side}`) ?? (part.slug === 'hair' ? HAIR : SKIN);
        paths.push(<Path key={`${part.slug}-${side}-${i}`} d={d} fill={fill} stroke="#FFFFFF" strokeWidth={4} />);
      });
    }
  }
  return <>{paths}</>;
});

type Props = {
  figure: Figure;
  /** Height in points; the width follows the figure's proportions. */
  height: number;
  /** The blue dot: the site being logged. */
  selected: InjectionSite | null;
  /** The dark dot: where the last shot went. */
  last?: InjectionSite | null;
  /** Light grey dots: other recent sites. */
  used?: InjectionSite[];
  /** Makes the dots tappable. */
  onSelect?: (site: InjectionSite) => void;
  /** Spoken summary when the map is only a picture. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** A front-view body with a dot on each injection site, drawn for the user's sex. */
export function BodyMap({ figure, height, selected, last = null, used = [], onSelect, accessibilityLabel, style }: Props) {
  const ref = useRef<View>(null);
  const { box } = FIGURES[figure];
  const width = figureWidth(figure, height);
  // Figure units per point, so the dots keep the same on-screen size at any height.
  const u = box.h / height;
  const r = (height < 220 ? 5.5 : 6.5) * u;
  const dots = SITES.map((site) => {
    const [cx, cy] = FIGURES[figure].sites[site];
    if (site === selected) {
      return (
        <React.Fragment key={site}>
          <Circle cx={cx} cy={cy} r={r * 2} fill={colors.blue} fillOpacity={0.22} />
          <Circle cx={cx} cy={cy} r={r * 1.2} fill={colors.blue} stroke="#FFFFFF" strokeWidth={2.5 * u} />
        </React.Fragment>
      );
    }
    if (site === last) return <Circle key={site} cx={cx} cy={cy} r={r} fill={DOT.last} stroke="#FFFFFF" strokeWidth={2 * u} />;
    if (used.includes(site)) return <Circle key={site} cx={cx} cy={cy} r={r} fill={DOT.used} stroke="#FFFFFF" strokeWidth={2 * u} />;
    return <Circle key={site} cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke={DOT.openRing} strokeWidth={1.8 * u} />;
  });
  const art = (
    <Svg width={width} height={height} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}>
      <FigureArt figure={figure} selected={selected} />
      {dots}
    </Svg>
  );

  if (!onSelect) {
    return (
      <View style={[{ width, height }, style]} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel ?? 'Body map'}>
        {art}
      </View>
    );
  }

  return (
    <Pressable
      // Touches go to the nearest dot; the figure and the labelled spots below never take the touch
      // themselves, so the tap position is always measured from this view.
      onPress={(e) => {
        const pick = (x: number, y: number) => {
          const site = siteAt(figure, height, x, y);
          if (site) onSelect(site);
        };
        const { locationX, locationY, pageX, pageY } = e.nativeEvent;
        // iOS and Android give the tap relative to this view; the web build only gives page
        // coordinates, so measure where the map sits and subtract.
        if (typeof locationX === 'number' && typeof locationY === 'number') pick(locationX, locationY);
        else ref.current?.measure((_x, _y, _w, _h, left, top) => pick(pageX - left, pageY - top));
      }}
      ref={ref}
      accessible={false}
      style={[{ width, height }, style]}
      testID="body-map"
    >
      <View pointerEvents="none">{art}</View>
      {SITES.map((site) => {
        const p = sitePoint(figure, site, height);
        return (
          <View
            key={site}
            pointerEvents="none"
            accessible
            accessibilityRole="button"
            accessibilityLabel={SITE_LABEL[site]}
            accessibilityHint={site === last ? 'Where your last shot went' : undefined}
            accessibilityState={{ selected: site === selected }}
            onAccessibilityTap={() => onSelect(site)}
            style={{ position: 'absolute', left: p.x - 14, top: p.y - 14, width: 28, height: 28 }}
          />
        );
      })}
    </Pressable>
  );
}

/** A small dot matching the map's, for legends. */
export function LegendDot({ kind }: { kind: 'selected' | 'last' | 'used' }) {
  if (kind === 'selected') {
    return (
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: colors.blue,
          borderWidth: 2,
          borderColor: '#FFFFFF',
          shadowColor: colors.blue,
          shadowOpacity: 0.35,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
    );
  }
  return <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: kind === 'last' ? DOT.last : DOT.used }} />;
}
