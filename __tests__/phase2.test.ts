import { NetInfoStateType } from '@react-native-community/netinfo';
import {
  getBankById,
  getChannelSupport,
  listBanks,
  searchBanks,
} from '../src/data/repo/bankCatalogRepo';
import { BankConfig, NetworkSnapshot } from '../src/domain/model/models';
import {
  HEALTH_CHECK_DISCLAIMER,
  runHealthCheck,
} from '../src/domain/usecase/runHealthCheck';
import { MockSimManager } from '../src/platform/telephony/mockSimManager';
import { mapNetInfoStateToSnapshot } from '../src/platform/telephony/networkMonitor';
import { useAppStore } from '../src/state/useAppStore';

describe('Phase 2 telephony, diagnostics, and catalog', () => {
  afterEach(() => {
    useAppStore.getState().setSimSimulationMode('DUAL_SIM');
  });

  describe('MockSimManager', () => {
    it('supports DUAL_SIM, SINGLE_SIM, MISSING_SIM, and NO_SIGNAL modes', async () => {
      const manager = new MockSimManager('DUAL_SIM');
      expect(manager.isSimulated).toBe(true);

      const dual = await manager.getAvailableSims();
      expect(dual).toHaveLength(2);
      expect(dual.every((s) => s.isSimulated)).toBe(true);
      expect((await manager.getSimBySlot(2))?.slotIndex).toBe(2);

      manager.setSimulationMode('SINGLE_SIM');
      const single = await manager.getAvailableSims();
      expect(single).toHaveLength(1);
      expect(await manager.getSimBySlot(2)).toBeNull();

      manager.setSimulationMode('MISSING_SIM');
      expect(await manager.getAvailableSims()).toHaveLength(0);
      expect(await manager.getSimBySlot(1)).toBeNull();

      manager.setSimulationMode('NO_SIGNAL');
      const noSignal = await manager.getAvailableSims();
      expect(noSignal).toHaveLength(1);
      expect(noSignal[0].isRegistered).toBe(false);
      expect(noSignal[0].signalStrength).toBe('NONE');
    });
  });

  describe('mapNetInfoStateToSnapshot', () => {
    it('maps offline cellular, online cellular, wifi, and airplane mode states', () => {
      const offline = mapNetInfoStateToSnapshot(
        { isConnected: false, type: NetInfoStateType.cellular, details: null },
        100,
      );
      expect(offline).toEqual({
        isConnected: false,
        type: NetInfoStateType.cellular,
        isCellularAvailable: true,
        isMobileDataEnabled: false,
        checkedAt: 100,
      });

      const cellularOnline = mapNetInfoStateToSnapshot(
        { isConnected: true, type: NetInfoStateType.cellular, details: null },
        200,
      );
      expect(cellularOnline.isMobileDataEnabled).toBe(true);
      expect(cellularOnline.isCellularAvailable).toBe(true);

      const wifiOnline = mapNetInfoStateToSnapshot(
        { isConnected: true, type: NetInfoStateType.wifi, details: null },
        300,
      );
      expect(wifiOnline.isMobileDataEnabled).toBe(false);
      expect(wifiOnline.isCellularAvailable).toBe(true);

      const airplane = mapNetInfoStateToSnapshot(
        { isConnected: false, type: NetInfoStateType.none, details: null },
        400,
      );
      expect(airplane.isCellularAvailable).toBe(false);
    });
  });

  describe('bankCatalogRepo', () => {
    it('lists, looks up, searches banks, and returns channel support', () => {
      const banks = listBanks();
      expect(banks.length).toBeGreaterThanOrEqual(8);

      const sbi = getBankById('sbi');
      expect(sbi?.shortCode).toBe('SBI');
      expect(getBankById('nonexistent')).toBeNull();
      expect(getBankById(null)).toBeNull();

      expect(searchBanks('SBIN').map((b) => b.id)).toContain('sbi');
      expect(searchBanks('hdfc').map((b) => b.id)).toContain('hdfc');
      expect(searchBanks('').length).toBe(banks.length);

      expect(getChannelSupport(sbi, 'USSD_99')?.dialCode).toBe('*99#');
      expect(getChannelSupport(null, 'USSD_99')).toBeNull();
    });
  });

  describe('runHealthCheck', () => {
    const offlineNet: NetworkSnapshot = {
      isConnected: false,
      type: NetInfoStateType.cellular,
      isCellularAvailable: true,
      isMobileDataEnabled: false,
      checkedAt: 1000,
    };

    it('reports AVAILABLE for good offline SIM & dialer, NOT_VERIFIED for UNKNOWN bank catalog', () => {
      const sbi = getBankById('sbi');
      const result = runHealthCheck({
        selectedSim: {
          slotIndex: 1,
          carrierName: 'Airtel (Simulated)',
          countryIso: 'IN',
          isRegistered: true,
          signalStrength: 'GOOD',
          isDefaultVoice: true,
          isSimulated: true,
        },
        availableSims: [
          {
            slotIndex: 1,
            carrierName: 'Airtel (Simulated)',
            countryIso: 'IN',
            isRegistered: true,
            signalStrength: 'GOOD',
            isDefaultVoice: true,
            isSimulated: true,
          },
        ],
        network: offlineNet,
        selectedBank: sbi,
        canOpenDialer: true,
      }, 1000);

      expect(result.disclaimer).toBe(HEALTH_CHECK_DISCLAIMER);
      expect(result.checkedAt).toBe(1000);
      expect(result.summary.available).toBe(4); // sim, voice, network, dialer
      expect(result.summary.notVerified).toBe(2); // ussd99 + ivr123Pay UNKNOWN
      expect(result.summary.unavailable).toBe(0);
    });

    it('handles missing SIM, dialer failure, and VERIFIED/UNSUPPORTED banks', () => {
      const customBank: BankConfig = {
        id: 'test-bank',
        name: 'Test Bank',
        shortCode: 'TEST',
        ifscPrefix: 'TEST',
        channels: {
          ussd99: { status: 'VERIFIED', dialCode: '*99#' },
          ivr123Pay: { status: 'UNSUPPORTED', notes: 'Not available' },
        },
      };

      const result = runHealthCheck({
        selectedSim: null,
        availableSims: [],
        network: offlineNet,
        selectedBank: customBank,
        canOpenDialer: false,
      });

      const byId = Object.fromEntries(result.items.map((item) => [item.id, item]));
      expect(byId.sim_presence.status).toBe('UNAVAILABLE');
      expect(byId.cellular_voice.status).toBe('UNAVAILABLE');
      expect(byId.bank_ussd_99.status).toBe('AVAILABLE');
      expect(byId.bank_ivr_123pay.status).toBe('UNAVAILABLE');
      expect(byId.dialer_readiness.status).toBe('UNAVAILABLE');
    });
  });

  describe('useAppStore simulation mode wiring', () => {
    it('clears selectedSimSlot on MISSING_SIM and adjusts slot when switching to SINGLE_SIM', () => {
      const store = useAppStore.getState();
      store.setSimSimulationMode('DUAL_SIM');
      store.setSelectedSimSlot(2);
      expect(useAppStore.getState().availableSims).toHaveLength(2);
      expect(useAppStore.getState().selectedSimSlot).toBe(2);

      store.setSimSimulationMode('SINGLE_SIM');
      expect(useAppStore.getState().availableSims).toHaveLength(1);
      expect(useAppStore.getState().selectedSimSlot).toBe(1);

      store.setSimSimulationMode('MISSING_SIM');
      expect(useAppStore.getState().availableSims).toHaveLength(0);
      expect(useAppStore.getState().selectedSimSlot).toBeNull();
    });
  });
});
