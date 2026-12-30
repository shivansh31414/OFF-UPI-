import {
  BankConfig,
  HealthCheckItem,
  HealthStatus,
  NetworkSnapshot,
  SimInfo,
} from '../../domain/model/models';

export const HEALTH_CHECK_DISCLAIMER =
  'Passing local device diagnostics does not guarantee bank-side or NPCI UPI success. Always verify final transaction status via your bank SMS or statement.';

export interface RunHealthCheckInput {
  selectedSim: SimInfo | null;
  availableSims: SimInfo[];
  network: NetworkSnapshot;
  selectedBank: BankConfig | null;
  canOpenDialer: boolean;
}

export interface HealthCheckResult {
  items: HealthCheckItem[];
  disclaimer: string;
  checkedAt: number;
  summary: {
    available: number;
    unavailable: number;
    notVerified: number;
    needsPermission: number;
  };
}

function summarizeStatuses(items: HealthCheckItem[]): HealthCheckResult['summary'] {
  return items.reduce(
    (acc, item) => {
      switch (item.status) {
        case 'AVAILABLE':
          acc.available += 1;
          break;
        case 'UNAVAILABLE':
          acc.unavailable += 1;
          break;
        case 'NOT_VERIFIED':
          acc.notVerified += 1;
          break;
        case 'NEEDS_PERMISSION':
          acc.needsPermission += 1;
          break;
      }
      return acc;
    },
    { available: 0, unavailable: 0, notVerified: 0, needsPermission: 0 },
  );
}

function evaluateSimPresence(selectedSim: SimInfo | null, availableSims: SimInfo[]): HealthCheckItem {
  if (availableSims.length === 0) {
    return {
      id: 'sim_presence',
      label: 'SIM Slot Presence',
      status: 'UNAVAILABLE',
      detail: 'No SIM detected. Insert your bank-registered SIM to use offline UPI channels.',
    };
  }

  if (!selectedSim) {
    return {
      id: 'sim_presence',
      label: 'SIM Slot Presence',
      status: 'UNAVAILABLE',
      detail: 'No SIM slot is currently selected. Choose a SIM on Home before continuing.',
    };
  }

  const simTag = selectedSim.isSimulated ? ' (simulated)' : '';
  return {
    id: 'sim_presence',
    label: 'SIM Slot Presence',
    status: 'AVAILABLE',
    detail: `SIM ${selectedSim.slotIndex} selected — ${selectedSim.carrierName}${simTag}.`,
  };
}

function evaluateCellularVoice(selectedSim: SimInfo | null): HealthCheckItem {
  if (!selectedSim) {
    return {
      id: 'cellular_voice',
      label: 'Cellular Voice & Signal',
      status: 'UNAVAILABLE',
      detail: 'Cannot evaluate cellular signal without an active SIM selection.',
    };
  }

  if (!selectedSim.isRegistered || selectedSim.signalStrength === 'NONE') {
    return {
      id: 'cellular_voice',
      label: 'Cellular Voice & Signal',
      status: 'UNAVAILABLE',
      detail: `SIM ${selectedSim.slotIndex} is not registered on a cellular network or has no signal.`,
    };
  }

  if (selectedSim.signalStrength === 'WEAK') {
    return {
      id: 'cellular_voice',
      label: 'Cellular Voice & Signal',
      status: 'NOT_VERIFIED',
      detail: `SIM ${selectedSim.slotIndex} has weak signal. USSD (*99#) sessions may time out; consider retrying with stronger reception.`,
    };
  }

  return {
    id: 'cellular_voice',
    label: 'Cellular Voice & Signal',
    status: 'AVAILABLE',
    detail: `SIM ${selectedSim.slotIndex} is registered with good cellular signal.`,
  };
}

