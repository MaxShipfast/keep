/**
 * "Where did you hear about Keep?", asked once right after the account is made. It has to be asked:
 * posts, groups and word of mouth leave no trace in the App Store, so self-reported is the only way
 * to see which channels bring people in.
 */

export type HeardFromKey =
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'app_store'
  | 'friend'
  | 'community'
  | 'doctor'
  | 'other';

export type HeardFromOption = {
  key: HeardFromKey;
  /** What the row says. */
  label: string;
  /** The channel as it goes on the RevenueCat customer record (its media source attribute). */
  source: string;
};

export const HEARD_FROM: readonly HeardFromOption[] = [
  { key: 'tiktok', label: 'TikTok', source: 'TikTok' },
  { key: 'instagram', label: 'Instagram', source: 'Instagram' },
  { key: 'facebook', label: 'Facebook', source: 'Facebook' },
  { key: 'youtube', label: 'YouTube', source: 'YouTube' },
  { key: 'app_store', label: 'App Store search', source: 'App Store search' },
  { key: 'friend', label: 'A friend or family member', source: 'Friend or family' },
  { key: 'community', label: 'Reddit or a Facebook group', source: 'Reddit or Facebook group' },
  { key: 'doctor', label: 'My doctor or clinic', source: 'Doctor or clinic' },
  { key: 'other', label: 'Other', source: 'Other' },
];

/**
 * On from 1.1.1. Shipping it also needs the App Privacy label (Other Data, linked, not tracking)
 * and the privacy policy sentence (STORE_LISTING §12) in place before the version is submitted.
 */
export const ASK_HEARD_FROM = true;

/** Longest answer typed after "Other". */
export const OTHER_MAX = 40;

const OTHER = HEARD_FROM.find((o) => o.key === 'other')!;

/** The options in a fresh random order with "Other" last, so the top rows don't collect extra answers. */
export function heardFromOrder(random: () => number = Math.random): HeardFromOption[] {
  const presets = HEARD_FROM.filter((o) => o !== OTHER);
  for (let i = presets.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [presets[i], presets[j]] = [presets[j], presets[i]];
  }
  return [...presets, OTHER];
}

/** What someone typed after "Other", tidied; null when there's nothing left. */
export function cleanOther(text: string): string | null {
  const t = text.replace(/\s+/g, ' ').trim().slice(0, OTHER_MAX).trim();
  return t || null;
}

/** What RevenueCat gets: the channel for its charts, and the answer in the person's own words. */
export function heardFromAttribution(key: HeardFromKey, other: string | null): { mediaSource: string; answer: string } {
  const option = HEARD_FROM.find((o) => o.key === key) ?? OTHER;
  return { mediaSource: option.source, answer: option === OTHER && other ? other : option.label };
}
