import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  saveBiometricLockPreference,
  saveUserPrefs,
} from '../../data/prefs/userPrefsStore';
import {
  AppLanguage,
  RootStackParamList,
  SimSimulationMode,
} from '../../domain/model/models';
import { changeAppLanguage } from '../../i18n';
import {
  speakGuidance,
  stopGuidance,
} from '../../platform/accessibility/voiceGuideManager';
import {
  authenticateWithBiometrics,
  getBiometricCapability,
} from '../../platform/security/biometricGate';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import {
  InfoBanner,
  SecondaryButton,
  SectionCard,
  StatusPill,
} from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (HI)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (PA)' },
];

const SIM_MODES: { mode: SimSimulationMode; label: string }[] = [
  { mode: 'DUAL_SIM', label: 'Dual SIM' },
  { mode: 'SINGLE_SIM', label: 'Single SIM' },
  { mode: 'MISSING_SIM', label: 'No SIM' },
  { mode: 'NO_SIGNAL', label: 'No Signal' },
];

export function SettingsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const themeMode = useAppStore((s) => s.themeMode);
  const language = useAppStore((s) => s.language);
  const simSimulationMode = useAppStore((s) => s.simSimulationMode);
  const biometricLockEnabled = useAppStore((s) => s.biometricLockEnabled);
  const voiceGuidanceEnabled = useAppStore((s) => s.voiceGuidanceEnabled);

  const setLanguage = useAppStore((s) => s.setLanguage);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const setSimSimulationMode = useAppStore((s) => s.setSimSimulationMode);
  const setBiometricLockEnabled = useAppStore((s) => s.setBiometricLockEnabled);
  const setVoiceGuidanceEnabled = useAppStore((s) => s.setVoiceGuidanceEnabled);

  const theme = getTheme(themeMode);

  const [bioAvailable, setBioAvailable] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void getBiometricCapability().then((cap) => {
      if (mounted) {
        setBioAvailable(cap.available);
      }
    });
    return () => {
      mounted = false;
      stopGuidance();
    };
  }, []);

  const handleLanguageChange = async (code: AppLanguage) => {
    setLanguage(code);
    await changeAppLanguage(code);
    await saveUserPrefs({ language: code });
  };

  const handleThemeChange = async (mode: 'light' | 'dark') => {
    setThemeMode(mode);
    await saveUserPrefs({ themeMode: mode });
  };

  const handleSimModeChange = async (mode: SimSimulationMode) => {
    setSimSimulationMode(mode);
    await saveUserPrefs({
      simSimulationMode: mode,
      selectedSimSlot: useAppStore.getState().selectedSimSlot,
    });
  };

  const handleVoiceToggle = async (next: boolean) => {
    setVoiceGuidanceEnabled(next);
    await saveUserPrefs({ voiceGuidanceEnabled: next });
    if (!next) {
      stopGuidance();
    }
  };

  const handleBiometricToggle = async (next: boolean) => {
    setStatusMessage(null);
    if (next) {
      const cap = await getBiometricCapability();
      if (!cap.available) {
        setStatusMessage(
          'Biometric hardware or enrollment is not available on this device/simulator.',
        );
        return;
      }
      const auth = await authenticateWithBiometrics('Confirm biometric lock');
      if (!auth.success) {
        setStatusMessage(auth.error ?? 'Biometric verification cancelled.');
        return;
      }
    }
    setBiometricLockEnabled(next);
    await saveBiometricLockPreference(next);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <StatusPill label="OFFLINE FIRST • NO READ_SMS" tone="primary" theme={theme} />
        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
          {t('settings.title', 'Settings & Privacy')}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          {t(
            'settings.subtitle',
            'Configure language, theme, voice guidance, biometric lock, and SIM simulation.',
          )}
        </Text>

        {statusMessage && (
          <InfoBanner
            theme={theme}
            tone="warning"
            title="Notice"
            body={statusMessage}
          />
        )}

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            {t('settings.languageSection', 'App Language')}
          </Text>
          <View style={styles.chipRow}>
            {LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <Pressable
                  key={lang.code}
                  onPress={() => void handleLanguageChange(lang.code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.chip,
                    {
                      borderRadius: theme.radius.pill,
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                      backgroundColor: active
                        ? theme.colors.primarySoft
                        : theme.colors.background,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        fontWeight: '700',
                        color: active ? theme.colors.primary : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {lang.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SectionCard>

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            {t('settings.themeSection', 'Appearance')}
          </Text>
          <View style={styles.chipRow}>
            {(['light', 'dark'] as const).map((mode) => {
              const active = themeMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => void handleThemeChange(mode)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.chip,
                    {
                      borderRadius: theme.radius.pill,
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                      backgroundColor: active
                        ? theme.colors.primarySoft
                        : theme.colors.background,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        fontWeight: '700',
                        color: active ? theme.colors.primary : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {mode === 'light'
                      ? t('settings.lightMode', 'Light Mode')
                      : t('settings.darkMode', 'Dark Mode')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SectionCard>

        <SectionCard theme={theme}>
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {t('settings.voiceSection', 'Voice Guidance')}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                {t(
                  'settings.voiceDescription',
                  'Speak step-by-step instructions aloud using your device speech engine.',
                )}
              </Text>
            </View>
            <Switch
              value={voiceGuidanceEnabled}
              onValueChange={(val) => void handleVoiceToggle(val)}
              accessibilityLabel="Toggle voice guidance"
            />
          </View>
          <View style={styles.inlineBtns}>
            <SecondaryButton
              title={t('settings.voiceTest', 'Test Voice Guide')}
              onPress={() =>
                speakGuidance(
                  t('payFlow.zeroCredentials', 'Never enter your UPI PIN or OTP in SetuPay.'),
                  language,
                )
              }
              theme={theme}
              style={styles.flexBtn}
            />
            <SecondaryButton
              title={t('settings.voiceStop', 'Stop Voice')}
              onPress={stopGuidance}
              theme={theme}
              style={styles.flexBtn}
            />
          </View>
        </SectionCard>

        <SectionCard theme={theme}>
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {t('settings.biometricSection', 'Biometric App Lock')}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                {t(
                  'settings.biometricDescription',
                  'Require fingerprint or Face ID when opening SetuPay.',
                )}
                {bioAvailable === false ? ' (Unavailable on this device)' : ''}
              </Text>
            </View>
            <Switch
              value={biometricLockEnabled}
              onValueChange={(val) => void handleBiometricToggle(val)}
              accessibilityLabel="Toggle biometric app lock"
            />
          </View>
        </SectionCard>

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            {t('settings.simSection', 'SIM Simulation Mode (Expo Go)')}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
            {t(
              'settings.simDescription',
              'Standard Expo Go cannot inspect physical dual-SIM slots. Choose a mock scenario.',
            )}
          </Text>
          <View style={styles.chipRow}>
            {SIM_MODES.map((item) => {
              const active = simSimulationMode === item.mode;
              return (
                <Pressable
                  key={item.mode}
                  onPress={() => void handleSimModeChange(item.mode)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.chip,
                    {
                      borderRadius: theme.radius.pill,
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                      backgroundColor: active
                        ? theme.colors.primarySoft
                        : theme.colors.background,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        fontWeight: '700',
                        color: active ? theme.colors.primary : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SectionCard>

        <InfoBanner
          theme={theme}
          tone="neutral"
          title={t('settings.privacySection', 'Privacy & Minimal Permissions')}
          body={t(
            'settings.privacySummary',
            'READ_SMS, RECEIVE_SMS, SEND_SMS, and CALL_PHONE are explicitly blocked in app.json. Your journal stays on this device.',
          )}
        />

        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
          {t('settings.versionLabel', 'App Version')}: 1.0.0
        </Text>

        <SecondaryButton
          title={t('common.backToHome', 'Back to Home')}
          onPress={() => navigation.goBack()}
          theme={theme}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 32 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchText: { flex: 1 },
  inlineBtns: { flexDirection: 'row', gap: 10, marginTop: 12 },
  flexBtn: { flex: 1 },
});
