import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dateKey, daysAgo, weekdayMon0 } from './lib/dates';
import { DEFAULT_PLAN, type Session, type StrengthPlan } from './lib/strength';
import type { MuscleCheck } from './lib/muscleCheck';
import type { Maintenance } from './lib/maintenance';
import type { HeardFromKey } from './lib/heardFrom';
import { proteinFloor } from './lib/plan';

export type Meal = {
  id: string;
  name: string;
  proteinG: number;
  calories?: number;
  carbsG?: number;
  /** Only known for foods picked from the fibre list. */
  fiberG?: number;
  at: number;
  /** 'saved' is a one-tap log from My foods. */
  source: 'scan' | 'manual' | 'saved';
};

/** A meal saved for one-tap logging ("My foods"). */
export type SavedFood = { id: string; name: string; proteinG: number; calories?: number; carbsG?: number; uses: number; lastAt: number };

export type Profile = {
  med: string;
  /** 0 = Monday … 6 = Sunday */
  shotDay: number;
  weightLb: number;
  /** Display unit the user picked during onboarding; weights are stored in lb. */
  unit: 'lb' | 'kg';
  train: string;
  goal: string;
  onboarded: boolean;
  /** Current dose in mg, from the last logged shot or the Meds tab; null until known. */
  doseMg: number | null;
  /** From the quiz or Settings; picks the body-map figure. null until answered. */
  sex: 'female' | 'male' | 'unspecified' | null;
  /** One of the quiz's age bands ("40–49"); null for profiles from before the question. */
  ageBand: string | null;
  /** Height in inches (a cm answer is converted); null for profiles from before the question. */
  heightIn: number | null;
  /** Goal weight in lb; null until set. */
  goalLb: number | null;
  /** Where they said they'd train; it picks the strength plan. */
  trainWhere: 'home' | 'gym' | 'both' | null;
  /** Answers to "What's been hardest so far?". */
  hardest: string[];
  /** Weekly shot or daily pill; decides what Today and the Meds tab show. */
  medForm: 'shot' | 'pill';
  /** When a pill user takes their pill, "07:00"; null for shots. */
  pillTime: string | null;
  /** "Where did you hear about Keep?", asked once after the account is made; null until it's been asked. */
  heardFrom: HeardFromKey | 'skipped' | null;
  /** What they typed after picking "Other"; null otherwise. */
  heardFromOther: string | null;
};

export type WeighIn = { at: number; weightLb: number };

export type InjectionSite = 'belly-l' | 'belly-r' | 'thigh-l' | 'thigh-r' | 'arm-l' | 'arm-r';
/** One logged shot. The dose is in mg; null when the user didn't say. */
export type DoseLog = { id: string; at: number; doseMg: number | null; site: InjectionSite | null };

export type Symptom =
  | 'nausea'
  | 'tired'
  | 'constipation'
  | 'diarrhea'
  | 'reflux'
  | 'vomiting'
  | 'headache'
  | 'bloating'
  | 'low-appetite'
  | 'dizzy'
  | 'other';
/** 1 mild, 2 moderate, 3 severe. */
export type Severity = 1 | 2 | 3;
/** How someone felt on one day; empty `symptoms` means they felt fine. */
export type SideEffectLog = { id: string; at: number; symptoms: Partial<Record<Symptom, Severity>>; note?: string };

