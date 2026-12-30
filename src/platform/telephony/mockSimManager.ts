import { SimInfo, SimSimulationMode } from '../../domain/model/models';
import { SimManager } from './telephonyContracts';

const SIM_PROFILES_BY_MODE: Record<SimSimulationMode, SimInfo[]> = {
  DUAL_SIM: [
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
  ],
  SINGLE_SIM: [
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
  ],
  MISSING_SIM: [],
  NO_SIGNAL: [
    {
      slotIndex: 1,
      carrierName: 'Airtel (Simulated)',
      countryIso: 'IN',
      isRegistered: false,
      signalStrength: 'NONE',
      isDefaultVoice: true,
      isSimulated: true,
      maskedLabel: 'SIM 1 • No Signal',
    },
  ],
};

export function getSimulatedSimsForMode(mode: SimSimulationMode): SimInfo[] {
  return SIM_PROFILES_BY_MODE[mode].map((sim) => ({ ...sim }));
}

export class MockSimManager implements SimManager {
  readonly isSimulated = true;
  private mode: SimSimulationMode;

  constructor(initialMode: SimSimulationMode = 'DUAL_SIM') {
    this.mode = initialMode;
  }

  getSimulationMode(): SimSimulationMode {
    return this.mode;
  }

  setSimulationMode(mode: SimSimulationMode): void {
    this.mode = mode;
  }

  async getAvailableSims(): Promise<SimInfo[]> {
    return getSimulatedSimsForMode(this.mode);
  }

  async getSimBySlot(slot: 1 | 2 | null): Promise<SimInfo | null> {
    if (slot === null) {
      return null;
    }
    const sims = getSimulatedSimsForMode(this.mode);
    return sims.find((sim) => sim.slotIndex === slot) ?? null;
  }
}

export const defaultSimManager = new MockSimManager('DUAL_SIM');