function evaluateNetworkState(network: NetworkSnapshot): HealthCheckItem {
  if (!network.isCellularAvailable) {
    return {
      id: 'network_state',
      label: 'Mobile Data / Offline State',
      status: 'NOT_VERIFIED',
      detail: `Connection type is "${network.type}". If airplane mode is enabled, turn it off to use *99# or 123PAY.`,
    };
  }

  if (!network.isConnected) {
    return {
      id: 'network_state',
      label: 'Mobile Data / Offline State',
      status: 'AVAILABLE',
      detail: 'Device is offline (no internet). Offline UPI channels (*99# / 123PAY) are designed for this state.',
    };
  }

  const dataLabel =
    network.isMobileDataEnabled === true
      ? 'Mobile data active'
      : `Connected via ${network.type}`;

  return {
    id: 'network_state',
    label: 'Mobile Data / Offline State',
    status: 'AVAILABLE',
    detail: `${dataLabel}. Offline UPI channels remain usable even when internet is slow or turned off.`,
  };
}

function mapCatalogStatusToHealth(status: 'VERIFIED' | 'UNSUPPORTED' | 'UNKNOWN'): HealthStatus {
  if (status === 'VERIFIED') return 'AVAILABLE';
  if (status === 'UNSUPPORTED') return 'UNAVAILABLE';
  return 'NOT_VERIFIED';
}

function evaluateBankChannel(
  selectedBank: BankConfig | null,
  channel: 'ussd99' | 'ivr123Pay',
): HealthCheckItem {
  const isUssd = channel === 'ussd99';
  const id = isUssd ? 'bank_ussd_99' : 'bank_ivr_123pay';
  const label = isUssd ? 'Bank *99# USSD Support' : 'Bank 123PAY IVR Support';

  if (!selectedBank) {
    return {
      id,
      label,
      status: 'UNAVAILABLE',
      detail: 'No bank selected. Choose your bank on Home to inspect channel compatibility.',
    };
  }

  const info = selectedBank.channels[channel];
  const status = mapCatalogStatusToHealth(info.status);

  if (info.status === 'VERIFIED') {
    const endpoint = isUssd ? info.dialCode ?? '*99#' : info.phoneNumber ?? 'configured number';
    return {
      id,
      label,
      status,
      detail: `${selectedBank.shortCode} catalog marks this channel VERIFIED (${endpoint}).`,
    };
  }

  if (info.status === 'UNSUPPORTED') {
    return {
      id,
      label,
      status,
      detail: info.notes ?? `${selectedBank.shortCode} does not currently support this channel.`,
    };
  }

  return {
    id,
    label,
    status,
    detail:
      info.notes ??
      `${selectedBank.shortCode} support is UNKNOWN in the local catalog. Confirm with your bank before relying on it.`,
  };
}

function evaluateDialerReadiness(canOpenDialer: boolean): HealthCheckItem {
  if (canOpenDialer) {
    return {
      id: 'dialer_readiness',
      label: 'Phone Dialer Handoff',
      status: 'AVAILABLE',
      detail: 'Device can open tel: URIs via the native dialer (no CALL_PHONE permission required).',
    };
  }

  return {
    id: 'dialer_readiness',
    label: 'Phone Dialer Handoff',
    status: 'UNAVAILABLE',
    detail: 'This device or simulator cannot handle tel: dialer links right now.',
  };
}

/**
 * Pure diagnostic orchestrator producing independent HealthCheckItem entries
 * for Phase 2. Safe to invoke from UI screens and Jest unit tests alike.
 */
export function runHealthCheck(
  input: RunHealthCheckInput,
  checkedAt: number = Date.now(),
): HealthCheckResult {
  const items: HealthCheckItem[] = [
    evaluateSimPresence(input.selectedSim, input.availableSims),
    evaluateCellularVoice(input.selectedSim),
    evaluateNetworkState(input.network),
    evaluateBankChannel(input.selectedBank, 'ussd99'),
    evaluateBankChannel(input.selectedBank, 'ivr123Pay'),
    evaluateDialerReadiness(input.canOpenDialer),
  ];

  return {
    items,
    disclaimer: HEALTH_CHECK_DISCLAIMER,
    checkedAt,
    summary: summarizeStatuses(items),
  };
}
