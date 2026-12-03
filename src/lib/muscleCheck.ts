/**
 * The monthly muscle check: a 30-second chair stand, push-ups in a row and (optionally) the waist.
 * The first one is the baseline; every 4 weeks after that it is repeated and charted against weight.
 */

export type PushupStyle = 'knees' | 'toes';

export type MuscleCheck = {
  id: string;
  at: number;
  /** Full stands in 30 seconds. */
  chairStands: number;
  /** Push-ups in a row with good form; null when skipped. */
  pushups: number | null;
  pushupStyle: PushupStyle | null;
  /** Waist at the belly button, in inches (shown in cm for kg users); null when skipped. */
  waistIn: number | null;
};

export const CHECK_EVERY_DAYS = 28;
export const CHAIR_TEST_SECONDS = 30;

const DAY_MS = 24 * 3600 * 1000;

function startOfDay(at: number | Date): Date {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function sortedChecks(checks: MuscleCheck[]): MuscleCheck[] {
  return [...checks].sort((a, b) => a.at - b.at);
}

/** The day the next check is due: 4 weeks after the latest one. Null before a baseline. */
export function nextCheckDate(checks: MuscleCheck[]): Date | null {
  const last = sortedChecks(checks).pop();
  if (!last) return null;
  const d = startOfDay(last.at);
  d.setDate(d.getDate() + CHECK_EVERY_DAYS);
  return d;
}

/** True from the due day on, once a baseline exists. */
export function checkDue(checks: MuscleCheck[], now: Date = new Date()): boolean {
  const next = nextCheckDate(checks);
  return next !== null && startOfDay(now).getTime() >= next.getTime();
}

/** Whole months between the baseline and a later check, at least 1 ("month 4"). */
export function monthNumber(baselineAt: number, at: number): number {
  return Math.max(1, Math.round((at - baselineAt) / (30.44 * DAY_MS)) + 1);
}

export type Trend = 'up' | 'steady' | 'down';

/** Chair stands are the headline: a change of 1 either way is noise, 2 or more is a real move. */
export function strengthTrend(first: MuscleCheck, last: MuscleCheck): Trend {
  const d = last.chairStands - first.chairStands;
  if (d >= 2) return 'up';
  if (d <= -2) return 'down';
  return 'steady';
}

/**
 * The trend screen's headline and note. `weightChangeLb` is the change over the same months
 * (negative when weight went down), or null without weigh-ins to compare.
 */
export function trendCopy(trend: Trend, weightChangeLb: number | null): { title: string; note: string } {
  const lost = weightChangeLb !== null && weightChangeLb <= -1;
  if (trend === 'up') {
    return {
      title: lost ? 'Strength up, weight down' : 'Strength up',
      note: lost
        ? 'Good sign: your strength rose while you lost weight. Keep hitting your protein goal and keep up 3 sessions a week.'
        : 'Good sign: your strength rose. Keep hitting your protein goal and keep up 3 sessions a week.',
    };
  }
  if (trend === 'steady') {
    return {
      title: lost ? 'Strength held, weight down' : 'Strength held',
      note: lost
        ? "Good sign: your strength held while you lost weight. That's what you're aiming for."
        : 'Your strength held steady. Protein and 3 sessions a week keep it that way.',
    };
  }
  return {
    title: 'Strength dipped a little',
    note:
      'Your chair stands dropped since your baseline. Tired or queasy weeks can do that. Keep hitting your protein goal, aim for 3 sessions ' +
      'a week, and mention it at your next appointment if it keeps dropping.',
  };
}

/** "38.5 in" or "97.8 cm". */
export function waistText(inches: number, unit: 'lb' | 'kg'): string {
  return unit === 'kg' ? `${(inches * 2.54).toFixed(1)} cm` : `${inches.toFixed(1)} in`;
}

/** A typed waist in the user's unit, back to inches. */
export function waistToInches(value: number, unit: 'lb' | 'kg'): number {
  return unit === 'kg' ? Math.round((value / 2.54) * 10) / 10 : value;
}
