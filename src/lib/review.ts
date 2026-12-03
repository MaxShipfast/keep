import { Platform } from 'react-native';
import * as StoreReview from 'expo-store-review';
import { useStore } from '../store';
import { designCapture } from './designCapture';
import { track } from './analytics';

/** Keep's "Write a review" page in the App Store, for the Settings row. */
export const WRITE_REVIEW_URL = 'https://apps.apple.com/app/id6802938944?action=write-review';

/** Keep asks at most this often. iOS also caps the prompt at 3 a year and decides if it shows. */
export const REVIEW_GAP_DAYS = 120;
/** Different days with a meal or a workout logged before Keep asks, so never on day one. */
export const REVIEW_MIN_ACTIVE_DAYS = 2;

const DAY_MS = 24 * 3600 * 1000;

/** The wins that may be followed by Apple's rating prompt. */
export type ReviewMoment = 'goal_hit' | 'workout_done';

type ReviewInput = {
  entitled: boolean;
  reviewAskedAt: number | null;
  mealsByDate: Record<string, readonly unknown[]>;
  liftDates: Record<string, true>;
};

/** How many different days have a meal or a workout logged. */
export function activeDays(s: Pick<ReviewInput, 'mealsByDate' | 'liftDates'>): number {
  const days = new Set<string>();
  for (const [key, meals] of Object.entries(s.mealsByDate)) if (meals.length > 0) days.add(key);
  for (const key of Object.keys(s.liftDates)) days.add(key);
  return days.size;
}

/**
 * Whether a win is a good moment for Apple's rating prompt: someone with Keep Pro who has used Keep
 * on at least two different days and hasn't been asked in the last REVIEW_GAP_DAYS.
 */
export function reviewDue(s: ReviewInput, now: number = Date.now()): boolean {
  if (!s.entitled) return false;
  if (s.reviewAskedAt !== null && now - s.reviewAskedAt < REVIEW_GAP_DAYS * DAY_MS) return false;
  return activeDays(s) >= REVIEW_MIN_ACTIVE_DAYS;
}

let pending: ReturnType<typeof setTimeout> | null = null;

/**
 * Apple's own rating prompt, shortly after a win so the win shows first (the goal ring filling up,
 * the "Session done" screen). Never from a button. iOS decides whether it really appears, and it
 * never does in TestFlight, where Keep doesn't count it as asked.
 */
export function askForReviewSoon(moment: ReviewMoment, delayMs = 1500): void {
  if (Platform.OS !== 'ios' || designCapture || pending) return;
  if (!reviewDue(useStore.getState())) return;
  pending = setTimeout(async () => {
    pending = null;
    try {
      if (!(await StoreReview.isAvailableAsync())) return;
      const st = useStore.getState();
      if (!reviewDue(st)) return;
      st.setReviewAskedAt(Date.now());
      track('review_prompt', { moment });
      await StoreReview.requestReview();
    } catch {
      // A rating prompt is never worth an error.
    }
  }, delayMs);
}
