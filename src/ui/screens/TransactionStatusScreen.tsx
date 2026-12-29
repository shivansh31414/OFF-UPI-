import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../domain/model/models';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import { InfoBanner, SecondaryButton, SectionCard, StatusPill } from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionStatus'>;

export function TransactionStatusScreen({ navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <StatusPill label="PHASE 3 PLACEHOLDER" tone="warning" theme={theme} />
        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary, marginTop: 12 }]}>
          Transaction Status & SMS Evidence
        </Text>
        <SectionCard theme={theme} style={styles.card}>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Phase 3 will enforce the full transaction FSM (returning from dialer enters
            AWAITING_CONFIRMATION, never SUCCESS), manual UTR entry, and paste-SMS
            evidence matching with OTP filtering and duplicate prevention.
          </Text>
        </SectionCard>
        <InfoBanner
          theme={theme}
          tone="warning"
          title="No READ_SMS Permission"
          body="SMS parsing runs strictly on text you paste or copy from your clipboard."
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