type State = {
  profile: Profile;
  mealsByDate: Record<string, Meal[]>;
  liftDates: Record<string, true>;
  weighIns: WeighIn[];
  doseLogs: DoseLog[];
  sideEffects: SideEffectLog[];
  /** Shot days (date keys) the user said they skipped, so Today stops asking about them. */
  skippedShots: string[];
  /** Home or gym, level 1 to 3: picks the two fixed workouts on the Strength tab. */
  strengthPlan: StrengthPlan;
  /** Finished workouts, oldest first. Each also marks its day in `liftDates`. */
  sessions: Session[];
  /** Monthly muscle checks, oldest first; the first is the baseline. */
  muscleChecks: MuscleCheck[];
  /** Meals saved for one-tap logging. */
  myFoods: SavedFood[];
  /** Questions jotted down for the next prescriber visit (printed on the report). */
  reportQuestions: string[];
  /** Cups of water by date key, counted on slow (constipated) days. */
  waterByDate: Record<string, number>;
  /** Maintenance mode (stopping or tapering); null when off. */
  maintenance: Maintenance | null;
  entitled: boolean;
  /** The user agreed to send meal photos to OpenAI for analysis (App Review 5.1.2(i)). */
  aiConsent: boolean;
  /** Daily protein reminders (local notifications); see lib/reminders. */
  remindersOn: boolean;
  /** When a renewing free trial converts to paid, from RevenueCat; null otherwise. */
  trialEndsAt: number | null;
  /** When Keep last showed Apple's rating prompt (lib/review); this phone only, never synced. */
  reviewAskedAt: number | null;
  /**
   * The account this phone's data belongs to. Never synced. When a different account signs in, the
   * phone starts clean, so one person's logs can never be backed up into someone else's account.
   */
  accountId: string | null;

  setProfile: (p: Partial<Profile>) => void;
  logMeal: (m: Omit<Meal, 'id' | 'at'>) => void;
  /** Removes a logged meal (undo, or a mistaken log). */
  removeMeal: (id: string) => void;
  /** Saves a meal to My foods (or bumps it when the same name is already saved). */
  saveFood: (f: Pick<SavedFood, 'name' | 'proteinG' | 'calories' | 'carbsG'>) => void;
  /** Logs a saved food now and counts the use, so the most used float to the top. */
  logSavedFood: (id: string) => void;
  deleteFood: (id: string) => void;
  setReportQuestions: (q: string[]) => void;
  /** Adds (or with a negative number, removes) cups of water today. */
  addWater: (cups: number) => void;
  setMaintenance: (m: Maintenance | null) => void;
  /** Logs a workout done outside the guided plan (Guard screen, "log my own workout"). */
  logLift: () => void;
  logSession: (s: Omit<Session, 'id'>) => void;
  setStrengthPlan: (p: StrengthPlan) => void;
  /** Saves a muscle check and returns its id. */
  saveMuscleCheck: (c: Omit<MuscleCheck, 'id'>) => string;
  logWeighIn: (weightLb: number) => void;
  logDose: (d: Omit<DoseLog, 'id'>) => void;
  deleteDose: (id: string) => void;
  skipShot: (dueKey: string) => void;
  /** Saves how someone felt on that day, replacing an earlier entry for the same day. */
  logSideEffects: (e: Omit<SideEffectLog, 'id'>) => void;
  setEntitled: (v: boolean) => void;
  setAiConsent: (v: boolean) => void;
  setRemindersOn: (v: boolean) => void;
  setTrialEndsAt: (v: number | null) => void;
  setReviewAskedAt: (at: number) => void;
  setAccountId: (id: string | null) => void;
  resetAll: () => void;
  /** Replaces local data with a cloud backup (used at sign-in). */
  hydrate: (
    remote: Partial<
      Pick<
        State,
        | 'profile'
        | 'mealsByDate'
        | 'liftDates'
        | 'weighIns'
        | 'doseLogs'
        | 'sideEffects'
        | 'skippedShots'
        | 'strengthPlan'
        | 'sessions'
        | 'muscleChecks'
        | 'myFoods'
        | 'reportQuestions'
        | 'waterByDate'
        | 'maintenance'
      >
    >
  ) => void;
};

/** Pounds only where people weigh themselves in pounds; kilograms everywhere else. */
function localeUnit(): 'lb' | 'kg' {
  try {
    const parts = Intl.DateTimeFormat().resolvedOptions().locale.split(/[-_]/);
    const region = parts.find((p, i) => i > 0 && /^[A-Z]{2}$/.test(p));
    if (!region) return 'lb';
    return ['US', 'LR', 'MM', 'GB'].includes(region) ? 'lb' : 'kg';
  } catch {
    return 'lb';
  }
}

const defaultProfile: Profile = {
  med: 'Zepbound',
  shotDay: 3,
  weightLb: 200,
  unit: localeUnit(),
  train: '1-2 times a week',
  goal: '',
  onboarded: false,
  doseMg: null,
  sex: null,
  ageBand: null,
  heightIn: null,
  goalLb: null,
  trainWhere: null,
  hardest: [],
  medForm: 'shot',
  pillTime: null,
  heardFrom: null,
  heardFromOther: null,
};

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * AsyncStorage adapter that can never block launch: an unreadable or corrupted save
 * resolves to "no saved state" (defaults) instead of rejecting — zustand leaves the
 * hydration gate closed forever when getItem rejects, which would black-screen the app.
 */
