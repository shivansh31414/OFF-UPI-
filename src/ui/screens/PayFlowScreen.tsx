import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../domain/model/models';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import { InfoBanner, SecondaryButton, SectionCard, StatusPill } from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'PayFlow'>;

export function PayFlowScreen({ navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <StatusPill label="PHASE 3 PLACEHOLDER" tone="warning" theme={theme} />
        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary, marginTop: 12 }]}>
          Offline Payment Flow
        </Text>
        <SectionCard theme={theme} style={styles.card}>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Phase 3 will add paymentChannelSelector, step-by-step large-button
            instructions, optional voice guidance (EN/HI/PA), and native ACTION_DIAL
            launchers for *99# and UPI 123PAY.
          </Text>
        </SectionCard>
        <InfoBanner
          theme={theme}
          tone="primary"
          title="No Credential Capture"
          body="You will enter your UPI PIN directly inside your telecom/bank *99# or IVR session—never in SetuPay."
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
