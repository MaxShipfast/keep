import React, { useEffect, useState } from 'react';
import { NavigationContainer, DefaultTheme, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { AppState, View } from 'react-native';
import {
  useFonts,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { colors } from './src/theme';
import { useStore } from './src/store';
import { initAnalytics, track } from './src/lib/analytics';
import { initPurchases } from './src/lib/purchases';
import { useFirstSessionUpdate } from './src/lib/updates';
import type { RootStackParamList } from './src/nav';
import { WelcomeScreen, ComputingScreen, RevealScreen, ProjectionScreen } from './src/screens/OnboardingScreens';
import {
  QuizMedScreen,
  QuizShotScreen,
  QuizPillTimeScreen,
  QuizAboutScreen,
  QuizWeightScreen,
  QuizTargetScreen,
  QuizTrainScreen,
  QuizGoalScreen,
  HeardFromScreen,
} from './src/screens/QuizScreens';
import { SignInScreen, SavePlanScreen, SaveProgressScreen } from './src/screens/AuthScreens';
import { RemindersScreen } from './src/screens/RemindersScreen';
import { schedulePush, recordPro, watchAppleRevocation, accountRequired, hasStoredSession, onSessionEnded } from './src/lib/sync';
import { rescheduleReminders } from './src/lib/reminders';
import { PaywallScreen } from './src/screens/PaywallScreen';
import { MainTabs } from './src/screens/MainTabs';
import { GuardScreen } from './src/screens/GuardScreen';
import { StreaksScreen } from './src/screens/StreaksScreen';
import { ScanScreen } from './src/screens/ScanScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { AcknowledgementsScreen } from './src/screens/AcknowledgementsScreen';
import { SourcesScreen } from './src/screens/SourcesScreen';
import { ReportScreen } from './src/screens/ReportScreen';
import { MyFoodsScreen } from './src/screens/MyFoodsScreen';
import { EatGentleScreen } from './src/screens/EatGentleScreen';
import { MaintenanceScreen } from './src/screens/MaintenanceScreen';
import { ShareScreen } from './src/screens/ShareScreen';
import { LogDoseScreen } from './src/screens/LogDoseScreen';
import { SideEffectsScreen } from './src/screens/SideEffectsScreen';
import { MoveScreen, PlayerScreen, StrengthPlanScreen, WorkoutDoneScreen, WorkoutScreen } from './src/screens/WorkoutScreens';
import {
  CheckCountScreen,
  CheckIntroScreen,
  CheckPushupsScreen,
  CheckResultScreen,
  CheckTimerScreen,
  CheckTrendScreen,
  CheckWaistScreen,
} from './src/screens/CheckScreens';

const Stack = createNativeStackNavigator<RootStackParamList>();

// The splash screen stays up until the first screen can show (fonts, saved state, account check,
// and on a first session a waiting over-the-air update), instead of a blank screen in between.
SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.ground, card: colors.ground, text: colors.text, primary: colors.blue },
};

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  const onboarded = useStore((s) => s.profile.onboarded);
  const entitled = useStore((s) => s.entitled);
  // The persisted store loads from AsyncStorage asynchronously. Mounting the navigator before that
  // finishes picks the initial route from default state, so a paid user could land on Welcome.
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  // Everyone needs an account: whether this phone holds a session decides the first screen.
  const [hasAccount, setHasAccount] = useState<boolean | null>(accountRequired ? null : true);
  const navRef = useNavigationContainerRef<RootStackParamList>();
  // Before onboarding is done, launch waits briefly for a new over-the-air update (lib/updates).
  const updateSettled = useFirstSessionUpdate(hydrated && !onboarded);
  const ready = fontsLoaded && hydrated && hasAccount !== null && updateSettled;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  useEffect(() => {
    const unsubHydration = useStore.persist.onFinishHydration(() => setHydrated(true));
    if (useStore.persist.hasHydrated()) setHydrated(true);
    // Last-resort gate: storage reads can't reject (see persistStorage), but a hung read must
    // still never leave the user on a blank screen.
    const gateTimer = setTimeout(() => {
      setHydrated(true);
      setHasAccount((v) => v ?? false);
    }, 4000);
    // And the splash screen never outstays a stuck launch.
    const splashTimer = setTimeout(() => SplashScreen.hide(), 10000);
    initAnalytics();
    track('app_open');
    let reminderTimer: ReturnType<typeof setTimeout> | null = null;
    // Best-effort cloud backup on every local change (no-op when signed out).
    const unsub = useStore.subscribe((s, prev) => {
      schedulePush(() => ({
        profile: s.profile,
        mealsByDate: s.mealsByDate,
        liftDates: s.liftDates,
        weighIns: s.weighIns,
        doseLogs: s.doseLogs,
        sideEffects: s.sideEffects,
        skippedShots: s.skippedShots,
        strengthPlan: s.strengthPlan,
        sessions: s.sessions,
        muscleChecks: s.muscleChecks,
        myFoods: s.myFoods,
        reportQuestions: s.reportQuestions,
        waterByDate: s.waterByDate,
        maintenance: s.maintenance,
      }));
      // Lifecycle email needs to know who is Pro (no-op when signed out).
      if (s.entitled !== prev.entitled) recordPro(s.entitled).catch(() => {});
      if (
        s.mealsByDate !== prev.mealsByDate ||
        s.entitled !== prev.entitled ||
        s.remindersOn !== prev.remindersOn ||
        s.trialEndsAt !== prev.trialEndsAt ||
        s.muscleChecks !== prev.muscleChecks ||
        s.doseLogs !== prev.doseLogs ||
        s.maintenance !== prev.maintenance ||
        s.profile !== prev.profile
      ) {
        if (reminderTimer) clearTimeout(reminderTimer);
        reminderTimer = setTimeout(() => rescheduleReminders().catch(() => {}), 1500);
      }
    });
    // Today's reminders depend on the date and the grams logged, so refresh them on every return.
    const appStateSub = AppState.addEventListener('change', (next) => {
      if (next === 'active') rescheduleReminders().catch(() => {});
    });
    const unwatchApple = watchAppleRevocation();
    if (accountRequired) hasStoredSession().then(setHasAccount);
    // Signed out without tapping Sign out (Apple ID access revoked, session refused): log in again.
    const unwatchSession = onSessionEnded(() => {
      // Before the navigator is up (a refused session found at launch), this picks the first screen.
      setHasAccount(false);
      if (navRef.isReady()) navRef.reset({ index: 0, routes: [{ name: 'SignIn' }] });
    });
    return () => {
      unsub();
      appStateSub.remove();
      if (reminderTimer) clearTimeout(reminderTimer);
      unwatchApple();
      unwatchSession();
      unsubHydration();
      clearTimeout(gateTimer);
      clearTimeout(splashTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // RevenueCat starts only after the saved state has loaded: hydration overwrites `entitled`
  // with the stored value, which would clobber a fresher answer from the store.
  useEffect(() => {
    if (!hydrated) return;
    initPurchases((v, trialEndsAt) => {
      useStore.getState().setEntitled(v);
      useStore.getState().setTrialEndsAt(trialEndsAt);
    });
    rescheduleReminders().catch(() => {});
  }, [hydrated]);

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
  }

  // Onboarded but signed out (an earlier build, or the session ended) logs in first. Onboarded but
  // not entitled (subscription lapsed, or RevenueCat found no purchase on this device) goes straight
  // back to the hard paywall instead of redoing the quiz.
  const initialRoute: keyof RootStackParamList = !onboarded ? 'Welcome' : !hasAccount ? 'SignIn' : entitled ? 'Home' : 'Paywall';

  return (
    <NavigationContainer ref={navRef} theme={theme}>
      <StatusBar style="dark" />
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.ground },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="SignIn" component={SignInScreen} />
        <Stack.Screen name="QuizMed" component={QuizMedScreen} />
        <Stack.Screen name="QuizShot" component={QuizShotScreen} />
        <Stack.Screen name="QuizPillTime" component={QuizPillTimeScreen} />
        <Stack.Screen name="QuizAbout" component={QuizAboutScreen} />
        <Stack.Screen name="QuizWeight" component={QuizWeightScreen} />
        <Stack.Screen name="QuizTarget" component={QuizTargetScreen} />
        <Stack.Screen name="QuizTrain" component={QuizTrainScreen} />
        <Stack.Screen name="QuizGoal" component={QuizGoalScreen} />
        <Stack.Screen name="Computing" component={ComputingScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="SavePlan" component={SavePlanScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="HeardFrom" component={HeardFromScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Reveal" component={RevealScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Projection" component={ProjectionScreen} />
        <Stack.Screen name="Paywall" component={PaywallScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="SaveProgress" component={SaveProgressScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Reminders" component={RemindersScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Home" component={MainTabs} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Guard" component={GuardScreen} />
        <Stack.Screen name="Streaks" component={StreaksScreen} />
        <Stack.Screen name="Scan" component={ScanScreen} options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Acknowledgements" component={AcknowledgementsScreen} />
        <Stack.Screen name="Sources" component={SourcesScreen} />
        <Stack.Screen name="Report" component={ReportScreen} />
        <Stack.Screen name="MyFoods" component={MyFoodsScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="EatGentle" component={EatGentleScreen} />
        <Stack.Screen name="Maintenance" component={MaintenanceScreen} />
        <Stack.Screen name="Share" component={ShareScreen} />
        <Stack.Screen name="LogDose" component={LogDoseScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="SideEffects" component={SideEffectsScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="StrengthPlan" component={StrengthPlanScreen} />
        <Stack.Screen name="Workout" component={WorkoutScreen} />
        <Stack.Screen name="Move" component={MoveScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Player" component={PlayerScreen} options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="WorkoutDone" component={WorkoutDoneScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="CheckIntro" component={CheckIntroScreen} />
        <Stack.Screen name="CheckTimer" component={CheckTimerScreen} />
        <Stack.Screen name="CheckCount" component={CheckCountScreen} />
        <Stack.Screen name="CheckPushups" component={CheckPushupsScreen} />
        <Stack.Screen name="CheckWaist" component={CheckWaistScreen} />
        <Stack.Screen name="CheckResult" component={CheckResultScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="CheckTrend" component={CheckTrendScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
