import type { DoseLog, InjectionSite, SideEffectLog, Symptom } from '../store';
import { dateKey, weekdayMon0 } from './dates';
import { SYMPTOM_LABEL } from './sideEffects';

export const OTHER_MED = 'Something else';

/** Medications offered in the quiz and on the Meds tab: brand name and what it contains. */
export const MEDS: Array<[string, string]> = [
  ['Zepbound', 'tirzepatide'],
  ['Mounjaro', 'tirzepatide'],
  ['Wegovy', 'semaglutide'],
  ['Ozempic', 'semaglutide'],
  ['Wegovy pill', 'semaglutide, daily'],
  ['Foundayo', 'orforglipron, daily'],
  [OTHER_MED, 'compounded, or another GLP-1'],
];

/** The daily pills; everything else is logged as a weekly shot. */
export const PILL_MEDS = ['Wegovy pill', 'Foundayo'];

export function medFormOf(med: string): 'shot' | 'pill' {
  return PILL_MEDS.includes(med) ? 'pill' : 'shot';
}

/** The Wegovy pill has fasting rules (empty stomach, a little water, then a 30-minute wait); Foundayo has none. */
export function pillHasWait(med: string): boolean {
  return med === 'Wegovy pill';
}

const DAY_MS = 24 * 3600 * 1000;

function startOfDay(d: Date | number): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Whole calendar days from a to b (DST-safe). */
export function dayDiff(a: Date | number, b: Date | number): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS);
}

/** Days from today until the next shot day; 0 when today is the shot day. */
export function daysUntilShot(shotDay: number, now: Date = new Date()): number {
  return (shotDay - weekdayMon0(now) + 7) % 7;
}

export function nextShotDate(shotDay: number, now: Date = new Date()): Date {
  return addDays(startOfDay(now), daysUntilShot(shotDay, now));
}

