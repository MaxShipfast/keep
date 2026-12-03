import type { WeighIn } from '../store';

/**
 * Maintenance mode, for stopping or tapering: hold a weight range, keep protein and strength, and
 * catch regain early (SURMOUNT-4: people switched from tirzepatide to placebo regained about 14% of
 * body weight within a year).
 */
export type Maintenance = {
  startedAt: number;
  lowLb: number;
  highLb: number;
  /** End of a 7-day reset the person started after a regain alert; null when none is running. */
  resetUntil: number | null;
};

const DAY_MS = 24 * 3600 * 1000;

/** A 5 lb range around today's weight, in whole pounds: 165.8 lb gives 163 to 168. */
export function defaultRange(weightLb: number): { lowLb: number; highLb: number } {
  const lowLb = Math.round(weightLb - 2.5);
  return { lowLb, highLb: lowLb + 5 };
}

/** "Maintenance · month 2" */
export function maintenanceMonth(m: Maintenance, now: Date = new Date()): number {
  return Math.max(1, Math.floor((now.getTime() - m.startedAt) / (30.44 * DAY_MS)) + 1);
}

export type MaintStatus =
  | { kind: 'no-data' }
  | { kind: 'in'; last: WeighIn }
  | { kind: 'below'; last: WeighIn }
  /** Above the range: how much up from the lowest weigh-in of the 14 days before, and over how many days. */
  | { kind: 'above'; last: WeighIn; upLb: number; overDays: number };

export function maintenanceStatus(m: Maintenance, weighIns: WeighIn[], now: Date = new Date()): MaintStatus {
  const sorted = [...weighIns].filter((w) => w.at <= now.getTime()).sort((a, b) => a.at - b.at);
  const last = sorted[sorted.length - 1];
  if (!last) return { kind: 'no-data' };
  if (last.weightLb > m.highLb) {
    const window = sorted.filter((w) => w.at >= last.at - 14 * DAY_MS && w.at < last.at);
    const low = window.reduce<WeighIn | null>((acc, w) => (!acc || w.weightLb < acc.weightLb ? w : acc), null);
    return {
      kind: 'above',
      last,
      upLb: low ? Math.round((last.weightLb - low.weightLb) * 10) / 10 : 0,
      overDays: low ? Math.max(1, Math.round((last.at - low.at) / DAY_MS)) : 0,
    };
  }
  if (last.weightLb < m.lowLb) return { kind: 'below', last };
  return { kind: 'in', last };
}

/** Where a weight sits on the range bar (0 to 1), with 5 lb of room either side of the range. */
export function rangePosition(m: Maintenance, weightLb: number): number {
  const lo = m.lowLb - 5;
  const hi = m.highLb + 5;
  return Math.min(1, Math.max(0, (weightLb - lo) / (hi - lo)));
}

/** Days left in a running 7-day reset, or null. */
export function resetDaysLeft(m: Maintenance, now: Date = new Date()): number | null {
  if (!m.resetUntil || m.resetUntil <= now.getTime()) return null;
  return Math.ceil((m.resetUntil - now.getTime()) / DAY_MS);
}
