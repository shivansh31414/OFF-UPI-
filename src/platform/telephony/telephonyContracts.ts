import { NetworkSnapshot, SimInfo, SimSimulationMode } from '../../domain/model/models';

export interface DialLaunchResult {
  launched: boolean;
  uri: string;
  error?: string;
}

/**
 * Abstraction for SIM slot discovery and selection.
 * Backed by mockSimManager.ts in Expo Go and Jest tests.
 * A real native Android SubscriptionManager module can satisfy this contract in EAS/dev builds.
 */
export interface SimManager {
  readonly isSimulated: boolean;
  getSimulationMode(): SimSimulationMode;
  setSimulationMode(mode: SimSimulationMode): void;
  getAvailableSims(): Promise<SimInfo[]>;
  getSimBySlot(slot: 1 | 2 | null): Promise<SimInfo | null>;
}

/**
 * Abstraction for connectivity and cellular availability monitoring.
 */
export interface NetworkMonitor {
  getSnapshot(): Promise<NetworkSnapshot>;
  subscribe(listener: (snapshot: NetworkSnapshot) => void): () => void;
}

/**
 * Launches *99# USSD via the native dialer (ACTION_DIAL, no CALL_PHONE permission).
 * Full implementation lands in Phase 3.
 */
export interface UssdLauncher {
  canLaunch(): Promise<boolean>;
  launch(dialCode?: string): Promise<DialLaunchResult>;
}

/**
 * Launches UPI 123PAY IVR via the native dialer (ACTION_DIAL, no CALL_PHONE permission).
 * Full implementation lands in Phase 3.
 */
export interface IvrLauncher {
  canLaunch(phoneNumber?: string | null): Promise<boolean>;
  launch(phoneNumber: string): Promise<DialLaunchResult>;
}
