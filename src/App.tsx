import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { getDatabase } from './data/db/database';
import { refreshRecentTransactions } from './data/repo/transactionRepo';
import { loadUserPrefs } from './data/prefs/userPrefsStore';
import { initI18n } from './i18n';
import { authenticateWithBiometrics } from './platform/security/biometricGate';
import { useAppStore } from './state/useAppStore';
import { AppNavigator } from './ui/navigation/AppNavigator';
import { PrimaryButton, StatusPill } from './ui/components/CommonComponents';
import { getTheme } from './ui/theme/theme';

export default function App() {
  const themeMode = useAppStore((s) => s.themeMode);
  const biometricLockEnabled = useAppStore((s) => s.biometricLockEnabled);
  const theme = getTheme(themeMode);

  const [isHydrated, setIsHydrated] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const runUnlock = useCallback(async () => {
    setUnlockError(null);
    const result = await authenticateWithBiometrics('Unlock SetuPay OFFNET UPI');
    if (result.success) {
      setIsLocked(false);
    } else {
      setUnlockError(result.error ?? 'Authentication failed.');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const prefs = await loadUserPrefs();
        initI18n(prefs.language);

        const store = useAppStore.getState();
        store.setLanguage(prefs.language);
        store.setThemeMode(prefs.themeMode);
        store.setSimSimulationMode(prefs.simSimulationMode);
        if (prefs.selectedBankId) {
          store.setSelectedBankId(prefs.selectedBankId);
        }
        if (prefs.selectedSimSlot !== null && prefs.simSimulationMode !== 'MISSING_SIM') {
          store.setSelectedSimSlot(prefs.selectedSimSlot);
        }
        store.setVoiceGuidanceEnabled(prefs.voiceGuidanceEnabled);
        store.setBiometricLockEnabled(prefs.biometricLockEnabled);
        if (prefs.hasCompletedOnboarding) {
          store.completeOnboarding();
        }

        await getDatabase().catch(() => null);
        await refreshRecentTransactions(20).catch(() => []);

        if (mounted && prefs.biometricLockEnabled) {
          setIsLocked(true);
          void runUnlock();
        }
      } finally {
        if (mounted) {
          setIsHydrated(true);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [runUnlock]);

  return (
    <SafeAreaProvider>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      {isHydrated && isLocked && biometricLockEnabled ? (
        <SafeAreaView style={[styles.lockSafe, { backgroundColor: theme.colors.background }]}>
          <View style={styles.lockCard}>
            <StatusPill label="LOCKED" tone="primary" theme={theme} />
            <Text style={[theme.typography.heading, { color: theme.colors.textPrimary, marginTop: 12 }]}>
              SetuPay is Locked
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 8 }]}>
              Authenticate with your device biometrics or passcode to view your offline UPI
              journal.
            </Text>
            {unlockError && (
              <Text style={[theme.typography.caption, { color: theme.colors.dangerText, marginTop: 8 }]}>
                {unlockError}
              </Text>
            )}
            <PrimaryButton
              title="Unlock App"
              onPress={() => void runUnlock()}
              theme={theme}
              style={styles.unlockBtn}
            />
          </View>
        </SafeAreaView>
      ) : (
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  lockSafe: { flex: 1, justifyContent: 'center', padding: 24 },
  lockCard: { alignItems: 'flex-start' },
  unlockBtn: { marginTop: 20, alignSelf: 'stretch' },
});
