import { useAppStore } from '../src/state/useAppStore';
import { getTheme } from '../src/ui/theme/theme';
import bankCatalog from '../assets/banks_compatibility.json';

describe('Phase 1 smoke checks', () => {
  it('loads externalized bank compatibility matrix without inventing VERIFIED states', () => {
    expect(bankCatalog.banks.length).toBeGreaterThan(0);
    for (const bank of bankCatalog.banks) {
      expect(['VERIFIED', 'UNSUPPORTED', 'UNKNOWN']).toContain(bank.channels.ussd99.status);
      expect(['VERIFIED', 'UNSUPPORTED', 'UNKNOWN']).toContain(bank.channels.ivr123Pay.status);
      expect(bank.channels.ussd99.status).toBe('UNKNOWN');
      expect(bank.channels.ivr123Pay.status).toBe('UNKNOWN');
    }
  });

  it('toggles light and dark high-contrast themes', () => {
    const light = getTheme('light');
    const dark = getTheme('dark');
    expect(light.mode).toBe('light');
    expect(dark.mode).toBe('dark');
    expect(light.colors.background).not.toBe(dark.colors.background);
  });

  it('updates onboarding, language, SIM, and bank selection in Zustand store', () => {
    const store = useAppStore.getState();
    store.setLanguage('hi');
    store.setSelectedSimSlot(2);
    store.setSelectedBankId('hdfc');
    store.completeOnboarding();

    const updated = useAppStore.getState();
    expect(updated.language).toBe('hi');
    expect(updated.selectedSimSlot).toBe(2);
    expect(updated.selectedBankId).toBe('hdfc');
    expect(updated.hasCompletedOnboarding).toBe(true);
  });
});
