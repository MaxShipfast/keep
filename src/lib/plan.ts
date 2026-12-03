import type { Profile } from '../store';
import { DAY_LABELS } from './dates';

/**
 * The numbers behind the plan, from the quiz answers. Sources (checked 2026-09-29):
 * - 2025 joint GLP-1 nutrition advisory (ACLM, ASN, OMA, TOS): protein 1.2 to 1.6 g/kg while losing
 *   weight, on adjusted body weight with obesity; calorie floors of 1,200 (women) and 1,800 (men).
 * - Mifflin-St Jeor for resting energy, times an activity factor, minus 500 kcal for about 1 lb a week.
 * - Lean share of weight lost: SURMOUNT-1 DXA substudy about 25% (tirzepatide); STEP 1 38% (semaglutide).
 * - Sardeli 2018: resistance training cut diet-induced lean-mass loss by 93.5% (6 trials, 3 times a week).
 */

export const AGE_BANDS = ['18–29', '30–39', '40–49', '50–59', '60+'] as const;
export type AgeBand = (typeof AGE_BANDS)[number];
const AGE_MID: Record<AgeBand, number> = { '18–29': 24, '30–39': 35, '40–49': 45, '50–59': 55, '60+': 65 };

export const TRAIN_OPTIONS = ['Not currently', '1-2 times a week', '3+ times a week'] as const;

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

export type PlanInput = Pick<Profile, 'weightLb' | 'heightIn' | 'sex' | 'ageBand' | 'train'>;

export function kg(lb: number): number {
  return lb * KG_PER_LB;
}

export function lb(kgs: number): number {
  return kgs / KG_PER_LB;
}

/** Devine ideal body weight in kg; the midpoint of the two formulas when sex isn't given. */
export function idealKg(heightIn: number, sex: Profile['sex']): number {
  const base = sex === 'male' ? 50 : sex === 'female' ? 45.5 : 47.75;
  return Math.max(40, base + 2.3 * (heightIn - 60));
}

export function bmi(weightLb: number, heightIn: number): number {
  return (703 * weightLb) / (heightIn * heightIn);
}

/** The weight protein is set from: actual weight, or adjusted weight (ideal + 40% of the excess) at BMI 30+. */
export function proteinBasis(p: PlanInput): { kg: number; adjusted: boolean } {
  const actual = kg(p.weightLb);
  if (!p.heightIn || bmi(p.weightLb, p.heightIn) < 30) return { kg: actual, adjusted: false };
  const ideal = idealKg(p.heightIn, p.sex);
  return { kg: ideal + 0.4 * (actual - ideal), adjusted: true };
}

/** Grams per kg by training: more lifting, more protein, within the advisory's 1.2 to 1.6 range. */
export function gramsPerKg(train: string): number {
  if (train === '3+ times a week') return 1.6;
  if (train === '1-2 times a week') return 1.5;
  return 1.4;
}

/**
 * The daily protein floor in grams. Profiles from before the height question keep the original
 * 1.4 g per kg of body weight, so nobody's number jumps after an update.
 */
export function proteinFloor(p: PlanInput): number {
  if (!p.heightIn) return Math.round((kg(p.weightLb) * 1.4) / 2) * 2;
  return Math.round(gramsPerKg(p.train) * proteinBasis(p).kg);
}

function activityFactor(train: string): number {
  if (train === '3+ times a week') return 1.55;
  if (train === '1-2 times a week') return 1.375;
  return 1.2;
}

const round50 = (n: number) => Math.round(n / 50) * 50;

/** Calories burned in a day (Mifflin-St Jeor times activity), to the nearest 50; null without height or age. */
export function burnKcal(p: PlanInput): number | null {
  if (!p.heightIn || !p.ageBand) return null;
  const sexTerm = p.sex === 'male' ? 5 : p.sex === 'female' ? -161 : -78;
  const rest = 10 * kg(p.weightLb) + 6.25 * p.heightIn * CM_PER_IN - 5 * AGE_MID[p.ageBand as AgeBand] + sexTerm;
  return round50(rest * activityFactor(p.train));
}

/** The advisory's lowest daily intake while losing weight. */
export function calorieFloor(sex: Profile['sex']): number {
  return sex === 'male' ? 1800 : sex === 'female' ? 1200 : 1500;
}

/** Daily calories: 500 under what you burn, never below the advisory floor. */
export function calorieTarget(p: PlanInput): number | null {
  const burn = burnKcal(p);
  if (burn === null) return null;
  return Math.max(calorieFloor(p.sex), burn - 500);
}

/** The day's calorie target: a 500 kcal gap while losing, or what you burn when holding steady (maintenance). */
export function dailyCalories(p: PlanInput, maintaining: boolean): number | null {
  return maintaining ? burnKcal(p) : calorieTarget(p);
}

