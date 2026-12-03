import type { DoseLog, Meal, Profile, SideEffectLog, Symptom, WeighIn } from '../store';
import type { MuscleCheck } from './muscleCheck';
import { dateKey } from './dates';
import { SITE_LABEL, clockTime, dayDiff, doseSteps, formatDose } from './meds';
import { proteinFloor } from './plan';
import { SEVERITY_LABEL, SYMPTOM_LABEL } from './sideEffects';
import { waistText } from './muscleCheck';

/**
 * The doctor visit report: a one-page summary of the person's own logs, built as HTML for the
 * phone's PDF printer. Everything here is pure so it can be checked without a device.
 */

export type ReportRange = 30 | 90 | 'all';

export type ReportInclude = { doses: boolean; weight: boolean; sideEffects: boolean; protein: boolean; strength: boolean };

export type ReportInput = {
  profile: Profile;
  doseLogs: DoseLog[];
  weighIns: WeighIn[];
  sideEffects: SideEffectLog[];
  mealsByDate: Record<string, Meal[]>;
  muscleChecks: MuscleCheck[];
};

const DAY_MS = 24 * 3600 * 1000;

function startOfDay(at: number | Date): Date {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** "Sep 3" */
function md(at: number | Date): string {
  return new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** "Sep 30, 2026" */
function mdy(at: number | Date): string {
  return new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** The first moment the report covers: the start of the range, or of the first log for "all". */
export function rangeStart(input: ReportInput, range: ReportRange, now: Date): number {
  if (range !== 'all') return startOfDay(now.getTime() - (range - 1) * DAY_MS).getTime();
  const times = [
    ...input.doseLogs.map((d) => d.at),
    ...input.weighIns.map((w) => w.at),
    ...input.sideEffects.map((e) => e.at),
    ...input.muscleChecks.map((c) => c.at),
    ...Object.values(input.mealsByDate).flatMap((ms) => ms.map((m) => m.at)),
  ];
  return startOfDay(times.length ? Math.min(...times) : now.getTime()).getTime();
}

export type ReportSummary = {
  from: number;
  to: number;
  days: number;
  weight: { first: number; last: number; change: number } | null;
  /** Shots: shot days in range with a log near them. Pills: days with a pill logged. */
  adherence: { done: number; of: number; unit: 'shots' | 'days' };
  floorDays: { hit: number; of: number };
  avgProtein: number | null;
  sideEffectDays: number;
  severity: 'mild' | 'moderate' | 'severe' | null;
  symptoms: Array<{ symptom: Symptom; days: number; worst: 1 | 2 | 3; when: string }>;
  doses: DoseLog[];
  firstDose: { at: number; doseMg: number } | null;
  stepsInRange: Array<{ at: number; doseMg: number }>;
  checks: MuscleCheck[];
};

/** Where a symptom falls relative to shots: "1 to 2 days after shots", or "" for pills or too little data. */
function symptomTiming(doses: DoseLog[], times: number[], pill: boolean): string {
  if (pill || times.length === 0) return '';
  const offsets: number[] = [];
  for (const at of times) {
    const shot = [...doses].sort((a, b) => a.at - b.at).reverse().find((d) => dayDiff(d.at, at) >= 0);
    if (shot) {
      const off = dayDiff(shot.at, at);
      if (off <= 6) offsets.push(off);
    }
  }
  if (offsets.length === 0) return '';
  const sorted = offsets.sort((a, b) => a - b);
  const lo = sorted[Math.floor((sorted.length - 1) * 0.25)];
  const hi = sorted[Math.ceil((sorted.length - 1) * 0.75)];
  if (lo === hi) return lo === 0 ? 'On shot day' : `${lo} ${lo === 1 ? 'day' : 'days'} after shots`;
  return lo === 0 ? `Shot day to ${hi} days after` : `${lo} to ${hi} days after shots`;
}

export function summarize(input: ReportInput, range: ReportRange, now: Date = new Date()): ReportSummary {
  const from = rangeStart(input, range, now);
  const to = now.getTime();
  const days = Math.max(1, dayDiff(from, now) + 1);
  const inRange = (at: number) => at >= from && at <= to;
  const pill = input.profile.medForm === 'pill';

  const w = [...input.weighIns].filter((x) => inRange(x.at)).sort((a, b) => a.at - b.at);
  const weight = w.length >= 2 ? { first: w[0].weightLb, last: w[w.length - 1].weightLb, change: w[w.length - 1].weightLb - w[0].weightLb } : null;

  const doses = [...input.doseLogs].filter((d) => inRange(d.at)).sort((a, b) => a.at - b.at);
  let adherence: ReportSummary['adherence'];
  if (pill) {
    const keys = new Set(doses.map((d) => dateKey(new Date(d.at))));
    adherence = { done: keys.size, of: days, unit: 'days' };
  } else {
    // Shot days in range up to today, each counted when a shot was logged from 2 days before to 5 after.
    // Shot days before the first logged shot don't count: the person hadn't started yet.
    const firstShot = input.doseLogs.length ? Math.min(...input.doseLogs.map((x) => x.at)) : null;
    let of = 0;
    let done = 0;
    for (let d = new Date(from); d.getTime() <= to; d.setDate(d.getDate() + 1)) {
      if ((d.getDay() + 6) % 7 !== input.profile.shotDay) continue;
      if (firstShot === null || dayDiff(d, firstShot) > 2) continue;
      const logged = input.doseLogs.some((x) => dayDiff(d, x.at) >= -2 && dayDiff(d, x.at) <= 5);
      // Today's shot only counts once it's logged: the day isn't over.
      if (dayDiff(d, now) === 0 && !logged) continue;
      of++;
      if (logged) done++;
    }
    adherence = { done, of, unit: 'shots' };
  }

  const floor = proteinFloor(input.profile);
  let hit = 0;
  let loggedDays = 0;
  let proteinSum = 0;
  for (let i = 0; i < days; i++) {
    const key = dateKey(new Date(from + i * DAY_MS + 12 * 3600 * 1000));
    const grams = (input.mealsByDate[key] ?? []).reduce((s, m) => s + m.proteinG, 0);
    if (grams > 0) {
      loggedDays++;
      proteinSum += grams;
    }
    if (grams >= floor) hit++;
  }

  const effects = input.sideEffects.filter((e) => inRange(e.at));
  const withSymptoms = effects.filter((e) => Object.keys(e.symptoms).length > 0);
  const sev = withSymptoms.flatMap((e) => Object.values(e.symptoms) as number[]);
  const avgSev = sev.length ? sev.reduce((a, b) => a + b, 0) / sev.length : 0;
  const bySymptom = new Map<Symptom, { days: number; worst: number; times: number[] }>();
  for (const e of withSymptoms) {
    for (const [sym, s] of Object.entries(e.symptoms) as Array<[Symptom, number]>) {
      const cur = bySymptom.get(sym) ?? { days: 0, worst: 0, times: [] };
      cur.days++;
      cur.worst = Math.max(cur.worst, s);
      cur.times.push(e.at);
      bySymptom.set(sym, cur);
    }
  }
  const symptoms = [...bySymptom.entries()]
    .map(([symptom, v]) => ({ symptom, days: v.days, worst: v.worst as 1 | 2 | 3, when: symptomTiming(input.doseLogs, v.times, pill) }))
    .sort((a, b) => b.days - a.days || b.worst - a.worst);

  const allSteps = doseSteps([...input.doseLogs].sort((a, b) => a.at - b.at));
  return {
    from,
    to,
    days,
    weight,
    adherence,
    floorDays: { hit, of: days },
    avgProtein: loggedDays ? Math.round(proteinSum / loggedDays) : null,
    sideEffectDays: withSymptoms.length,
    severity: sev.length ? (avgSev < 1.5 ? 'mild' : avgSev < 2.5 ? 'moderate' : 'severe') : null,
    symptoms,
    doses,
    firstDose: allSteps.length ? { at: allSteps[0].from, doseMg: allSteps[0].doseMg } : null,
    stepsInRange: allSteps.filter((s) => inRange(s.from) && s !== allSteps[0]).map((s) => ({ at: s.from, doseMg: s.doseMg })),
    checks: input.muscleChecks.filter((c) => inRange(c.at)).sort((a, b) => a.at - b.at),
  };
}

const FLAME =
  '<svg width="16" height="22" viewBox="44 32 516 724"><path d="M300 748 C148 748 52 640 52 500 C52 402 98 330 150 268 C162 332 196 372 238 390 C214 282 256 150 352 40 C368 150 420 214 462 262 C470 228 474 196 470 162 C530 238 552 368 552 500 C552 642 452 748 300 748 Z" fill="#407DFF"/><path d="M300 740 C206 740 148 676 148 590 C148 520 188 468 232 424 C240 470 262 498 292 510 C284 446 306 380 352 322 C372 392 424 440 446 512 C460 560 456 610 440 650 C416 708 364 740 300 740 Z" fill="#DCE8FF"/></svg>';

/** Weight over the range, with a dashed line where the dose changed. */
function weightSvg(points: WeighIn[], steps: Array<{ at: number; doseMg: number }>, from: number, to: number, unit: Profile['unit']): string {
  const W = 520;
  const H = 120;
  const t0 = Math.min(from, points[0].at);
  const t1 = Math.max(to, points[points.length - 1].at);
  const x = (t: number) => 10 + ((t - t0) / Math.max(1, t1 - t0)) * (W - 20);
  const vals = points.map((p) => (unit === 'kg' ? p.weightLb * 0.45359237 : p.weightLb));
  const lo = Math.min(...vals) - 1;
  const hi = Math.max(...vals) + 1;
  const y = (v: number) => 10 + ((hi - v) / (hi - lo)) * (H - 36);
  const line = points.map((p, i) => `${x(p.at).toFixed(1)},${y(vals[i]).toFixed(1)}`).join(' ');
  const grid = [0, 1, 2, 3].map((k) => `<line x1="10" x2="${W - 10}" y1="${10 + (k * (H - 36)) / 3}" y2="${10 + (k * (H - 36)) / 3}" stroke="#EEF1F6"/>`).join('');
  const stepLines = steps
    .map(
      (s) =>
        `<line x1="${x(s.at).toFixed(1)}" x2="${x(s.at).toFixed(1)}" y1="6" y2="${H - 26}" stroke="#98A2B3" stroke-dasharray="3 3"/>` +
        `<text x="${(x(s.at) + 4).toFixed(1)}" y="16" font-size="10" fill="#475467">${esc(formatDose(s.doseMg))}</text>`
    )
    .join('');
  const last = points.length - 1;
  return (
    `<svg width="100%" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${grid}${stepLines}` +
    `<polyline points="${line}" fill="none" stroke="#2F63EE" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<circle cx="${x(points[last].at).toFixed(1)}" cy="${y(vals[last]).toFixed(1)}" r="4" fill="#2F63EE" stroke="#fff" stroke-width="2"/>` +
    `<text x="10" y="${H - 8}" font-size="10" fill="#667085">${esc(md(t0))}</text>` +
    `<text x="${W - 10}" y="${H - 8}" font-size="10" fill="#667085" text-anchor="end">${esc(md(t1))}</text></svg>`
  );
}

/** The report as a self-contained HTML page (no external fonts or images: the PDF printer can't fetch them). */
export function reportHtml(input: ReportInput, range: ReportRange, include: ReportInclude, questions: string[], now: Date = new Date()): string {
  const s = summarize(input, range, now);
  const p = input.profile;
  const unit = p.unit;
  const pill = p.medForm === 'pill';
  const wt = (lb: number) => (unit === 'kg' ? (lb * 0.45359237).toFixed(1) : lb.toFixed(1));
  const floor = proteinFloor(p);
  const medLine = `${p.med}${p.doseMg !== null ? ` ${formatDose(p.doseMg)}` : ''} ${pill ? 'daily' : 'weekly'}`;
  const started = s.firstDose ? `Started ${md(s.firstDose.at)} at ${formatDose(s.firstDose.doseMg)}` : '';

  const tiles: Array<[string, string]> = [];
  if (include.weight) {
    tiles.push(
      s.weight
        ? [`${s.weight.change <= 0 ? '−' : '+'}${wt(Math.abs(s.weight.change))} ${unit}`, `Weight, ${wt(s.weight.first)} to ${wt(s.weight.last)}`]
        : ['Not enough', 'weigh-ins to show a change']
    );
  }
  if (include.doses) tiles.push([`${s.adherence.done} of ${s.adherence.of}`, pill ? 'Days with a pill logged' : 'Shots on schedule']);
  if (include.protein) tiles.push([`${s.floorDays.hit} of ${s.floorDays.of}`, 'Days protein goal hit']);
  if (include.sideEffects) tiles.push([`${s.sideEffectDays} ${s.sideEffectDays === 1 ? 'day' : 'days'}`, s.severity ? `With side effects, mostly ${s.severity}` : 'With side effects']);

  const section = (title: string, body: string) => `<h2>${esc(title)}</h2>${body}`;
  const table = (head: string[], rows: string[][]) =>
    `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows
      .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
      .join('')}</tbody></table>`;

  const parts: string[] = [];
  if (include.weight && s.weight) {
    const pts = [...input.weighIns].filter((x) => x.at >= s.from && x.at <= s.to).sort((a, b) => a.at - b.at);
    parts.push(section(s.stepsInRange.length ? 'Weight, with dose changes' : 'Weight', weightSvg(pts, s.stepsInRange, s.from, s.to, unit)));
  }
  if (include.doses) {
    const stepAts = new Set(s.stepsInRange.map((x) => x.at));
    const rows = s.doses.map((d) => [
      pill ? `${md(d.at)}, ${clockTime(d.at)}` : md(d.at),
      `${formatDose(d.doseMg) || 'Not recorded'}${stepAts.has(d.at) ? ' (new)' : ''}`,
      ...(pill ? [] : [d.site ? SITE_LABEL[d.site] : '']),
    ]);
    parts.push(
      section(
        'Doses',
        rows.length ? table(pill ? ['Date', 'Dose'] : ['Date', 'Dose', 'Site'], pill && rows.length > 14 ? rows.slice(-14) : rows) : '<p class="muted">No doses logged in this period.</p>'
      )
    );
  }
  if (include.sideEffects) {
    const rows = s.symptoms.map((x) => [SYMPTOM_LABEL[x.symptom], String(x.days), SEVERITY_LABEL[x.worst], x.when || '']);
    parts.push(
      section(
        'Side effects',
        rows.length ? table(pill ? ['Symptom', 'Days', 'Worst'] : ['Symptom', 'Days', 'Worst', 'When'], pill ? rows.map((r) => r.slice(0, 3)) : rows) : '<p class="muted">No side effects logged in this period.</p>'
      )
    );
  }
  if (include.protein) {
    parts.push(
      section(
        'Protein and meals',
        `<p>Daily protein goal ${floor} g. Hit on ${s.floorDays.hit} of ${s.floorDays.of} days.${
          s.avgProtein !== null ? ` Average on days with meals logged: ${s.avgProtein} g.` : ''
        }</p>`
      )
    );
  }
  if (include.strength && s.checks.length) {
    parts.push(
      section(
        'Strength checks',
        table(
          ['Date', 'Chair stands (30 s)', 'Push-ups', 'Waist'],
          s.checks.map((c) => [
            md(c.at),
            String(c.chairStands),
            c.pushups !== null ? `${c.pushups} on ${c.pushupStyle === 'toes' ? 'toes' : 'knees'}` : '',
            c.waistIn !== null ? waistText(c.waistIn, unit) : '',
          ])
        )
      )
    );
  }
  const qs = questions.map((x) => x.trim()).filter(Boolean);
  if (qs.length) parts.push(section('Questions for this visit', `<ol>${qs.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`));

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Visit summary</title><style>
@page { margin: 36px; }
body { font-family: -apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #101828; font-size: 12px; margin: 0; }
.head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #E4E7EC; padding-bottom: 12px; }
.brand { display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 17px; }
h1 { font-size: 20px; margin: 10px 0 2px; }
.muted { color: #667085; }
.tiles { display: flex; gap: 8px; margin: 14px 0 4px; }
.tile { flex: 1; border: 1px solid #E4E7EC; border-radius: 10px; padding: 10px; }
.tile b { display: block; font-size: 17px; }
.tile span { color: #475467; font-size: 11px; }
h2 { font-size: 13px; margin: 18px 0 6px; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: 10.5px; color: #667085; font-weight: 600; border-bottom: 1px solid #E4E7EC; padding: 4px 6px 4px 0; }
td { padding: 5px 6px 5px 0; border-bottom: 1px solid #F2F4F7; white-space: nowrap; }
ol { margin: 0; padding-left: 18px; } li { margin: 3px 0; }
.foot { margin-top: 22px; color: #667085; font-size: 10px; border-top: 1px solid #E4E7EC; padding-top: 8px; }
</style></head><body>
<div class="head"><div><div class="brand">${FLAME}<span>Keep</span></div><h1>Visit summary</h1>
<div class="muted">${esc(md(s.from))} to ${esc(mdy(s.to))}</div></div>
<div style="text-align:right"><b>${esc(medLine)}</b><div class="muted">${esc(started)}</div><div class="muted">Protein goal ${floor} g a day</div></div></div>
${tiles.length ? `<div class="tiles">${tiles.map(([b, t]) => `<div class="tile"><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('')}</div>` : ''}
${parts.join('\n')}
<div class="foot">Made with Keep from the person's own logs. Not a medical record or medical advice. Weights are self-reported.</div>
</body></html>`;
}
