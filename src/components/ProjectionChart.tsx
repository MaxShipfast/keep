import React from 'react';
import { Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, font } from '../theme';
import { TRAINING_LEAN_CUT } from '../lib/plan';

const FAT = '#4F7FFF';
const LEAN = '#F5A93F';
const LEAN_TEXT = '#3A2408';

/**
 * Where a loss typically comes from on this medication (the trial's fat and lean-mass split), next to
 * what resistance training did to lean loss in trials (93.5% less, Sardeli 2018). The second column
 * never carries a predicted number for Keep users: it shows the trial effect as a percentage only.
 */
export function LeanColumns({ loss, lean, unit, typical, trial }: { loss: number; lean: number; unit: string; typical: string; trial: string }) {
  const W = 320;
  const H = 298;
  const base = 230;
  const colH = 164;
  const colW = 118;
  const trainedLean = Math.max(3, (lean / Math.max(loss, 1)) * colH * (1 - TRAINING_LEAN_CUT));
  const cols = [
    { x: 26, leanH: Math.max(26, (lean / Math.max(loss, 1)) * colH), fatText: `${loss - lean} ${unit} fat`, leanText: `${lean} ${unit} lean mass`, label: [typical, `${trial} trial`] },
    { x: 176, leanH: trainedLean, fatText: 'Mostly fat', leanText: '', label: ['With strength training', '6 trials, 3× a week'] },
  ];
  return (
    <View>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`Typical on ${typical.replace('Typical on ', '')}: ${loss - lean} ${unit} fat and ${lean} ${unit} lean mass. With strength training in trials: 93% less lean loss.`}>
        <Defs>
          <LinearGradient id="lcFat" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#7FA6FF" />
            <Stop offset="1" stopColor="#3D6EF7" />
          </LinearGradient>
          <LinearGradient id="lcLean" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFC56E" />
            <Stop offset="1" stopColor="#F29A2E" />
          </LinearGradient>
          {cols.map((c, i) => (
            <ClipPath key={i} id={`lcCol${i}`}>
              <Rect x={c.x} y={base - colH} width={colW} height={colH} rx={16} />
            </ClipPath>
          ))}
        </Defs>
        {cols.map((c, i) => {
          const fatH = colH - c.leanH;
          const cx = c.x + colW / 2;
          return (
            <G key={i}>
              <SvgText x={cx} y={base - colH - 38} fill={colors.text} fontSize={19} fontFamily={font.heavy} textAnchor="middle">
                {`−${loss} ${unit}`}
              </SvgText>
              {i === 1 ? (
                <G>
                  <Rect x={cx - 58} y={base - colH - 30} width={116} height={22} rx={11} fill={colors.greenSoft} />
                  <SvgText x={cx} y={base - colH - 15} fill={colors.green} fontSize={11.5} fontFamily={font.bold} textAnchor="middle">
                    93% less lean loss
                  </SvgText>
                </G>
              ) : null}
              <G clipPath={`url(#lcCol${i})`}>
                <Rect x={c.x} y={base - colH} width={colW} height={fatH} fill="url(#lcFat)" />
                <Rect x={c.x} y={base - c.leanH} width={colW} height={c.leanH} fill="url(#lcLean)" />
                <Rect x={c.x} y={base - c.leanH} width={colW} height={1.5} fill={colors.surface} />
              </G>
              <SvgText x={cx} y={base - c.leanH - fatH / 2 + 5} fill="#FFFFFF" fontSize={14.5} fontFamily={font.bold} textAnchor="middle">
                {c.fatText}
              </SvgText>
              {c.leanText ? (
                <SvgText x={cx} y={base - c.leanH / 2 + 5} fill={LEAN_TEXT} fontSize={13} fontFamily={font.bold} textAnchor="middle">
                  {c.leanText}
                </SvgText>
              ) : null}
              {c.label.map((line, li) => (
                <SvgText
                  key={li}
                  x={cx}
                  y={base + 22 + li * 17}
                  fill={li === 0 ? colors.text : colors.text3}
                  fontSize={li === 0 ? 13 : 12}
                  fontFamily={li === 0 ? font.bold : font.regular}
                  textAnchor="middle"
                >
                  {line}
                </SvgText>
              ))}
            </G>
          );
        })}
      </Svg>
      <Legend />
    </View>
  );
}

/** The paywall's compact version: one bar for the typical split, one for training in trials. */
export function LeanBars({ loss, lean, unit, typical }: { loss: number; lean: number; unit: string; typical: string }) {
  const leanFrac = lean / Math.max(loss, 1);
  const rows = [
    { label: typical, right: <Text style={{ color: colors.text2, fontSize: 14, fontFamily: font.regular }}>−{loss} {unit} total</Text>, leanFrac, fatText: `${loss - lean} ${unit} fat`, leanText: `${lean} ${unit}` },
    {
      label: 'With strength training',
      right: (
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.greenSoft }}>
          <Text style={{ color: colors.green, fontSize: 12, fontFamily: font.bold }}>93% less lean loss</Text>
        </View>
      ),
      leanFrac: Math.max(0.015, leanFrac * (1 - TRAINING_LEAN_CUT)),
      fatText: 'Mostly fat',
      leanText: '',
    },
  ];
  return (
    <View style={{ gap: 14 }}>
      {rows.map((r) => (
        <View key={r.label}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontFamily: font.bold }}>{r.label}</Text>
            {r.right}
          </View>
          <View style={{ flexDirection: 'row', height: 34, borderRadius: 10, overflow: 'hidden' }}>
            <View style={{ flex: 1 - r.leanFrac, backgroundColor: FAT, justifyContent: 'center', paddingLeft: 10 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontFamily: font.bold }} numberOfLines={1}>
                {r.fatText}
              </Text>
            </View>
            <View style={{ flex: r.leanFrac, backgroundColor: LEAN, justifyContent: 'center', alignItems: 'center' }}>
              {r.leanText ? (
                <Text style={{ color: LEAN_TEXT, fontSize: 13, fontFamily: font.bold }} numberOfLines={1}>
                  {r.leanText}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      ))}
      <Legend />
    </View>
  );
}

function Legend() {
  return (
    <View style={{ flexDirection: 'row', gap: 18, marginTop: 4 }}>
      {[
        [FAT, 'Fat'],
        [LEAN, 'Lean mass, incl. muscle'],
      ].map(([c, l]) => (
        <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: c }} />
          <Text style={{ color: colors.text2, fontSize: 14, fontFamily: font.regular }}>{l}</Text>
        </View>
      ))}
    </View>
  );
}