/** "Today", "Tomorrow" or "In 3 days". */
export function shotWhen(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/** "Thu, Oct 1" */
export function shortDay(d: Date | number): string {
  return new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/* ---------- doses ---------- */

// App Review 1.4.2: Keep holds no dose values of its own (no lists of pen strengths, no
// suggestions). People type the dose their prescriber set, and it's only ever a record.

export function formatDose(mg: number | null): string {
  return mg === null ? '' : `${mg} mg`;
}

/** A typed dose in mg: null when left empty, 'invalid' when it isn't a sensible number. */
export function parseDose(raw: string): number | null | 'invalid' {
  const t = raw.trim();
  if (!t) return null;
  const mg = parseFloat(t.replace(',', '.'));
  return Number.isFinite(mg) && mg > 0 && mg <= 100 ? mg : 'invalid';
}

/** The text a dose field starts with. */
export function doseText(mg: number | null): string {
  return mg === null ? '' : String(mg);
}

export type DoseStep = { doseMg: number; from: number; to: number | null };

/** Dose changes over time, oldest first; `to` is when the next dose started. */
export function doseSteps(logs: DoseLog[]): DoseStep[] {
  const steps: DoseStep[] = [];
  for (const d of logs) {
    if (d.doseMg === null) continue;
    const cur = steps[steps.length - 1];
    if (cur && cur.doseMg === d.doseMg) continue;
    if (cur) cur.to = d.at;
    steps.push({ doseMg: d.doseMg, from: d.at, to: null });
  }
  return steps;
}

/* ---------- injection sites ---------- */

export const SITES: InjectionSite[] = ['belly-l', 'belly-r', 'thigh-l', 'thigh-r', 'arm-l', 'arm-r'];

export const SITE_LABEL: Record<InjectionSite, string> = {
  'belly-l': 'Belly, left',
  'belly-r': 'Belly, right',
  'thigh-l': 'Thigh, left',
  'thigh-r': 'Thigh, right',
  'arm-l': 'Arm, left',
  'arm-r': 'Arm, right',
};

/* ---------- this week's shot ---------- */

export type ShotStatus =
  /** Today is shot day and nothing is logged yet. */
  | { kind: 'due'; due: Date }
  /** This week's shot is logged. */
  | { kind: 'done'; last: DoseLog; next: Date }
  /** The shot day was 1 to 3 days ago and nothing is logged (only once someone has started logging). */
  | { kind: 'overdue'; due: Date }
  /** Waiting for the next shot day. */
  | { kind: 'upcoming'; next: Date; last?: DoseLog };

/**
 * Where this week's shot stands. A shot logged from 2 days before a shot day up to 5 days after it
 * counts for that shot day, so an early or late shot never shows as missed.
 */
export function shotStatus(shotDay: number, logs: DoseLog[], skipped: string[], now: Date = new Date()): ShotStatus {
  const today = startOfDay(now);
  const back = (weekdayMon0(today) - shotDay + 7) % 7;
  const current = addDays(today, -back);
  const upcoming = addDays(current, 7);
  const latest = logs.length ? logs[logs.length - 1] : undefined;
  if (latest && latest.at >= addDays(upcoming, -2).getTime()) return { kind: 'done', last: latest, next: addDays(upcoming, 7) };
  if (latest && latest.at >= addDays(current, -2).getTime()) return { kind: 'done', last: latest, next: upcoming };
  if (back === 0) return { kind: 'due', due: current };
  // Someone who has never logged a shot isn't asked about missed ones; shot day invites them to start.
  if (back <= 3 && latest && !skipped.includes(dateKey(current))) return { kind: 'overdue', due: current };
  return { kind: 'upcoming', next: upcoming, last: latest };
}

/** Days since the last logged shot, or null with none logged. */
export function daysSinceShot(logs: DoseLog[], now: Date = new Date()): number | null {
  const latest = logs[logs.length - 1];
  return latest ? dayDiff(latest.at, now) : null;
}

/* ---------- side-effect patterns ---------- */

/**
 * One line about the most common side effect in the last 8 weeks, and when it shows up after a
 * shot. Null until a symptom has been logged at least 3 times.
 */
export function sideEffectPattern(logs: DoseLog[], effects: SideEffectLog[], now: Date = new Date()): string | null {
  const since = now.getTime() - 56 * DAY_MS;
  const seen = new Map<Symptom, { offsets: number[]; severities: number[] }>();
  for (const e of effects) {
    if (e.at < since) continue;
    const shot = [...logs].reverse().find((d) => dayDiff(d.at, e.at) >= 0);
    if (!shot) continue;
    const offset = dayDiff(shot.at, e.at);
    if (offset > 6) continue;
    for (const [sym, sev] of Object.entries(e.symptoms) as Array<[Symptom, number]>) {
      const cur = seen.get(sym) ?? { offsets: [], severities: [] };
      cur.offsets.push(offset);
      cur.severities.push(sev);
      seen.set(sym, cur);
    }
  }
  let top: [Symptom, { offsets: number[]; severities: number[] }] | null = null;
  for (const entry of seen) if (!top || entry[1].offsets.length > top[1].offsets.length) top = entry;
  if (!top || top[1].offsets.length < 3) return null;
  const [sym, { offsets, severities }] = top;
  const sorted = [...offsets].sort((a, b) => a - b);
  const lo = sorted[Math.floor((sorted.length - 1) * 0.25)];
  const hi = sorted[Math.ceil((sorted.length - 1) * 0.75)];
  const day = (n: number) => (n === 0 ? 'on shot day' : `${n} ${n === 1 ? 'day' : 'days'} after your shot`);
  const when = lo === hi ? day(lo) : lo === 0 ? `from shot day to ${hi} days after` : `${lo} to ${hi} days after your shot`;
  const avg = severities.reduce((a, b) => a + b, 0) / severities.length;
  const how = avg < 1.5 ? 'mostly mild' : avg < 2.5 ? 'mostly moderate' : 'often severe';
  return `${SYMPTOM_LABEL[sym]} usually shows up ${when}, ${how}.`;
}

/* ---------- daily pills ---------- */

/** The Wegovy pill's wait before food, coffee or other medicines. */
export const PILL_WAIT_MIN = 30;

export type PillPhase =
  /** Not logged today. */
  | { kind: 'due' }
  /** Taken; still inside the 30-minute wait. */
  | { kind: 'wait'; takenAt: number; until: number }
  /** Wait over and nothing eaten since: time for a protein-first breakfast. */
  | { kind: 'eat'; takenAt: number }
  | { kind: 'done'; takenAt: number };

/** Where a pill user's morning stands, from today's pill log and today's meals. */
export function pillPhase(med: string, logs: DoseLog[], mealTimes: number[], now: Date = new Date()): PillPhase {
  const today = dateKey(now);
  const taken = [...logs].reverse().find((d) => dateKey(new Date(d.at)) === today);
  if (!taken) return { kind: 'due' };
  if (!pillHasWait(med)) return { kind: 'done', takenAt: taken.at };
  const until = taken.at + PILL_WAIT_MIN * 60_000;
  if (now.getTime() < until) return { kind: 'wait', takenAt: taken.at, until };
  if (!mealTimes.some((t) => t >= taken.at)) return { kind: 'eat', takenAt: taken.at };
  return { kind: 'done', takenAt: taken.at };
}

/** How many of the last `days` days (today included) have a pill logged. */
export function pillDaysLogged(logs: DoseLog[], days: number, now: Date = new Date()): number {
  const keys = new Set(logs.map((d) => dateKey(new Date(d.at))));
  let n = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    if (keys.has(dateKey(d))) n++;
  }
  return n;
}

/** Days since the dose last changed, or null with fewer than two doses on record. */
export function daysSinceDoseChange(logs: DoseLog[], now: Date = new Date()): number | null {
  const steps = doseSteps(logs);
  if (steps.length < 2) return null;
  return dayDiff(steps[steps.length - 1].from, now);
}

/** "7:02 AM" */
export function clockTime(at: number): string {
  return new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
