/**
 * Development-only switch for exporting screens to a designer from the web preview
 * (EXPO_PUBLIC_DESIGN_CAPTURE=1 in a local .env). It stands in for iPhone-only pieces the browser
 * can't show: the Sign in with Apple button, the notification prompt, and the camera.
 * Always false in store builds (__DEV__ is false there).
 */
export const designCapture = __DEV__ && process.env.EXPO_PUBLIC_DESIGN_CAPTURE === '1';

/** Opens the scan screen straight on its result sheet (web preview URL ends with ?scan=result). */
export const designCaptureScanResult =
  designCapture && typeof globalThis.location !== 'undefined' && globalThis.location.search.includes('scan=result');

/**
 * The camera permission the scan screen pretends to have: ?camera=ask shows the message before the
 * iOS prompt, ?camera=off the turned-off state. Without it the camera counts as allowed.
 */
export const designCaptureCamera: 'ask' | 'off' | null = (() => {
  if (!designCapture || typeof globalThis.location === 'undefined') return null;
  const v = new URLSearchParams(globalThis.location.search).get('camera');
  return v === 'ask' || v === 'off' ? v : null;
})();

/** Free-trial days for the mock yearly plan in design exports: ?trial=7 shows the trial-length test's variant. */
export const designCaptureTrialDays: number | null = (() => {
  if (!designCapture || typeof globalThis.location === 'undefined') return null;
  const n = Number(new URLSearchParams(globalThis.location.search).get('trial'));
  return Number.isInteger(n) && n > 0 ? n : null;
})();