/** Expected loss per week from the calorie gap (3,500 kcal a pound), to the nearest half pound. */
export function weeklyLossLb(p: PlanInput): number | null {
  const burn = burnKcal(p);
  const target = calorieTarget(p);
  if (burn === null || target === null) return null;
  return Math.round(((burn - target) * 7) / 3500 / 0.5) * 0.5;
}

export function perMeal(floor: number): number {
  return Math.round(floor / 3);
}

/** Portion size on the two low-appetite days, split over 4 smaller meals. */
export function smallMeal(floor: number): number {
  return Math.round(floor / 4);
}

export type Drug = 'tirzepatide' | 'semaglutide' | 'orforglipron' | 'other';

const DRUG: Record<string, Drug> = {
  Zepbound: 'tirzepatide',
  Mounjaro: 'tirzepatide',
  Wegovy: 'semaglutide',
  Ozempic: 'semaglutide',
  'Wegovy pill': 'semaglutide',
  Foundayo: 'orforglipron',
};

export function drugOf(med: string): Drug {
  return DRUG[med] ?? 'other';
}

/** Lean share of weight lost, from the trial that measured it for this drug (STEP 1 when none did). */
export function leanShare(med: string): { share: number; trial: string; phrase: string; drugWord: string | null } {
  const drug = drugOf(med);
  if (drug === 'tirzepatide') return { share: 0.25, trial: 'SURMOUNT-1', phrase: 'about 1 in every 4 lb', drugWord: 'tirzepatide' };
  if (drug === 'semaglutide') return { share: 0.38, trial: 'STEP 1', phrase: 'nearly 2 in every 5 lb', drugWord: 'semaglutide' };
  return { share: 0.38, trial: 'STEP 1', phrase: 'nearly 2 in every 5 lb', drugWord: null };
}

/** Of the loss from now to the goal, the typical fat and lean-mass split for this medication. */
export function lossSplit(weightLb: number, goalLb: number, med: string): { loss: number; lean: number; fat: number } {
  const loss = Math.max(0, Math.round(weightLb - goalLb));
  const lean = Math.round(loss * leanShare(med).share);
  return { loss, lean, fat: loss - lean };
}

/** Resistance training's effect on diet-induced lean loss in trials (Sardeli 2018): 93.5% less. */
export const TRAINING_LEAN_CUT = 0.935;

/**
 * A sensible default goal (about 17.5% down) and the slider's range: a healthy BMI floor to 5 lb down.
 * `room` is false when today's weight is already within 5 lb of that floor: there's nothing to lose,
 * so the goal is today's weight and the plan holds it.
 */
export function goalRange(weightLb: number, heightIn: number | null): { min: number; max: number; start: number; room: boolean } {
  const byBmi = heightIn ? (18.5 * heightIn * heightIn) / 703 : 0;
  const min = Math.ceil(Math.max(weightLb * 0.55, byBmi) / 5) * 5;
  const max = Math.floor((weightLb - 5) / 5) * 5;
  if (max < min) return { min: weightLb, max: weightLb, start: weightLb, room: false };
  const start = Math.min(max, Math.max(min, Math.round((weightLb * 0.825) / 5) * 5));
  return { min, max, start, room: true };
}

/** At or under the goal weight: calories match what you burn instead of a 500 kcal gap. */
export function holdingWeight(p: Pick<Profile, 'weightLb' | 'goalLb'>): boolean {
  return p.goalLb !== null && p.weightLb <= p.goalLb;
}

/** "Thu + Fri": the shot day and the day after, when appetite dips most. */
export function lowAppetiteDays(shotDay: number): string {
  return `${DAY_LABELS[shotDay]} + ${DAY_LABELS[(shotDay + 1) % 7]}`;
}

/** "5 ft 6 in" or "168 cm". */
export function heightText(heightIn: number, unit: Profile['unit']): string {
  if (unit === 'kg') return `${Math.round(heightIn * CM_PER_IN)} cm`;
  const total = Math.round(heightIn);
  return `${Math.floor(total / 12)} ft ${total % 12} in`;
}

/** The quiz's "hardest so far" answers, with the short name the plan uses for each. */
export const HARDEST: Array<[string, string]> = [
  ['Eating enough protein', 'protein'],
  ['Nausea or an upset stomach', 'nausea'],
  ['Constipation', 'constipation'],
  ['Feeling tired or weak', 'tiredness'],
  ['Hunger coming back before my next dose', 'hunger before your next dose'],
  ['Worried about losing muscle', 'muscle'],
  ["Nothing yet, I'm just starting", ''],
];

/** "nausea and protein" from the picks, for the plan summary; null when nothing was picked. */
export function helpFor(hardest: string[]): string | null {
  const words = HARDEST.filter(([label, word]) => word && hardest.includes(label)).map(([, word]) => word);
  if (words.length === 0) return null;
  if (words.length === 1) return words[0];
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