export const persistStorage: PersistStorage<State> = {
  getItem: async (name) => {
    try {
      const raw = await AsyncStorage.getItem(name);
      return raw ? (JSON.parse(raw) as StorageValue<State>) : null;
    } catch {
      return null;
    }
  },
  setItem: async (name, value) => {
    try {
      await AsyncStorage.setItem(name, JSON.stringify(value));
    } catch {
      // Disk full or similar: the next state change retries the write.
    }
  },
  removeItem: async (name) => {
    try {
      await AsyncStorage.removeItem(name);
    } catch {
      // Nothing useful to do; a stale key is overwritten on the next write.
    }
  },
};

export const useStore = create<State>()(
  persist(
    (set) => ({
      profile: defaultProfile,
      mealsByDate: {},
      liftDates: {},
      weighIns: [],
      doseLogs: [],
      sideEffects: [],
      skippedShots: [],
      strengthPlan: DEFAULT_PLAN,
      sessions: [],
      muscleChecks: [],
      myFoods: [],
      reportQuestions: [],
      waterByDate: {},
      maintenance: null,
      entitled: false,
      aiConsent: false,
      remindersOn: false,
      trialEndsAt: null,
      reviewAskedAt: null,
      accountId: null,

      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      logMeal: (m) =>
        set((s) => {
          const key = dateKey();
          const meal: Meal = { ...m, id: newId(), at: Date.now() };
          return { mealsByDate: { ...s.mealsByDate, [key]: [...(s.mealsByDate[key] ?? []), meal] } };
        }),
      removeMeal: (id) =>
        set((s) => {
          const next: Record<string, Meal[]> = {};
          for (const [k, list] of Object.entries(s.mealsByDate)) {
            const kept = list.filter((m) => m.id !== id);
            if (kept.length) next[k] = kept;
          }
          return { mealsByDate: next };
        }),
      saveFood: (f) =>
        set((s) => {
          const same = s.myFoods.find((x) => x.name.trim().toLowerCase() === f.name.trim().toLowerCase());
          if (same) return { myFoods: s.myFoods.map((x) => (x.id === same.id ? { ...x, ...f, lastAt: Date.now() } : x)) };
          return { myFoods: [...s.myFoods, { ...f, id: newId(), uses: 0, lastAt: Date.now() }] };
        }),
      logSavedFood: (id) =>
        set((s) => {
          const f = s.myFoods.find((x) => x.id === id);
          if (!f) return {};
          const key = dateKey();
          const meal: Meal = { id: newId(), at: Date.now(), name: f.name, proteinG: f.proteinG, calories: f.calories, carbsG: f.carbsG, source: 'saved' };
          return {
            mealsByDate: { ...s.mealsByDate, [key]: [...(s.mealsByDate[key] ?? []), meal] },
            myFoods: s.myFoods.map((x) => (x.id === id ? { ...x, uses: x.uses + 1, lastAt: Date.now() } : x)),
          };
        }),
      deleteFood: (id) => set((s) => ({ myFoods: s.myFoods.filter((x) => x.id !== id) })),
      setReportQuestions: (q) => set({ reportQuestions: q }),
      setMaintenance: (m) => set({ maintenance: m }),
      addWater: (cups) =>
        set((s) => {
          const key = dateKey();
          return { waterByDate: { ...s.waterByDate, [key]: Math.max(0, (s.waterByDate[key] ?? 0) + cups) } };
        }),
      logLift: () =>
        set((s) => ({
          liftDates: { ...s.liftDates, [dateKey()]: true },
          sessions: [
            ...s.sessions,
            { id: newId(), at: Date.now(), ...s.strengthPlan, workout: 'own', minutes: 0, sets: 0, moves: 0 },
          ],
        })),
      logSession: (x) =>
        set((s) => ({
          liftDates: { ...s.liftDates, [dateKey(new Date(x.at))]: true },
          sessions: [...s.sessions, { ...x, id: newId() }].sort((a, b) => a.at - b.at),
        })),
      setStrengthPlan: (p) => set({ strengthPlan: p }),
      saveMuscleCheck: (c) => {
        const id = newId();
        set((s) => ({ muscleChecks: [...s.muscleChecks, { ...c, id }].sort((a, b) => a.at - b.at) }));
        return id;
      },
      logWeighIn: (weightLb) =>
        set((s) => {
          // One weigh-in per day: re-weighing (or fixing a typo) replaces today's entry.
          const today = dateKey();
          const others = s.weighIns.filter((w) => dateKey(new Date(w.at)) !== today);
          return {
            weighIns: [...others, { at: Date.now(), weightLb }],
            profile: { ...s.profile, weightLb },
          };
        }),
      logDose: (d) =>
        set((s) => ({
          doseLogs: [...s.doseLogs, { ...d, id: newId() }].sort((a, b) => a.at - b.at),
          // The newest shot's dose becomes the current dose (a dose step shows up here first).
          profile:
            d.doseMg !== null && d.at >= Math.max(0, ...s.doseLogs.map((x) => x.at))
              ? { ...s.profile, doseMg: d.doseMg }
              : s.profile,
        })),
      deleteDose: (id) => set((s) => ({ doseLogs: s.doseLogs.filter((d) => d.id !== id) })),
      skipShot: (dueKey) => set((s) => ({ skippedShots: [...s.skippedShots.filter((k) => k !== dueKey), dueKey] })),
      logSideEffects: (e) =>
        set((s) => {
          const day = dateKey(new Date(e.at));
          const others = s.sideEffects.filter((x) => dateKey(new Date(x.at)) !== day);
          return { sideEffects: [...others, { ...e, id: newId() }].sort((a, b) => a.at - b.at) };
        }),
      setEntitled: (v) => set({ entitled: v }),
      setAiConsent: (v) => set({ aiConsent: v }),
      setRemindersOn: (v) => set({ remindersOn: v }),
      setTrialEndsAt: (v) => set({ trialEndsAt: v }),
      setReviewAskedAt: (at) => set({ reviewAskedAt: at }),
      setAccountId: (id) => set({ accountId: id }),
      // Erases the plan and logs but not the subscription (that belongs to the Apple ID) or the
      // account they belong to; signing out clears that separately.
      resetAll: () =>
        set((s) => ({
          profile: defaultProfile,
          mealsByDate: {},
          liftDates: {},
          weighIns: [],
          doseLogs: [],
          sideEffects: [],
          skippedShots: [],
          strengthPlan: DEFAULT_PLAN,
          sessions: [],
          muscleChecks: [],
          myFoods: [],
          reportQuestions: [],
          waterByDate: {},
          maintenance: null,
          entitled: s.entitled,
        })),
      hydrate: (remote) =>
        set((s) => ({
          profile: { ...s.profile, ...(remote.profile ?? {}) },
          mealsByDate: remote.mealsByDate ?? s.mealsByDate,
          liftDates: remote.liftDates ?? s.liftDates,
          weighIns: remote.weighIns ?? s.weighIns,
          doseLogs: remote.doseLogs ?? s.doseLogs,
          sideEffects: remote.sideEffects ?? s.sideEffects,
          skippedShots: remote.skippedShots ?? s.skippedShots,
          strengthPlan: remote.strengthPlan ?? s.strengthPlan,
          sessions: remote.sessions ?? s.sessions,
          muscleChecks: remote.muscleChecks ?? s.muscleChecks,
          myFoods: remote.myFoods ?? s.myFoods,
          reportQuestions: remote.reportQuestions ?? s.reportQuestions,
          waterByDate: remote.waterByDate ?? s.waterByDate,
          maintenance: remote.maintenance !== undefined ? remote.maintenance : s.maintenance,
        })),
    }),
    {
      name: 'keep-store',
      storage: persistStorage,
      // Data persisted by an older build may predate newer Profile fields (e.g. `unit`).
      // Layer whatever was stored over the defaults so added fields never come back undefined.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, profile: { ...defaultProfile, ...(p.profile ?? {}) } };
      },
    }
  )
);

