import appJson from '../app.json';
import en from '../src/i18n/en.json';
import hi from '../src/i18n/hi.json';
import pa from '../src/i18n/pa.json';
import i18n, { changeAppLanguage, initI18n } from '../src/i18n';
import { getSpeechLocale } from '../src/platform/accessibility/voiceGuideManager';
import { useAppStore } from '../src/state/useAppStore';

function flattenKeys(obj: Record<string, unknown>, prefix: string = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe('Phase 4 i18n, accessibility, security config, and settings state', () => {
  it('maintains 100% translation key parity across en, hi, and pa', () => {
    const enKeys = flattenKeys(en);
    const hiKeys = flattenKeys(hi);
    const paKeys = flattenKeys(pa);

    expect(hiKeys).toEqual(enKeys);
    expect(paKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(20);
  });

  it('initializes i18next and switches languages cleanly', async () => {
    initI18n('en');
    expect(i18n.t('onboarding.getStarted')).toBe(en.onboarding.getStarted);

    await changeAppLanguage('hi');
    expect(i18n.t('onboarding.getStarted')).toBe(hi.onboarding.getStarted);

    await changeAppLanguage('pa');
    expect(i18n.t('onboarding.getStarted')).toBe(pa.onboarding.getStarted);

    await changeAppLanguage('en');
  });

  it('maps languages to Indian speech locales', () => {
    expect(getSpeechLocale('en')).toBe('en-IN');
    expect(getSpeechLocale('hi')).toBe('hi-IN');
    expect(getSpeechLocale('pa')).toBe('pa-IN');
  });

  it('blocks sensitive SMS and CALL_PHONE permissions in app.json', () => {
    const blocked = appJson.expo.android.blockedPermissions;
    expect(blocked).toContain('android.permission.READ_SMS');
    expect(blocked).toContain('android.permission.RECEIVE_SMS');
    expect(blocked).toContain('android.permission.SEND_SMS');
    expect(blocked).toContain('android.permission.CALL_PHONE');
  });

  it('updates biometric lock and voice guidance flags in Zustand store', () => {
    const store = useAppStore.getState();
    store.setBiometricLockEnabled(true);
    store.setVoiceGuidanceEnabled(true);

    expect(useAppStore.getState().biometricLockEnabled).toBe(true);
    expect(useAppStore.getState().voiceGuidanceEnabled).toBe(true);

    store.setBiometricLockEnabled(false);
    store.setVoiceGuidanceEnabled(false);
  });
});
