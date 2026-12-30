import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  AppLanguage,
  SimSimulationMode,
  ThemeMode,
} from '../../domain/model/models';

const PREFS_KEY = 'setupay.user_prefs.v1';
const BIOMETRIC_LOCK_KEY = 'setupay.biometric_lock_enabled';

export interface PersistedUserPrefs {
  hasCompletedOnboarding: boolean;
  language: AppLanguage;
  themeMode: ThemeMode;
  simSimulationMode: SimSimulationMode;
  selectedSimSlot: 1 | 2 | null;
  selectedBankId: string | null;
  voiceGuidanceEnabled: boolean;
  biometricLockEnabled: boolean;
}

export const DEFAULT_USER_PREFS: PersistedUserPrefs = {
  hasCompletedOnboarding: false,
  language: 'en',
  themeMode: 'light',
  simSimulationMode: 'DUAL_SIM',
  selectedSimSlot: 1,
  selectedBankId: 'sbi',
  voiceGuidanceEnabled: false,
  biometricLockEnabled: false,
};

export async function loadUserPrefs(): Promise<PersistedUserPrefs> {
  let stored: Partial<PersistedUserPrefs> = {};
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (raw) {
      stored = JSON.parse(raw) as Partial<PersistedUserPrefs>;
    }
  } catch {
    stored = {};
  }

  let biometricLockEnabled = false;
  try {
    const bioRaw = await SecureStore.getItemAsync(BIOMETRIC_LOCK_KEY);
    biometricLockEnabled = bioRaw === 'true';
  } catch {
    biometricLockEnabled = false;
  }

  return {
    ...DEFAULT_USER_PREFS,
    ...stored,
    biometricLockEnabled,
  };
}

export async function saveUserPrefs(
  patch: Partial<Omit<PersistedUserPrefs, 'biometricLockEnabled'>>,
): Promise<void> {
  try {
    const currentRaw = await AsyncStorage.getItem(PREFS_KEY);
    const current = currentRaw ? (JSON.parse(currentRaw) as Partial<PersistedUserPrefs>) : {};
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // Non-fatal in environments without AsyncStorage backing.
  }
}

export async function saveBiometricLockPreference(enabled: boolean): Promise<void> {
  try {
    await SecureStore.setItemAsync(BIOMETRIC_LOCK_KEY, enabled ? 'true' : 'false');
  } catch {
    // Non-fatal in web/test environments without SecureStore.
  }
}
