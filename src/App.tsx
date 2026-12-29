import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from './state/useAppStore';
import { AppNavigator } from './ui/navigation/AppNavigator';

export default function App() {
  const themeMode = useAppStore((s) => s.themeMode);

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <AppNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
