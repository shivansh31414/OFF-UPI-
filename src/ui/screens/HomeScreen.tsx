import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../domain/model/models';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import {
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusPill,
} from '../components/CommonComponents';
import { BankPickerSheet, SimPickerSheet } from '../components/SimBankPickerSheets';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const themeMode = useAppStore((s) => s.themeMode);
  const toggleThemeMode = useAppStore((s) => s.toggleThemeMode);
  const availableSims = useAppStore((s) => s.availableSims);
  const selectedSimSlot = useAppStore((s) => s.selectedSimSlot);
  const setSelectedSimSlot = useAppStore((s) => s.setSelectedSimSlot);
  const banks = useAppStore((s) => s.banks);
  const selectedBankId = useAppStore((s) => s.selectedBankId);
  const setSelectedBankId = useAppStore((s) => s.setSelectedBankId);
  const networkSnapshot = useAppStore((s) => s.networkSnapshot);
  const recentTransactions = useAppStore((s) => s.recentTransactions);

  const [simSheetOpen, setSimSheetOpen] = useState(false);
  const [bankSheetOpen, setBankSheetOpen] = useState(false);

  const theme = getTheme(themeMode);

  const selectedSim = useMemo(
    () => availableSims.find((s) => s.slotIndex === selectedSimSlot) ?? null,
    [availableSims, selectedSimSlot]
  );

  const selectedBank = useMemo(
    () => banks.find((b) => b.id === selectedBankId) ?? null,
    [banks, selectedBankId]
  );

  const isOfflineReady = Boolean(selectedSim?.isRegistered && selectedBank);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
              SetuPay
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              OFFNET UPI Orchestrator
            </Text>
          </View>
          <Pressable
            onPress={toggleThemeMode}
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} theme`}
            style={[
              styles.themeToggle,
              {
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.pill,
              },
            ]}
          >
            <Text style={[theme.typography.caption, { color: theme.colors.textPrimary, fontWeight: '700' }]}>
              {themeMode === 'light' ? 'Dark' : 'Light'}
            </Text>
          </Pressable>
        </View>

        {/* SIM & Bank Chips */}
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setSimSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={
              selectedSim
                ? `Selected SIM ${selectedSim.slotIndex}, ${selectedSim.carrierName}. Tap to change.`
                : 'No SIM selected. Tap to select.'
            }
            style={[
              styles.pickerChip,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              SIM (Simulated)
            </Text>
            <Text
              numberOfLines={1}
              style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 2 }]}
            >
              {selectedSim ? `SIM ${selectedSim.slotIndex} • ${selectedSim.signalStrength}` : 'Select SIM'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setBankSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={
              selectedBank
                ? `Selected bank ${selectedBank.name}. Tap to change.`
                : 'No bank selected. Tap to select.'
            }
            style={[
              styles.pickerChip,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              Linked Bank
            </Text>
            <Text
              numberOfLines={1}
              style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 2 }]}
            >
              {selectedBank ? selectedBank.shortCode : 'Select Bank'}
            </Text>
          </Pressable>
        </View>

        {/* Readiness Card */}
        <SectionCard theme={theme} style={styles.section}>
          <View style={styles.readinessHeader}>
            <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
              Offline Readiness
            </Text>
            <StatusPill
              label={isOfflineReady ? 'READY TO DIAL' : 'CHECK REQUIRED'}
              tone={isOfflineReady ? 'success' : 'warning'}
              theme={theme}
            />
          </View>

          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Cellular Signal
              </Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {selectedSim ? selectedSim.signalStrength : 'UNAVAILABLE'}
              </Text>
            </View>
            <View style={styles.statusItem}>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Mobile Data
              </Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {networkSnapshot.isMobileDataEnabled ? 'ON' : 'OFF (OK for *99#)'}
              </Text>
            </View>
          </View>

          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                *99# Config
              </Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {selectedBank?.channels.ussd99.status ?? 'UNKNOWN'}
              </Text>
            </View>
            <View style={styles.statusItem}>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                123PAY Config
              </Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {selectedBank?.channels.ivr123Pay.status ?? 'UNKNOWN'}
              </Text>
            </View>
          </View>

          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 12 }]}>
            Local readiness checks do not guarantee bank-side or NPCI UPI success.
          </Text>

          <PrimaryButton
            title="Quick Pay (Choose Channel)"
            onPress={() => navigation.navigate('PayFlow')}
            theme={theme}
            style={{ marginTop: 16 }}
            accessibilityHint="Opens the offline payment channel guidance screen"
          />
        </SectionCard>

        {/* Quick Navigation */}
        <View style={styles.actionRow}>
          <SecondaryButton
            title="Health Check"
            onPress={() => navigation.navigate('HealthCheck')}
            theme={theme}
            style={styles.halfButton}
          />
          <SecondaryButton
            title="Status / SMS"
            onPress={() => navigation.navigate('TransactionStatus')}
            theme={theme}
            style={styles.halfButton}
          />
        </View>
        <View style={styles.actionRow}>
          <SecondaryButton
            title="History"
            onPress={() => navigation.navigate('History')}
            theme={theme}
            style={styles.halfButton}
          />
          <SecondaryButton
            title="Settings"
            onPress={() => navigation.navigate('Settings')}
            theme={theme}
            style={styles.halfButton}
          />
        </View>

        {/* Recent Transactions */}
        <SectionCard theme={theme} style={styles.section}>
          <View style={styles.readinessHeader}>
            <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
              Recent Activity
            </Text>
            <StatusPill label="SQLite in Phase 3" tone="neutral" theme={theme} />
          </View>

          {recentTransactions.length === 0 ? (
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary, marginTop: 10 },
              ]}
            >
              No local transactions recorded yet. After dialing *99# or 123PAY, you can
              reconcile status manually or via pasted confirmation SMS.
            </Text>
          ) : (
            recentTransactions.slice(0, 5).map((txn) => (
              <Pressable
                key={txn.id}
                onPress={() => navigation.navigate('TransactionStatus', { transactionId: txn.id })}
                style={[styles.txnRow, { borderTopColor: theme.colors.border }]}
              >
                <View>
                  <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                    {txn.bankName} • {txn.channel === 'USSD_99' ? '*99#' : '123PAY'}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    {txn.payeeHint ?? 'Offline UPI session'}
                  </Text>
                </View>
                <StatusPill label={txn.state} tone="neutral" theme={theme} />
              </Pressable>
            ))
          )}
        </SectionCard>
      </ScrollView>

      <SimPickerSheet
        visible={simSheetOpen}
        sims={availableSims}
        selectedSimSlot={selectedSimSlot}
        theme={theme}
        onSelect={setSelectedSimSlot}
        onClose={() => setSimSheetOpen(false)}
      />
      <BankPickerSheet
        visible={bankSheetOpen}
        banks={banks}
        selectedBankId={selectedBankId}
        theme={theme}
        onSelect={setSelectedBankId}
        onClose={() => setBankSheetOpen(false)}
      />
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  themeToggle: {
    minHeight: 48,
    minWidth: 68,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pickerChip: {
    flex: 1,
    minHeight: 64,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  section: {
    marginTop: 16,
  },
  readinessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  statusGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  statusItem: {
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  halfButton: {
    flex: 1,
  },
  txnRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
