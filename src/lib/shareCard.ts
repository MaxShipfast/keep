import type { Profile, WeighIn, Meal } from '../store';
import type { MuscleCheck } from './muscleCheck';
import { dateKey } from './dates';
import { proteinFloor } from './plan';
import { sortedChecks, strengthTrend } from './muscleCheck';

/** The numbers on the shareable progress card. Weight only ever shows as a loss; no photos. */
export type ShareStats = {
  month: number;
  /** Weight lost, as a positive number; null with fewer than two weigh-ins or no loss. */
  lostLb: number | null;
  lostPct: number | null;
  strength: 'up' | 'holding' | null;
  floor: { hit: number; of: number };
  sessionsPerWeek: number;
  chair: { from: number; to: number } | null;
};

const DAY_MS = 24 * 3600 * 1000;

export type ShareInput = {
  profile: Profile;
  weighIns: WeighIn[];
  mealsByDate: Record<string, Meal[]>;
  liftDates: Record<string, true>;
  muscleChecks: MuscleCheck[];
};

export function shareStats(input: ShareInput, now: Date = new Date()): ShareStats {
  const starts = [
    ...input.weighIns.map((w) => w.at),
    ...input.muscleChecks.map((c) => c.at),
    ...Object.values(input.mealsByDate).flatMap((ms) => ms.map((m) => m.at)),
  ];
  const start = starts.length ? Math.min(...starts) : now.getTime();
  const daysIn = Math.max(1, Math.floor((now.getTime() - start) / DAY_MS) + 1);
  const month = Math.max(1, Math.floor((now.getTime() - start) / (30.44 * DAY_MS)) + 1);

  const w = [...input.weighIns].sort((a, b) => a.at - b.at);
  const lost = w.length >= 2 ? w[0].weightLb - w[w.length - 1].weightLb : 0;
  const lostLb = lost > 0 ? Math.round(lost * 10) / 10 : null;
  const lostPct = lostLb !== null ? Math.round((lost / w[0].weightLb) * 100) : null;

  const checks = sortedChecks(input.muscleChecks);
  const trend = checks.length >= 2 ? strengthTrend(checks[0], checks[checks.length - 1]) : null;

  const floorG = proteinFloor(input.profile);
  const window = Math.min(30, daysIn);
  let hit = 0;
  for (let i = 0; i < window; i++) {
    const key = dateKey(new Date(now.getTime() - i * DAY_MS));
    const grams = (input.mealsByDate[key] ?? []).reduce((s, m) => s + m.proteinG, 0);
    if (grams >= floorG) hit++;
  }

  const liftWindow = Math.min(28, daysIn);
  let lifts = 0;
  for (let i = 0; i < liftWindow; i++) if (input.liftDates[dateKey(new Date(now.getTime() - i * DAY_MS))]) lifts++;
  const sessionsPerWeek = Math.round(lifts / Math.max(1, liftWindow / 7));

  return {
    month,
    lostLb,
    lostPct,
    strength: trend === 'up' ? 'up' : trend === 'steady' ? 'holding' : null,
    floor: { hit, of: window },
    sessionsPerWeek,
    chair: checks.length >= 2 ? { from: checks[0].chairStands, to: checks[checks.length - 1].chairStands } : null,
  };
}

export type WeightShow = 'percent' | 'amount' | 'hide';

/** The card's big line, e.g. "−11% body weight, with strength going up". */
export function shareHeadline(s: ShareStats, show: WeightShow, unit: Profile['unit']): string {
  const strength = s.strength === 'up' ? 'strength going up' : s.strength === 'holding' ? 'strength holding' : null;
  let weight: string | null = null;
  if (show === 'percent' && s.lostPct !== null && s.lostPct >= 1) weight = `−${s.lostPct}% body weight`;
  if (show === 'amount' && s.lostLb !== null) weight = `−${unit === 'kg' ? Math.round(s.lostLb * 0.45359237) : Math.round(s.lostLb)} ${unit}`;
  if (weight && strength) return `${weight}, with ${strength}`;
  if (weight) return weight;
  if (strength) return strength.charAt(0).toUpperCase() + strength.slice(1);
  return 'Showing up for my muscle';
}
