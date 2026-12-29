export type AppLanguage = 'en' | 'hi' | 'pa';
export type ThemeMode = 'light' | 'dark';

export type ChannelSupportStatus = 'VERIFIED' | 'UNSUPPORTED' | 'UNKNOWN';
export type PaymentChannel = 'USSD_99' | 'IVR_123PAY';

export type HealthStatus =
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'NEEDS_PERMISSION'
  | 'NOT_VERIFIED';

export type TxnState =
  | 'NOT_STARTED'
  | 'INITIATED'
  | 'AWAITING_CONFIRMATION'
  | 'SUCCESS'
  | 'FAILED'
  | 'PENDING'
  | 'REVERSED'
  | 'UNKNOWN';

export type SimSimulationMode = 'DUAL_SIM' | 'SINGLE_SIM' | 'MISSING_SIM' | 'NO_SIGNAL';

export interface SimInfo {
  slotIndex: 1 | 2;
  carrierName: string;
  countryIso: string;
  isRegistered: boolean;
  signalStrength: 'GOOD' | 'WEAK' | 'NONE';
  isDefaultVoice: boolean;
  isSimulated: boolean;
  maskedLabel?: string;
}

export interface ChannelSupportInfo {
  status: ChannelSupportStatus;
  dialCode?: string;
  phoneNumber?: string | null;
  notes?: string;
}

export interface BankConfig {
  id: string;
  name: string;
  shortCode: string;
  ifscPrefix: string;
  channels: {
    ussd99: ChannelSupportInfo;
    ivr123Pay: ChannelSupportInfo;
  };
}

export interface BankCatalog {
  schemaVersion: string;
  lastUpdated: string;
  disclaimer: string;
  banks: BankConfig[];
}

export interface NetworkSnapshot {
  isConnected: boolean;
  type: string;
  isCellularAvailable: boolean;
  isMobileDataEnabled: boolean | null;
  checkedAt: number;
}

export interface HealthCheckItem {
  id: string;
  label: string;
  status: HealthStatus;
  detail: string;
}

export interface TransactionRecord {
  id: string;
  referenceId?: string | null;
  utr?: string | null;
  channel: PaymentChannel;
  bankId: string;
  bankName: string;
  simSlot?: 1 | 2 | null;
  amountInr?: number | null;
  payeeHint?: string | null;
  state: TxnState;
  sourceEvidence?: 'MANUAL' | 'SMS_PASTE' | null;
  evidenceHash?: string | null;
  notes?: string | null;
  createdAt: number;
  updatedAt: number;
}

export type RootStackParamList = {
  Onboarding: undefined;
  Home: undefined;
  HealthCheck: undefined;
  PayFlow: undefined;
  TransactionStatus: { transactionId?: string } | undefined;
  History: undefined;
  Settings: undefined;
};