/* ---------- derived helpers (pure functions over state) ---------- */

/** The daily protein floor for this profile (see lib/plan). */
export function floorG(p: Profile): number {
  return proteinFloor(p);
}

export function proteinOn(s: Pick<State, 'mealsByDate'>, key: string): number {
  return (s.mealsByDate[key] ?? []).reduce((sum, m) => sum + m.proteinG, 0);
}

export function todayProtein(s: Pick<State, 'mealsByDate'>): number {
  return proteinOn(s, dateKey());
}

export function dayHit(s: Pick<State, 'mealsByDate' | 'profile'>, d: Date): boolean {
  return proteinOn(s, dateKey(d)) >= floorG(s.profile);
}

/** The weekly shot day neither breaks nor counts toward a streak. Daily pills have no such day. */
export function isGraceDay(p: Pick<Profile, 'shotDay' | 'medForm'>, d: Date): boolean {
  return p.medForm !== 'pill' && weekdayMon0(d) === p.shotDay;
}

/** Streak of consecutive floor-hit days ending today; the shot day never breaks it (grace). */
export function currentStreak(s: Pick<State, 'mealsByDate' | 'profile'>): number {
  let streak = 0;
  for (let i = 0; i < 366; i++) {
    const d = daysAgo(i);
    if (dayHit(s, d)) {
      streak++;
    } else if (isGraceDay(s.profile, d)) {
      continue; // shot-day grace: neither breaks nor counts
    } else if (i === 0) {
      continue; // today isn't over yet — an unfinished today doesn't break the streak
    } else {
      break;
    }
  }
  return streak;
}

