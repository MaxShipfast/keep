import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Polygon, Polyline, Stop } from 'react-native-svg';
import { Icon, type IconName } from '../components/Icon';
import { Art, type ArtName } from '../components/Art';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font, gradients } from '../theme';
import { Screen, GButton, GhostButton, Eyebrow, H1, Lede, Card, BackButton } from '../components/ui';
import { FadeSlideIn, useCountUp } from '../components/anim';
import { KeepLogo } from '../components/Logo';
import { PillIcon, SyringeIcon } from '../components/MedIcons';
import { LeanColumns } from '../components/ProjectionChart';
import { floorG, useStore, type Profile } from '../store';
import { DAY_FULL } from '../lib/dates';
import { formatDose, pillHasWait } from '../lib/meds';
import {
  dailyCalories,
  HARDEST,
  holdingWeight,
  leanShare,
  lossSplit,
  perMeal,
  smallMeal,
  weeklyLossLb,
  lb,
} from '../lib/plan';
import { weightAmount } from '../lib/units';
import { clockLabel } from './QuizScreens';
import { syncEnabled } from '../lib/sync';
import { SourcesLink } from '../components/SourcesLink';
import type { RootStackParamList } from '../nav';

type P<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

/* ---------- Welcome: four slides ---------- */

const SLIDE_W = Dimensions.get('window').width - 48;

