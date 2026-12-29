import { create } from 'zustand';
import bankCatalogJson from '../../assets/banks_compatibility.json';
import {
  AppLanguage,
  BankCatalog,
  BankConfig,
  HealthCheckItem,
  NetworkSnapshot,
  SimInfo,
  SimSimulationMode,
  ThemeMode,
  TransactionRecord,
} from '../domain/model/models';

const initialCatalog = bankCatalogJson as BankCatalog;

/**
 * Phase 1 default simulated SIM profiles.
 * In Phase 2, these move behind TelephonyContracts + mockSimManager.ts.
 */
export const PHASE1_SIM_PROFILES: SimInfo[] = [
  {
    slotIndex: 1,
    carrierName: 'Airtel (Simulated)',
    countryIso: 'IN',
    isRegistered: true,
    signalStrength: 'GOOD',
    isDefaultVoice: true,
    isSimulated: true,
    maskedLabel: 'SIM 1 • Primary',
  },
  {
    slotIndex: 2,
    carrierName: 'Jio (Simulated)',
    countryIso: 'IN',
    isRegistered: true,
    signalStrength: 'WEAK',
    isDefaultVoice: false,
    isSimulated: true,
    maskedLabel: 'SIM 2 • Secondary',
  },
];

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
}

export const useAppStore = create<AppState>((set) => ({
  hasCompletedOnboarding: false,
  language: 'en',
  themeMode: 'light',
  simSimulationMode: 'DUAL_SIM',
  availableSims: PHASE1_SIM_PROFILES,
  selectedSimSlot: 1,
  banks: initialCatalog.banks,
  selectedBankId: initialCatalog.banks[0]?.id ?? null,
  networkSnapshot: {
    isConnected: false,
    type: 'unknown',
    isCellularAvailable: true,
    isMobileDataEnabled: false,
    checkedAt: Date.now(),
  },
  healthChecks: [],
  recentTransactions: [],

  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  setLanguage: (language) => set({ language }),
  setThemeMode: (themeMode) => set({ themeMode }),
  toggleThemeMode: () =>
    set((state) => ({ themeMode: state.themeMode === 'light' ? 'dark' : 'light' })),
  setSelectedSimSlot: (selectedSimSlot) => set({ selectedSimSlot }),
  setSelectedBankId: (selectedBankId) => set({ selectedBankId }),
  setSimSimulationMode: (simSimulationMode) => set({ simSimulationMode }),
  setNetworkSnapshot: (networkSnapshot) => set({ networkSnapshot }),
  setHealthChecks: (healthChecks) => set({ healthChecks }),
  setRecentTransactions: (recentTransactions) => set({ recentTransactions }),
}));