export function bestStreak(s: Pick<State, 'mealsByDate' | 'profile'>): number {
  const keys = Object.keys(s.mealsByDate).sort();
  if (keys.length === 0) return 0;
  let best = 0;
  let run = 0;
  const start = new Date(keys[0]);
  const today = new Date();
  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    if (dayHit(s, d)) {
      run++;
      best = Math.max(best, run);
    } else if (!isGraceDay(s.profile, d)) {
      run = 0;
    }
  }
  return Math.max(best, currentStreak(s));
}

export function hitRatePct(s: Pick<State, 'mealsByDate' | 'profile'>): number {
  const keys = Object.keys(s.mealsByDate);
  if (keys.length === 0) return 0;
  const hits = keys.filter((k) => proteinOn(s, k) >= floorG(s.profile)).length;
  return Math.round((hits / keys.length) * 100);
}

export function hitDaysLast7(s: Pick<State, 'mealsByDate' | 'profile'>): number {
  let hits = 0;
  for (let i = 0; i < 7; i++) if (dayHit(s, daysAgo(i))) hits++;
  return hits;
}

export function liftsLast7(s: Pick<State, 'liftDates'>): number {
  let n = 0;
  for (let i = 0; i < 7; i++) if (s.liftDates[dateKey(daysAgo(i))]) n++;
  return n;
}

const DAY_MS = 24 * 3600 * 1000;
/** Weigh-ins closer together than this are noise (water, meals), not a loss rate. */
const MIN_PACE_GAP_MS = 3 * DAY_MS;

/**
 * Weekly loss as % of body weight, from the latest weigh-in and the most recent one at least
 * three days before it. Null until such a pair exists.
 */
export function weeklyLossPct(s: Pick<State, 'weighIns'>): number | null {
  if (s.weighIns.length < 2) return null;
  const sorted = [...s.weighIns].sort((a, b) => a.at - b.at);
  const last = sorted[sorted.length - 1];
  let prev: WeighIn | undefined;
  for (let i = sorted.length - 2; i >= 0; i--) {
    if (last.at - sorted[i].at >= MIN_PACE_GAP_MS) {
      prev = sorted[i];
      break;
    }
  }
  if (!prev) return null;
  const weeks = (last.at - prev.at) / (7 * DAY_MS);
  return ((prev.weightLb - last.weightLb) / prev.weightLb / weeks) * 100;
}

export type GuardBreakdown = {
  protein: number;
  lift: number;
  pace: number;
  /** Weekly loss rate behind `pace`; null until two weigh-ins far enough apart exist. */
  paceRate: number | null;
  total: number;
};

/**
 * Muscle Guard score, 0–100: 60 pts protein-floor adherence (last 7 days) + 25 pts strength
 * sessions (target 3/wk) + 15 pts loss pace (full at ≤1.25%/wk, scaled down to 5 above).
 * Each part is rounded on its own and the total is their sum, so the breakdown the Guard
 * screen shows always adds up to the headline score.
 */
export function guardBreakdown(s: Pick<State, 'mealsByDate' | 'profile' | 'liftDates' | 'weighIns'>): GuardBreakdown {
  const protein = Math.round((hitDaysLast7(s) / 7) * 60);
  const lift = Math.round((Math.min(liftsLast7(s), 3) / 3) * 25);
  const paceRate = weeklyLossPct(s);
  const pace = paceRate !== null && paceRate > 1.25 ? Math.round(Math.max(5, 15 - (paceRate - 1.25) * 8)) : 15;
  return { protein, lift, pace, paceRate, total: protein + lift + pace };
}

export function guardScore(s: Pick<State, 'mealsByDate' | 'profile' | 'liftDates' | 'weighIns'>): number {
  return guardBreakdown(s).total;
}
