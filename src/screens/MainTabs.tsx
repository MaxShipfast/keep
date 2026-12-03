import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors } from '../theme';
import { KeepTabBar } from '../components/TabBar';
import { HomeScreen } from './HomeScreen';
import { ProgressScreen } from './ProgressScreen';
import { StrengthScreen } from './StrengthScreen';
import { MedsScreen } from './MedsScreen';
import type { TabParamList } from '../nav';

const Tab = createBottomTabNavigator<TabParamList>();

/** Today · Progress · Scan · Strength · Meds. Screens pushed from a tab (Guard, Settings, Scan) cover the bar. */
export function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <KeepTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.ground } }}
    >
      <Tab.Screen name="Today" component={HomeScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Strength" component={StrengthScreen} />
      <Tab.Screen name="Meds" component={MedsScreen} />
    </Tab.Navigator>
  );
}
