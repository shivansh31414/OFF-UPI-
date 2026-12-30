import React, { useCallback, useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  HealthStatus,
  RootStackParamList,
  SimSimulationMode,
} from '../../domain/model/models';
import { getBankById } from '../../data/repo/bankCatalogRepo';
import {
  HEALTH_CHECK_DISCLAIMER,
  runHealthCheck,
} from '../../domain/usecase/runHealthCheck';
import { defaultNetworkMonitor } from '../../platform/telephony/networkMonitor';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import {
  InfoBanner,
  PillTone,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusPill,
} from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'HealthCheck'>;

const SIMULATION_MODES: { mode: SimSimulationMode; label: string }[] = [
  { mode: 'DUAL_SIM', label: 'Dual SIM' },
  { mode: 'SINGLE_SIM', label: 'Single SIM' },
  { mode: 'MISSING_SIM', label: 'No SIM' },
  { mode: 'NO_SIGNAL', label: 'No Signal' },
];

function statusToPill(status: HealthStatus): { label: string; tone: PillTone } {
  switch (status) {
    case 'AVAILABLE':
      return { label: 'AVAILABLE', tone: 'success' };
    case 'UNAVAILABLE':
      return { label: 'UNAVAILABLE', tone: 'danger' };
    case 'NEEDS_PERMISSION':
      return { label: 'NEEDS PERMISSION', tone: 'warning' };
    case 'NOT_VERIFIED':
    default:
      return { label: 'NOT VERIFIED', tone: 'warning' };
  }
}

export function HealthCheckScreen({ navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));
  const simSimulationMode = useAppStore((s) => s.simSimulationMode);
  const availableSims = useAppStore((s) => s.availableSims);
  const selectedSimSlot = useAppStore((s) => s.selectedSimSlot);
  const selectedBankId = useAppStore((s) => s.selectedBankId);
  const healthChecks = useAppStore((s) => s.healthChecks);
  const networkSnapshot = useAppStore((s) => s.networkSnapshot);
  const setSimSimulationMode = useAppStore((s) => s.setSimSimulationMode);
  const setNetworkSnapshot = useAppStore((s) => s.setNetworkSnapshot);
  const setHealthChecks = useAppStore((s) => s.setHealthChecks);

  const [isRunning, setIsRunning] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);

  const executeDiagnostics = useCallback(async () => {
    setIsRunning(true);
    try {
      const snapshot = await defaultNetworkMonitor.getSnapshot();
      setNetworkSnapshot(snapshot);

      let canOpenDialer = false;
      try {
        canOpenDialer = await Linking.canOpenURL('tel:*99%23');
      } catch {
        canOpenDialer = false;
      }

      const state = useAppStore.getState();
      const selectedSim =
        state.availableSims.find((s) => s.slotIndex === state.selectedSimSlot) ?? null;
      const selectedBank = getBankById(state.selectedBankId);

      const result = runHealthCheck({
        selectedSim,
        availableSims: state.availableSims,
        network: snapshot,
        selectedBank,
        canOpenDialer,
      });

      setHealthChecks(result.items);
      setLastCheckedAt(result.checkedAt);
    } finally {
      setIsRunning(false);
    }
  }, [setHealthChecks, setNetworkSnapshot]);

  useEffect(() => {
    void executeDiagnostics();
  }, [executeDiagnostics, simSimulationMode, selectedSimSlot, selectedBankId]);

  useEffect(() => {
    const unsubscribe = defaultNetworkMonitor.subscribe((snapshot) => {
      setNetworkSnapshot(snapshot);
    });
    return unsubscribe;
  }, [setNetworkSnapshot]);

  const availableCount = healthChecks.filter((c) => c.status === 'AVAILABLE').length;
  const unavailableCount = healthChecks.filter((c) => c.status === 'UNAVAILABLE').length;
  const unverifiedCount = healthChecks.filter(
    (c) => c.status === 'NOT_VERIFIED' || c.status === 'NEEDS_PERMISSION',
  ).length;
  const selectedBank = getBankById(selectedBankId);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <StatusPill label="SIMULATED SIM PROFILES" tone="primary" theme={theme} />
          <StatusPill
            label={networkSnapshot.isConnected ? 'ONLINE' : 'OFFLINE READY'}
            tone={networkSnapshot.isConnected ? 'neutral' : 'success'}
            theme={theme}
          />
        </View>

        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
          Device & Channel Health Check
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          {selectedBank ? `Selected bank: ${selectedBank.name} (${selectedBank.shortCode})` : 'No bank selected'}
          {lastCheckedAt ? ` • Checked ${new Date(lastCheckedAt).toLocaleTimeString()}` : ''}
        </Text>

        <SectionCard theme={theme} style={styles.card}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            Diagnostic Summary
          </Text>
          <View style={styles.summaryRow}>
            <StatusPill label={`${availableCount} Available`} tone="success" theme={theme} />
            <StatusPill label={`${unverifiedCount} Not Verified`} tone="warning" theme={theme} />
            <StatusPill label={`${unavailableCount} Unavailable`} tone="danger" theme={theme} />
          </View>
        </SectionCard>

        <SectionCard theme={theme} style={styles.card}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            SIM Simulation Mode (Expo Go Testing)
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginTop: 4 },
            ]}
          >
            Standard Expo Go cannot read physical dual-SIM slots. Switch scenarios below to test
            fallback handling.
          </Text>
          <View style={styles.chipGrid}>
            {SIMULATION_MODES.map(({ mode, label }) => {
              const active = simSimulationMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => setSimSimulationMode(mode)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Simulate ${label}`}
                  style={[
                    styles.modeChip,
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
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginTop: 8 },
            ]}
          >
            Active slots: {availableSims.length === 0 ? 'None' : availableSims.map((s) => `SIM ${s.slotIndex}`).join(', ')}
            {selectedSimSlot !== null ? ` • Selected: SIM ${selectedSimSlot}` : ' • Selected: None'}
          </Text>
        </SectionCard>

        <View style={styles.checksList}>
          {healthChecks.map((item) => {
            const pill = statusToPill(item.status);
            return (
              <SectionCard key={item.id} theme={theme} style={styles.checkCard}>
                <View style={styles.checkHeader}>
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      { color: theme.colors.textPrimary, flex: 1 },
                    ]}
                  >
                    {item.label}
                  </Text>
                  <StatusPill label={pill.label} tone={pill.tone} theme={theme} />
                </View>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 8 },
                  ]}
                >
                  {item.detail}
                </Text>
              </SectionCard>
            );
          })}
        </View>

        <InfoBanner
          theme={theme}
          tone="neutral"
          title="Important Disclaimer"
          body={HEALTH_CHECK_DISCLAIMER}
        />

        <PrimaryButton
          title={isRunning ? 'Running Diagnostics...' : 'Re-run Health Check'}
          onPress={() => void executeDiagnostics()}
          disabled={isRunning}
          theme={theme}
        />
        <SecondaryButton
          title="Back to Home"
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
  headerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { marginTop: 2 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  modeChip: {
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  checksList: { gap: 10 },
  checkCard: { padding: 14 },
  checkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
