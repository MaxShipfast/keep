import { useEffect, useRef, useState } from 'react';
import { Image } from 'react-native';
import * as Updates from 'expo-updates';
import { colors } from '../theme';
import { track } from './analytics';

/**
 * Over-the-air updates in a new user's first session.
 *
 * expo-updates checks for an update on every launch but doesn't wait for it (fallbackToCacheTimeout
 * is 0), so a new update downloads in the background and only runs from the next cold start. For a
 * returning user that's a launch later and nobody notices. For someone who just installed Keep from
 * an ad, the whole first session (quiz, account, paywall) would run the JavaScript the build shipped
 * with, however many fixes went out since.
 *
 * So until onboarding is done, launch waits for that check (with the splash screen still up) for at
 * most FIRST_SESSION_WAIT_MS, and restarts straight into the update if one came down. With nothing
 * new, the wait is one small request. Onboarded users keep the default: no wait at all.
 */
export const FIRST_SESSION_WAIT_MS = 4000;

/**
 * The restart shows the same picture as the splash screen (app.json: 180 pt icon on the ground
 * colour). Worked out only when a restart happens: the web has no Image.resolveAssetSource, and a
 * call at load time would stop the web preview from starting.
 */
function reloadScreen(): Updates.ReloadScreenOptions {
  const icon = Image.resolveAssetSource?.(require('../../assets/splash-icon.png'));
  return {
    backgroundColor: colors.ground,
    image: icon ? { url: icon.uri, width: 180, height: 180 } : undefined,
    imageResizeMode: 'contain',
    spinner: { enabled: false },
    fade: true,
  };
}

/**
 * True once launch may go on to the first screen. `firstSession` is whether this phone hasn't
 * finished onboarding yet; pass false until the saved state has loaded.
 */
export function useFirstSessionUpdate(firstSession: boolean): boolean {
  const { isStartupProcedureRunning, isUpdatePending, restartCount } = Updates.useUpdates();
  // Only the first JavaScript load of a cold start waits: never again after a restart, so an update
  // can't restart the app in a loop. Development builds and the web have no updates to wait for.
  const [eligible] = useState(() => Updates.isEnabled && !__DEV__ && !Updates.isEmergencyLaunch && restartCount === 0);
  const [timedOut, setTimedOut] = useState(false);
  const restarting = useRef(false);

  useEffect(() => {
    if (!eligible) return;
    const timer = setTimeout(() => setTimedOut(true), FIRST_SESSION_WAIT_MS);
    return () => clearTimeout(timer);
  }, [eligible]);

  const waiting = eligible && firstSession && !timedOut;

  useEffect(() => {
    if (!waiting || !isUpdatePending || restarting.current) return;
    restarting.current = true;
    track('ota_first_session_restart');
    // If the restart can't happen, carry on with this bundle; the update applies next launch.
    Promise.resolve()
      .then(() => Updates.reloadAsync({ reloadScreenOptions: reloadScreen() }))
      .catch(() => setTimedOut(true));
  }, [waiting, isUpdatePending]);

  if (!waiting) return true;
  return !isStartupProcedureRunning && !isUpdatePending;
}
