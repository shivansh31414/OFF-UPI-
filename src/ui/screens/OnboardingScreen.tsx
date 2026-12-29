import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppLanguage, RootStackParamList } from '../../domain/model/models';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import { InfoBanner, PrimaryButton, SectionCard, StatusPill } from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const LANGUAGES: Array<{ code: AppLanguage; label: string; nativeLabel: string }> = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ' },
];

export function OnboardingScreen({ navigation }: Props) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themeMode = useAppStore((s) => s.themeMode);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const theme = getTheme(themeMode);

  const handleContinue = () => {
    completeOnboarding();
    navigation.replace('Home');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <StatusPill label="OFFLINE-FIRST ORCHESTRATOR" tone="primary" theme={theme} />

        <Text
          style={[
            theme.typography.title,
            { color: theme.colors.textPrimary, marginTop: 14 },
          ]}
        >
          SetuPay / OFFNET UPI
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: 8 },
          ]}
        >
          A clear, accessible guide for initiating *99# USSD and UPI 123PAY IVR calls
          without internet access.
        </Text>

        <SectionCard theme={theme} style={styles.section}>
          <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
            Choose your language
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
            Full EN / HI / PA translations arrive in Phase 4. Your selection is saved now.
          </Text>
          <View style={styles.languageRow}>
            {LANGUAGES.map((item) => {
              const selected = language === item.code;
              return (
                <Pressable
                  key={item.code}
                  onPress={() => setLanguage(item.code)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${item.label} language`}
                  style={[
                    styles.langChip,
                    {
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected ? theme.colors.primarySoft : theme.colors.surface,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      { color: selected ? theme.colors.primary : theme.colors.textPrimary },
                    ]}
                  >
                    {item.nativeLabel}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SectionCard>

        <SectionCard theme={theme} style={styles.section}>
          <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
            Privacy Promise
          </Text>
          <View style={styles.bulletList}>
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
              • Never asks for, stores, logs, or autofills UPI PINs, OTPs, or passwords.
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
              • Never processes payments or fabricates bank balances.
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
              • Opens your native dialer only — you always confirm and tap Call.
            </Text>
          </View>
        </SectionCard>

        <InfoBanner
          theme={theme}
          tone="warning"
          title="Minimal Permissions Rationale"
          body="SetuPay excludes READ_SMS and CALL_PHONE permissions. Confirmation SMS matching uses text you paste yourself."
        />

        <View style={styles.footer}>
          <PrimaryButton
            title="Continue to SetuPay"
            onPress={handleContinue}
            theme={theme}
            accessibilityHint="Saves your language preference and opens the Home dashboard"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  section: {
    marginTop: 18,
  },
  languageRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  langChip: {
    flex: 1,
    minHeight: 64,
    borderWidth: 1.5,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletList: {
    marginTop: 10,
    gap: 8,
  },
  footer: {
    marginTop: 24,
  },
});
