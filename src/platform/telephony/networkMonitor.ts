import NetInfo, { NetInfoState, NetInfoStateType } from '@react-native-community/netinfo';
import { NetworkSnapshot } from '../../domain/model/models';
import { NetworkMonitor } from './telephonyContracts';

/**
 * Pure mapper converting a NetInfoState into our domain NetworkSnapshot.
 * Exported separately so unit tests can cover connectivity scenarios cleanly.
 */
export function mapNetInfoStateToSnapshot(
  state: Pick<NetInfoState, 'isConnected' | 'type' | 'details'>,
  checkedAt: number = Date.now(),
): NetworkSnapshot {
  const type = state.type ?? NetInfoStateType.unknown;
  const isConnected = Boolean(state.isConnected);
  const isCellular = type === NetInfoStateType.cellular;
  const isAirplaneMode = type === NetInfoStateType.none;

  return {
    isConnected,
    type,
    isCellularAvailable: !isAirplaneMode && type !== NetInfoStateType.unknown,
    isMobileDataEnabled: isCellular ? isConnected : false,
    checkedAt,
  };
}

export class NetInfoNetworkMonitor implements NetworkMonitor {
  async getSnapshot(): Promise<NetworkSnapshot> {
    const state = await NetInfo.fetch();
    return mapNetInfoStateToSnapshot(state);
  }

  subscribe(listener: (snapshot: NetworkSnapshot) => void): () => void {
    return NetInfo.addEventListener((state) => {
      listener(mapNetInfoStateToSnapshot(state));
    });
  }
}

export const defaultNetworkMonitor = new NetInfoNetworkMonitor();
