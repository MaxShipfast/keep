import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/** The four tabs; the raised Scan button between Progress and Strength opens the root Scan screen. */
export type TabParamList = {
  Today: undefined;
  Progress: undefined;
  Strength: undefined;
  Meds: undefined;
};

export type RootStackParamList = {
  Welcome: undefined;
  /** Without params (the app opening signed out) it's the log-in form. */
  SignIn:
    | {
        source: import('./lib/sync').SignupSource;
        /** Where to go after signing in; defaults to wherever the saved state says the user belongs. */
        next?: 'HeardFrom' | 'Reveal' | 'Home' | 'Reminders';
        /** Which form opens first; the screen can switch between them. */
        mode?: 'create' | 'login';
      }
    | undefined;
  SavePlan: undefined;
  /** The 7-step quiz; step 2 is the shot day for shots or the pill time for pills. */
  QuizMed: undefined;
  QuizShot: undefined;
  QuizPillTime: undefined;
  QuizAbout: undefined;
  QuizWeight: undefined;
  QuizTarget: undefined;
  QuizTrain: undefined;
  QuizGoal: undefined;
  Computing: undefined;
  /** "Where did you hear about Keep?", once, between creating the account and the plan. */
  HeardFrom: undefined;
  Reveal: undefined;
  Projection: undefined;
  Paywall: undefined;
  SaveProgress: undefined;
  Reminders: undefined;
  /** The tab bar. Resetting to 'Home' lands on the Today tab. */
  Home: NavigatorScreenParams<TabParamList> | undefined;
  Guard: undefined;
  Streaks: undefined;
  Scan: undefined;
  Settings: undefined;
  Acknowledgements: undefined;
  /** Sheet for logging a shot. */
  LogDose: undefined;
  /** Pick home or gym and a level. */
  StrengthPlan: undefined;
  /** A workout's moves before starting it. */
  Workout: { workout: import('./lib/strength').WorkoutKey };
  /** How to do one move. */
  Move: { ex: string; rx?: import('./lib/strength').Rx; sets?: number };
  /** The workout, set by set. */
  Player: { workout: import('./lib/strength').WorkoutKey };
  WorkoutDone: { workout: import('./lib/strength').WorkoutKey; minutes: number; sets: number; moves: number };
  /** The muscle check: intro, 30-second chair stand, counts, waist, then the saved result. */
  CheckIntro: { from: 'onboarding' | 'app' };
  CheckTimer: { from: 'onboarding' | 'app' };
  CheckCount: { from: 'onboarding' | 'app' };
  CheckPushups: { from: 'onboarding' | 'app'; chair: number };
  CheckWaist: { from: 'onboarding' | 'app'; chair: number; pushups: number | null; style: 'knees' | 'toes' | null };
  CheckResult: { from: 'onboarding' | 'app'; id: string };
  CheckTrend: undefined;
  /** Eating on a side-effect day: gentle protein, or fibre and fluids. */
  EatGentle: { kind: 'nausea' | 'constipation' };
  /** Maintenance mode: start it, or adjust the range and turn it off. */
  Maintenance: undefined;
  /** A progress card to share. */
  Share: undefined;
  /** Where Keep's health guidance comes from; `topic` puts the sources for the tip that linked here first. */
  Sources: { topic?: import('./lib/sources').TopicId } | undefined;
  /** Saved meals, one tap to log again. */
  MyFoods: undefined;
  /** The doctor visit report: pick a range and sections, then share a PDF. */
  Report: undefined;
  /** Sheet for logging how someone feels; `preset` pre-selects a symptom tapped on Today. */
  SideEffects: { preset?: import('./store').Symptom } | undefined;
};

/** Props for a tab screen: it can switch tabs and also open root screens such as Scan or Settings. */
export type TabProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;
