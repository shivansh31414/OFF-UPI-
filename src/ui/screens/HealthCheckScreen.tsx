import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../domain/model/models';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import { InfoBanner, SecondaryButton, SectionCard, StatusPill } from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'HealthCheck'>;

export function HealthCheckScreen({ navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <StatusPill label="PHASE 2 PLACEHOLDER" tone="warning" theme={theme} />
        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary, marginTop: 12 }]}>
          Device & Channel Health Check
        </Text>
        <SectionCard theme={theme} style={styles.card}>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Phase 2 will run independent checks for SIM registration, cellular signal,
            mobile data, telephony capability, permissions, and bank channel config.
          </Text>
        </SectionCard>
        <InfoBanner
          theme={theme}
          tone="neutral"
          title="Important Disclaimer"
          body="Passing local diagnostics does not guarantee bank-side or NPCI UPI success."
        />
        <SecondaryButton
          title="Back to Home"
          onPress={() => navigation.goBack()}
          theme={theme}
          style={styles.back}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 20, gap: 12 },
  card: { marginTop: 4 },
  back: { marginTop: 8 },
});
