import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../domain/model/models';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { HealthCheckScreen } from '../screens/HealthCheckScreen';
import { PayFlowScreen } from '../screens/PayFlowScreen';
import { TransactionStatusScreen } from '../screens/TransactionStatusScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const hasCompletedOnboarding = useAppStore((s) => s.hasCompletedOnboarding);
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  return (
    <Stack.Navigator
      initialRouteName={hasCompletedOnboarding ? 'Home' : 'Onboarding'}
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.textPrimary,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="HealthCheck"
        component={HealthCheckScreen}
        options={{ title: 'Health Check' }}
      />
      <Stack.Screen
        name="PayFlow"
        component={PayFlowScreen}
        options={{ title: 'Pay Offline' }}
      />
      <Stack.Screen
        name="TransactionStatus"
        component={TransactionStatusScreen}
        options={{ title: 'Transaction Status' }}
      />
      <Stack.Screen
        name="History"
        component={HistoryScreen}
        options={{ title: 'History' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Stack.Navigator>
  );
}
