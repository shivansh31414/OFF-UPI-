import { create } from 'zustand';
import { listBanks } from '../data/repo/bankCatalogRepo';
import {
  AppLanguage,
  BankConfig,
  HealthCheckItem,
  NetworkSnapshot,
  SimInfo,
  SimSimulationMode,
  ThemeMode,
  TransactionRecord,
} from '../domain/model/models';
import {
  defaultSimManager,
  getSimulatedSimsForMode,
} from '../platform/telephony/mockSimManager';

const initialBanks = listBanks();
const initialSims = getSimulatedSimsForMode(defaultSimManager.getSimulationMode());

interface AppState {
  hasCompletedOnboarding: boolean;
  language: AppLanguage;
  themeMode: ThemeMode;
  simSimulationMode: SimSimulationMode;
  availableSims: SimInfo[];
  selectedSimSlot: 1 | 2 | null;
  banks: BankConfig[];
  selectedBankId: string | null;
  networkSnapshot: NetworkSnapshot;
  healthChecks: HealthCheckItem[];
  recentTransactions: TransactionRecord[];
  biometricLockEnabled: boolean;
  voiceGuidanceEnabled: boolean;

  completeOnboarding: () => void;
  setLanguage: (language: AppLanguage) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  setSelectedSimSlot: (slot: 1 | 2 | null) => void;
  setSelectedBankId: (bankId: string | null) => void;
  setSimSimulationMode: (mode: SimSimulationMode) => void;
  setNetworkSnapshot: (snapshot: NetworkSnapshot) => void;
  setHealthChecks: (checks: HealthCheckItem[]) => void;
  setRecentTransactions: (records: TransactionRecord[]) => void;
  setBiometricLockEnabled: (enabled: boolean) => void;
  setVoiceGuidanceEnabled: (enabled: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  hasCompletedOnboarding: false,
  language: 'en',
  themeMode: 'light',
  simSimulationMode: defaultSimManager.getSimulationMode(),
  availableSims: initialSims,
  selectedSimSlot: initialSims[0]?.slotIndex ?? null,
  banks: initialBanks,
  selectedBankId: initialBanks[0]?.id ?? null,
  networkSnapshot: {
    isConnected: false,
    type: 'unknown',
    isCellularAvailable: true,
    isMobileDataEnabled: false,
    checkedAt: Date.now(),
  },
  healthChecks: [],
  recentTransactions: [],
  biometricLockEnabled: false,
  voiceGuidanceEnabled: false,

  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  setLanguage: (language) => set({ language }),
  setThemeMode: (themeMode) => set({ themeMode }),
  toggleThemeMode: () =>
    set((state) => ({ themeMode: state.themeMode === 'light' ? 'dark' : 'light' })),
  setSelectedSimSlot: (selectedSimSlot) => set({ selectedSimSlot }),
  setSelectedBankId: (selectedBankId) => set({ selectedBankId }),
  setSimSimulationMode: (simSimulationMode) =>
    set((state) => {
      defaultSimManager.setSimulationMode(simSimulationMode);
      const nextSims = getSimulatedSimsForMode(simSimulationMode);
      const currentSlotStillExists =
        state.selectedSimSlot !== null &&
        nextSims.some((sim) => sim.slotIndex === state.selectedSimSlot);
      return {
        simSimulationMode,
        availableSims: nextSims,
        selectedSimSlot: currentSlotStillExists
          ? state.selectedSimSlot
          : (nextSims[0]?.slotIndex ?? null),
      };
    }),
  setNetworkSnapshot: (networkSnapshot) => set({ networkSnapshot }),
  setHealthChecks: (healthChecks) => set({ healthChecks }),
  setRecentTransactions: (recentTransactions) => set({ recentTransactions }),
  setBiometricLockEnabled: (biometricLockEnabled) => set({ biometricLockEnabled }),
  setVoiceGuidanceEnabled: (voiceGuidanceEnabled) => set({ voiceGuidanceEnabled }),
}));