function StatRingSlide({ height }: { height: number }) {
  return (
    <View style={{ width: SLIDE_W, height, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 220, height: 220, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={220} height={220} style={StyleSheet.absoluteFill}>
          <Defs>
            <SvgGradient id="wg" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={gradients.ring[0]} />
              <Stop offset="1" stopColor={gradients.ring[1]} />
            </SvgGradient>
          </Defs>
          <Circle cx={110} cy={110} r={101} stroke={colors.track} strokeWidth={10} fill="none" />
          <Circle
            cx={110}
            cy={110}
            r={101}
            stroke="url(#wg)"
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray="635"
            strokeDashoffset="394"
            fill="none"
            transform="rotate(-90 110 110)"
          />
        </Svg>
        <Text style={{ color: colors.text, fontSize: 44, fontFamily: font.heavy, letterSpacing: -1 }}>38%</Text>
        <Text style={{ color: colors.text2, fontSize: 13.5, fontFamily: font.semibold, textAlign: 'center', marginTop: 3 }}>
          of weight lost in a major{'\n'}GLP-1 trial was lean mass
        </Text>
      </View>
      <Text style={s.slideTitle}>
        The scale says you're losing. <Text style={{ color: colors.blue }}>Losing what?</Text>
      </Text>
      <Text style={s.slideSub}>Keep helps you protect muscle while you lose weight on Zepbound, Ozempic, Wegovy or the new GLP-1 pills.</Text>
    </View>
  );
}

function VisualSlide({
  height,
  visual,
  title,
  accent,
  tint,
  sub,
}: {
  height: number;
  visual: React.ReactNode;
  title: string;
  accent: string;
  tint: string;
  sub: string;
}) {
  return (
    <View style={{ width: SLIDE_W, height, alignItems: 'center', justifyContent: 'center' }}>
      {visual}
      <Text style={s.slideTitle}>
        {title} <Text style={{ color: tint }}>{accent}</Text>
      </Text>
      <Text style={s.slideSub}>{sub}</Text>
    </View>
  );
}

/** Slide 2: the plan fits a weekly shot or a daily pill. */
function PlanPreview() {
  const rows: Array<[React.ReactNode, string, string]> = [
    [<SyringeIcon key="s" size={18} />, 'Shot day · Thursday', 'Lighter meals Thursday and Friday'],
    [<PillIcon key="p" size={18} />, 'Morning pill · 7:00', 'We time the 30-minute wait for you'],
    [
      <Text key="r" style={s.miniRing}>
        108
      </Text>,
      '108 g protein a day',
      '36 g a meal, gentler picks on queasy days',
    ],
    [<Icon key="d" name="document-text-outline" size={18} color={colors.blueText} />, 'Doctor visit report', 'Doses, weight and side effects on one page'],
  ];
  return (
    <View style={[s.previewCard, { width: 280, paddingVertical: 4 }]}>
      {rows.map(([icon, title, sub], i) => (
        <View key={title} style={[s.planRow, i > 0 && s.sep]}>
          <View style={s.planIcon}>{icon}</View>
          <View style={{ flex: 1 }}>
            <Text style={s.planTitle}>{title}</Text>
            <Text style={s.planSub}>{sub}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Slide 3: a real scan result, the meal photo with the numbers Keep returns for it. */
function ScanPreview() {
  return (
    <View style={{ width: 260, height: 232 }}>
      <Image source={require('../../assets/meal-poke.jpg')} style={s.previewPhoto} />
      <View style={[s.previewCard, { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12 }]}>
        <Text style={{ color: colors.text, fontSize: 15, fontFamily: font.bold }}>Salmon poke bowl</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          {[
            ['32g', 'Protein', colors.blue],
            ['540', 'Calories', colors.text],
            ['58g', 'Carbs', colors.text],
          ].map(([v, k, c]) => (
            <View key={k} style={s.previewMacro}>
              <Text style={{ color: c, fontSize: 17, fontFamily: font.heavy }}>{v}</Text>
              <Text style={{ color: colors.text2, fontSize: 11.5, fontFamily: font.semibold }}>{k}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Slide 4: what the monthly muscle check shows. Illustrative numbers. */
function CheckPreview() {
  const bars = [13, 14, 14, 16];
  const months = ['Jun', 'Jul', 'Aug', 'Sep'];
  const ys = [8, 14, 24, 31];
  return (
    <View style={[s.previewCard, { width: 280, padding: 14 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.text, fontSize: 14.5, fontFamily: font.bold }}>Muscle check</Text>
        <Text style={{ color: colors.text3, fontSize: 12.5, fontFamily: font.semibold }}>4 months</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <Text style={{ color: colors.text2, fontSize: 12.5, fontFamily: font.semibold }}>Chair stands in 30 seconds</Text>
        <Text style={{ color: colors.green, fontSize: 13, fontFamily: font.heavy }}>13 → 16</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 64, marginTop: 8 }}>
        {bars.map((b, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 3 }}>
            <Text style={{ color: colors.blueText, fontSize: 11, fontFamily: font.bold }}>{b}</Text>
            <View style={{ width: 26, height: (b - 10) * 8, borderRadius: 6, backgroundColor: i === bars.length - 1 ? colors.blueSoft : colors.surface2 }} />
          </View>
        ))}
      </View>
      <View style={[s.sep, { marginTop: 10, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between' }]}>
        <Text style={{ color: colors.text2, fontSize: 12.5, fontFamily: font.semibold }}>Weight</Text>
        <Text style={{ color: colors.flameDeep, fontSize: 13, fontFamily: font.heavy }}>−14 lb</Text>
      </View>
      <Svg width={252} height={40} style={{ marginTop: 4 }}>
        <Polygon points="10,8 90,14 170,24 242,31 242,40 10,40" fill={colors.flameSoft} />
        <Polyline points="10,8 90,14 170,24 242,31" fill="none" stroke={colors.flame} strokeWidth={2} />
        {[10, 90, 170, 242].map((x, i) => (
          <Circle key={i} cx={x} cy={ys[i]} r={3} fill={colors.flame} />
        ))}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 }}>
        {months.map((m) => (
          <Text key={m} style={{ color: colors.text3, fontSize: 11, fontFamily: font.regular }}>
            {m}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function WelcomeScreen({ navigation }: P<'Welcome'>) {
  const [page, setPage] = useState(0);
  const [slideH, setSlideH] = useState(0);
  const slides = [0, 1, 2, 3];
  return (
    <Screen>
      <FadeSlideIn>
        <KeepLogo height={30} fontSize={24} style={s.logo} />
      </FadeSlideIn>
      <FadeSlideIn delay={120} style={{ flex: 1 }}>
        <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setSlideH(e.nativeEvent.layout.height)}>
          {slideH > 0 ? (
            <FlatList
              data={slides}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(i) => String(i)}
              onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / SLIDE_W))}
              scrollEventThrottle={64}
              renderItem={({ item }) =>
                item === 0 ? (
                  <StatRingSlide height={slideH} />
                ) : item === 1 ? (
                  <VisualSlide
                    height={slideH}
                    visual={<PlanPreview />}
                    title="A plan built around"
                    accent="your shot or pill."
                    tint={colors.blue}
                    sub="Protein targets, shot days and pill mornings, plus gentler meals on the days side effects hit."
                  />
                ) : item === 2 ? (
                  <VisualSlide
                    height={slideH}
                    visual={<ScanPreview />}
                    title="Snap your meal."
                    accent="See the protein."
                    tint={colors.blue}
                    sub="AI counts protein, calories and carbs in seconds. Fix anything in a tap and save it for next time."
                  />
                ) : (
                  <VisualSlide
                    height={slideH}
                    visual={<CheckPreview />}
                    title="Lose the weight."
                    accent="Keep the strength."
                    tint={colors.flame}
                    sub="A 20-minute strength plan and a monthly muscle check show what you kept, not just what you lost."
                  />
                )
              }
            />
          ) : null}
        </View>
      </FadeSlideIn>
      <View style={{ flexDirection: 'row', gap: 7, alignSelf: 'center', marginBottom: 20 }} accessible accessibilityLabel={`Slide ${page + 1} of 4`}>
        {slides.map((i) => (
          <View key={i} style={{ width: i === page ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === page ? colors.blue : colors.track }} />
        ))}
      </View>
      <FadeSlideIn delay={240}>
        <GButton title="Get started" onPress={() => navigation.navigate('QuizMed')} />
        {/* No accounts exist while cloud backup is switched off, so there is nothing to sign in to. */}
        {syncEnabled ? (
          <GhostButton title="I already have an account" onPress={() => navigation.navigate('SignIn', { source: 'welcome', mode: 'login' })} />
        ) : null}
      </FadeSlideIn>
    </Screen>
  );
}

/* ---------- Building your plan ---------- */

function commas(n: number): string {
  return n.toLocaleString('en-US');
}

/**
 * What the Computing screen works through. Steps only, never numbers: the plan stays a reveal, so
 * the account step that follows is what opens it.
 */
export function analysisSteps(p: Profile): string[] {
  const picked = HARDEST.filter(([label, word]) => word && p.hardest.includes(label)).map(([, word]) => word);
  const last =
    picked.length > 1 ? 'Adding help for what you find hardest' : (picked.length === 1 && HELP_STEP[picked[0]]) || 'Adding help for low-appetite days';
  return [
    // App Review 1.4.2: no step reads as working something out from the medication.
    p.medForm === 'pill' ? 'Planning around your daily pill' : 'Planning around your shot day',
    'Analyzing your body and goal',
    'Setting your daily protein goal',
    'Setting your daily calories',
    'Planning your strength training',
    last,
  ];
}

/** The last analysis step, by what someone said is hardest (HARDEST's short words). */
const HELP_STEP: Record<string, string> = {
  protein: 'Adding easy ways to reach your protein',
  nausea: 'Adding help for queasy days',
  constipation: 'Adding help for slow days',
  tiredness: 'Adding help for tired days',
  'hunger before your next dose': 'Adding help for hunger before your next dose',
  muscle: 'Adding your monthly muscle check',
};

export function ComputingScreen({ navigation }: P<'Computing'>) {
  const profile = useStore((st) => st.profile);
  const steps = analysisSteps(profile);
  const [done, setDone] = useState(0);
  // One timer per step. Navigation happens here, never inside a state updater: React may run
  // updaters during render, and navigating from there triggers "Cannot update a component".
  useEffect(() => {
    const t = setTimeout(
      () => {
        if (done >= steps.length) navigation.replace(syncEnabled ? 'SavePlan' : 'Reveal');
        else setDone(done + 1);
      },
      done >= steps.length ? 700 : 650
    );
    return () => clearTimeout(t);
  }, [done, steps.length, navigation]);

  return (
    <Screen style={{ justifyContent: 'center' }}>
      <View style={s.calcIcon}>
        <Art name="magnifier" size={50} />
      </View>
      <Text style={s.calcTitle}>Analyzing your answers</Text>
      <Text style={s.calcSub}>Building your plan from the 2025 GLP-1 nutrition guidance</Text>
      <Card style={{ marginTop: 22, paddingVertical: 4 }}>
        {steps.map((k, i) => {
          const state = i < done ? 'done' : i === done ? 'now' : 'todo';
          return (
            <View key={k} style={[s.calcRow, i > 0 && s.sep]}>
              <View
                style={[
                  s.calcMark,
                  state === 'done' && { backgroundColor: colors.greenSoft, borderWidth: 0 },
                  state === 'now' && { borderWidth: 0 },
                ]}
              >
                {state === 'done' ? <Icon name="checkmark" size={14} color={colors.green} /> : null}
                {state === 'now' ? <ActivityIndicator size="small" color={colors.blue} /> : null}
              </View>
              <Text style={[s.calcKey, state === 'todo' && { color: colors.text3 }]}>{k}</Text>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

/* ---------- Reveal ---------- */

/** "gentle protein on queasy days, a protein-first breakfast and a monthly muscle check" */
function helpLine(hardest: string[]): string {
  const map: Array<[string, string]> = [
    ['Nausea or an upset stomach', 'gentle protein on queasy days'],
    ['Eating enough protein', 'a protein-first breakfast'],
    ['Constipation', 'fibre and fluid tips on slow days'],
    ['Feeling tired or weak', 'shorter strength sessions on tired days'],
    ['Hunger coming back before my next dose', 'filling, high-protein snacks'],
    ['Worried about losing muscle', 'a monthly muscle check'],
  ];
  const parts = map.filter(([k]) => hardest.includes(k)).map(([, v]) => v);
  if (!parts.includes('a monthly muscle check')) parts.push('a monthly muscle check');
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export function RevealScreen({ navigation }: P<'Reveal'>) {
  const profile = useStore((st) => st.profile);
  const plan = useStore((st) => st.strengthPlan);
  const floor = floorG(profile);
  const shownFloor = useCountUp(floor);
  // Already at (or under) the goal: hold the weight rather than plan a loss.
  const holding = holdingWeight(profile);
  const cal = dailyCalories(profile, holding);
  const perWeek = weeklyLossLb(profile);
  const unit = profile.unit;
  const pill = profile.medForm === 'pill';
  const medLine = [
    `${profile.med}${profile.doseMg !== null ? ` ${formatDose(profile.doseMg)}` : ''}`,
    pill ? (profile.pillTime ? `${clockLabel(profile.pillTime)} each morning` : 'daily pill') : `${DAY_FULL[profile.shotDay]} shots`,
    profile.goalLb === null
      ? null
      : holding
        ? `holding ${weightAmount(profile.weightLb, unit)} ${unit}`
        : `${weightAmount(profile.weightLb, unit)} → ${weightAmount(profile.goalLb, unit)} ${unit}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const tiles: Array<[ArtName, string, string]> = [];
  if (cal !== null)
    tiles.push(['lightning', `${commas(cal)} cal`, holding ? 'a day, to hold your weight' : `a day, for about ${perWeek === 0.5 ? '½' : (perWeek ?? 1)} lb a week at first`]);
  tiles.push(['drumstick', `${perMeal(floor)} g`, 'protein per meal, 3 meals']);
  tiles.push(['biceps', '3 × 20 min', `strength ${plan.where === 'gym' ? 'at the gym' : 'at home'}, starts this week`]);
  if (pill && pillHasWait(profile.med)) tiles.push(['timer', '30 min', 'after your pill, then a protein-first breakfast']);
  else if (pill) tiles.push(['alarm', profile.pillTime ? clockLabel(profile.pillTime) : 'Daily', 'pill reminder each morning']);
  else
    tiles.push([
      'salad',
      `${smallMeal(floor)} g × 4`,
      `smaller meals on ${DAY_FULL[profile.shotDay]} and ${DAY_FULL[(profile.shotDay + 1) % 7]}`,
    ]);

  return (
    <Screen scroll>
      <Eyebrow>Built for you</Eyebrow>
      <H1>Your muscle-protection plan</H1>
      <Text style={s.medLine}>{medLine}</Text>
      <FadeSlideIn delay={80}>
        <Card style={{ marginTop: 18, paddingVertical: 18 }}>
          <Text style={s.cardKicker}>Daily protein goal</Text>
          <Text style={s.floorBig} testID="reveal-floor">
            {shownFloor}
            <Text style={s.floorG}>g</Text>
            <Text style={s.floorDay}> a day</Text>
          </Text>
          <Text style={s.floorNote}>
            {profile.heightIn ? 'Set from your weight, height and training' : 'Set from your weight and training'}
          </Text>
        </Card>
      </FadeSlideIn>
      <FadeSlideIn delay={220}>
        <View style={s.grid}>
          {tiles.map(([icon, big, sub]) => (
            <View key={big} style={s.tile}>
              <Art name={icon} size={34} />
              <Text style={s.tileBig}>{big}</Text>
              <Text style={s.tileSub}>{sub}</Text>
            </View>
          ))}
        </View>
      </FadeSlideIn>
      <FadeSlideIn delay={360}>
        <View style={s.help}>
          <Icon name="sparkles-outline" size={19} color={colors.blueText} style={{ marginTop: 1 }} />
          <Text style={s.helpText}>
            <Text style={{ fontFamily: font.bold, color: colors.text }}>Help for what you picked: </Text>
            {helpLine(profile.hardest)}.
          </Text>
        </View>
        <Text style={s.disclaimer}>Estimates from the Mifflin-St Jeor equation and the 2025 GLP-1 nutrition advisory. Not medical advice.</Text>
        <SourcesLink topic="protein" style={{ alignSelf: 'center', marginTop: 4 }} />
        <GButton title="See how to keep it" onPress={() => navigation.navigate('Projection')} style={{ marginTop: 20 }} />
      </FadeSlideIn>
    </Screen>
  );
}

/* ---------- Projection ---------- */

export function ProjectionScreen({ navigation }: P<'Projection'>) {
  const profile = useStore((st) => st.profile);
  const unit = profile.unit;
  const floor = floorG(profile);
  // Without a goal (older profiles), show the typical 12-week loss of about 8% of body weight.
  const goal = profile.goalLb ?? Math.round(profile.weightLb * 0.92);
  const split = lossSplit(profile.weightLb, goal, profile.med);
  const lean = leanShare(profile.med);
  const show = (v: number) => Math.max(1, weightAmount(v, unit));
  const onMed = lean.drugWord ? profile.med : 'a GLP-1';
  const ratio = lean.share === 0.25 ? 'about 1 in 4' : 'nearly 2 in 5';
  // Already at a healthy weight: there's no loss to chart, so the screen is about keeping muscle.
  const holding = holdingWeight(profile);
  // Next: the optional strength baseline, which then leads on to the paywall (or home for subscribers).
  const onContinue = () => navigation.navigate('CheckIntro', { from: 'onboarding' });

  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} />
      <Eyebrow style={{ marginTop: 14 }}>{holding ? 'Holding your weight' : `Your ${show(split.loss)} ${unit} goal`}</Eyebrow>
      <H1>{holding ? 'Keep the muscle you have.' : 'Lose the fat. Keep the muscle.'}</H1>
      <Lede>
        {holding
          ? "GLP-1s cut your appetite, so it's easy to eat too little protein and lose muscle without meaning to. Your protein goal and 3 short strength sessions a week help protect what you have."
          : `On ${onMed}, ${ratio} ${unit} lost is lean mass. For your goal, that's ${show(split.lean)} ${unit}. Strength training and protein change that math.`}
      </Lede>
      {holding ? null : (
        <FadeSlideIn delay={100}>
          <Card style={{ marginTop: 20, paddingHorizontal: 12, paddingTop: 16 }}>
            <Text style={s.chartTitle}>
              Where your {show(split.loss)} {unit} could come from
            </Text>
            <LeanColumns loss={show(split.loss)} lean={show(split.lean)} unit={unit} typical={`Typical on ${onMed}`} trial={lean.trial} />
          </Card>
        </FadeSlideIn>
      )}
      <FadeSlideIn delay={260}>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Card style={{ flex: 1, padding: 14 }}>
            <Text style={[s.statBig, { color: colors.flameDeep }]}>88%</Text>
            <Text style={s.statSub}>of GLP-1 users in a 2026 study ate under 0.9 g of protein per kg a day</Text>
          </Card>
          <Card style={{ flex: 1, padding: 14 }}>
            <Text style={[s.statBig, { color: colors.blue }]}>{floor} g</Text>
            <Text style={s.statSub}>your daily protein goal, set from your weight, height and training</Text>
          </Card>
        </View>
        {holding ? (
          <Text style={s.disclaimer}>Source: San Raffaele Hospital, European Congress on Obesity 2026 (conference abstract). Averages, not a prediction for you.</Text>
        ) : (
          <Text style={s.disclaimer}>
            Sources: {lean.trial === 'SURMOUNT-1' ? 'SURMOUNT-1 body-composition substudy (tirzepatide)' : 'STEP 1 trial (semaglutide)'}. Sardeli 2018: 6
            trials in older adults with obesity (average age over 57), lifting 3 times a week while dieting. San Raffaele Hospital, European Congress on
            Obesity 2026 (conference abstract).
            Averages, not a prediction for you.
          </Text>
        )}
        <SourcesLink topic={holding ? 'protein' : 'lean-mass'} style={{ alignSelf: 'center', marginTop: 4 }} />
        <GButton title="Protect my muscle" onPress={onContinue} style={{ marginTop: 18 }} />
      </FadeSlideIn>
    </Screen>
  );
}

const s = StyleSheet.create({
  logo: { alignSelf: 'center', marginTop: 8 },
  slideTitle: {
    color: colors.text,
    fontSize: 29,
    fontFamily: font.heavy,
    letterSpacing: -0.7,
    lineHeight: 35,
    textAlign: 'center',
    marginTop: 30,
    paddingHorizontal: 8,
  },
  slideSub: {
    color: colors.text2,
    fontSize: 16,
    fontFamily: font.regular,
    lineHeight: 24,
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 12,
  },
  previewCard: { borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong },
  previewPhoto: { position: 'absolute', left: 20, top: 0, width: 220, height: 170, borderRadius: 24 },
  previewMacro: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 10, backgroundColor: colors.surface2 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
  planIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  planTitle: { color: colors.text, fontSize: 14.5, fontFamily: font.bold },
  planSub: { color: colors.text2, fontSize: 12.5, fontFamily: font.regular, marginTop: 1, lineHeight: 17 },
  miniRing: { color: colors.blueText, fontSize: 12, fontFamily: font.heavy },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  calcIcon: {
    alignSelf: 'center',
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 5,
    borderColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcTitle: { color: colors.text, fontSize: 24, fontFamily: font.heavy, textAlign: 'center', marginTop: 18 },
  calcSub: { color: colors.text2, fontSize: 15, fontFamily: font.regular, textAlign: 'center', lineHeight: 21, marginTop: 8, paddingHorizontal: 12 },
  calcRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  calcMark: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  calcKey: { flex: 1, color: colors.text, fontSize: 14.5, fontFamily: font.semibold },
  medLine: { color: colors.text2, fontSize: 14.5, fontFamily: font.regular, marginTop: 6 },
  cardKicker: { color: colors.text2, fontSize: 14, fontFamily: font.semibold },
  floorBig: { color: colors.blue, fontSize: 64, lineHeight: 72, fontFamily: font.heavy, letterSpacing: -2, marginTop: 6 },
  floorG: { fontSize: 26, letterSpacing: 0 },
  floorDay: { color: colors.text2, fontSize: 17, fontFamily: font.semibold, letterSpacing: 0 },
  floorNote: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  tile: { flexGrow: 1, flexBasis: '46%', padding: 14, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  tileBig: { color: colors.text, fontSize: 20, fontFamily: font.heavy, letterSpacing: -0.4, marginTop: 10 },
  tileSub: { color: colors.text2, fontSize: 13, fontFamily: font.regular, lineHeight: 18, marginTop: 2 },
  help: { flexDirection: 'row', gap: 10, marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft },
  helpText: { flex: 1, color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20 },
  disclaimer: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 17, marginTop: 12, textAlign: 'center' },
  chartTitle: { color: colors.text, fontSize: 16, fontFamily: font.bold, paddingHorizontal: 6 },
  statBig: { fontSize: 26, fontFamily: font.heavy, letterSpacing: -0.6 },
  statSub: { color: colors.text2, fontSize: 13, fontFamily: font.regular, lineHeight: 18, marginTop: 4 },
});
