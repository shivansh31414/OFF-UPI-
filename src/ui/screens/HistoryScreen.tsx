import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { listTransactions } from '../../data/repo/transactionRepo';
import {
  PaymentChannel,
  RootStackParamList,
  TransactionRecord,
  TxnState,
} from '../../domain/model/models';
import {
  exportTransactionsCsv,
  exportTransactionsPdf,
} from '../../platform/export/statementExporter';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import {
  InfoBanner,
  PillTone,
  SecondaryButton,
  SectionCard,
  StatusPill,
} from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

const STATE_FILTERS: { label: string; value: TxnState | 'ALL' }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Success', value: 'SUCCESS' },
  { label: 'Awaiting', value: 'AWAITING_CONFIRMATION' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Failed', value: 'FAILED' },
  { label: 'Unknown', value: 'UNKNOWN' },
  { label: 'Reversed', value: 'REVERSED' },
];

const CHANNEL_FILTERS: { label: string; value: PaymentChannel | 'ALL' }[] = [
  { label: 'All Channels', value: 'ALL' },
  { label: '*99# USSD', value: 'USSD_99' },
  { label: '123PAY IVR', value: 'IVR_123PAY' },
];

function stateTone(state: TxnState): PillTone {
  switch (state) {
    case 'SUCCESS':
      return 'success';
    case 'FAILED':
      return 'danger';
    case 'REVERSED':
      return 'neutral';
    case 'AWAITING_CONFIRMATION':
    case 'PENDING':
    case 'UNKNOWN':
      return 'warning';
    default:
      return 'primary';
  }
}

export function HistoryScreen({ navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));

  const [records, setRecords] = useState<TransactionRecord[]>([]);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState<TxnState | 'ALL'>('ALL');
  const [channelFilter, setChannelFilter] = useState<PaymentChannel | 'ALL'>('ALL');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const loadHistory = useCallback(async () => {
    const items = await listTransactions({
      state: stateFilter,
      channel: channelFilter,
      search,
    });
    setRecords(items);
  }, [channelFilter, search, stateFilter]);

  useFocusEffect(
    useCallback(() => {
      void loadHistory();
    }, [loadHistory]),
  );

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true);
    setExportStatus(null);
    try {
      const result =
        format === 'csv'
          ? await exportTransactionsCsv(records)
          : await exportTransactionsPdf(records);
      setExportStatus(
        result.shared
          ? `${format.toUpperCase()} journal opened in share sheet.`
          : `${format.toUpperCase()} journal saved to ${result.uri}.`,
      );
    } catch (err) {
      setExportStatus(
        err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()} journal.`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
          Transaction History
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Stored locally in SQLite (setupay.db). Tap any entry to inspect or attach bank SMS
          evidence.
        </Text>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search bank, payee hint, UTR, or note..."
          placeholderTextColor={theme.colors.textSecondary}
          accessibilityLabel="Search transactions"
          style={[
            styles.input,
            {
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.md,
            },
          ]}
        />

        <View style={styles.chipRow}>
          {STATE_FILTERS.map((filter) => {
            const active = stateFilter === filter.value;
            return (
              <Pressable
                key={filter.value}
                onPress={() => setStateFilter(filter.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.chip,
                  {
                    borderRadius: theme.radius.pill,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                    backgroundColor: active ? theme.colors.primarySoft : theme.colors.surface,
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
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.chipRow}>
          {CHANNEL_FILTERS.map((filter) => {
            const active = channelFilter === filter.value;
            return (
              <Pressable
                key={filter.value}
                onPress={() => setChannelFilter(filter.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.chip,
                  {
                    borderRadius: theme.radius.pill,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                    backgroundColor: active ? theme.colors.primarySoft : theme.colors.surface,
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
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.exportRow}>
          <SecondaryButton
            title={isExporting ? 'Exporting...' : 'Export CSV'}
            onPress={() => void handleExport('csv')}
            disabled={isExporting || records.length === 0}
            theme={theme}
            style={styles.exportBtn}
          />
          <SecondaryButton
            title={isExporting ? 'Exporting...' : 'Export PDF'}
            onPress={() => void handleExport('pdf')}
            disabled={isExporting || records.length === 0}
            theme={theme}
            style={styles.exportBtn}
          />
        </View>

        {exportStatus && (
          <InfoBanner theme={theme} tone="neutral" title="Export" body={exportStatus} />
        )}

        {records.length === 0 ? (
          <SectionCard theme={theme}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
              No matching transactions
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
              Start a payment flow from PayFlow or adjust your search/filter criteria.
            </Text>
          </SectionCard>
        ) : (
          <View style={styles.list}>
            {records.map((item) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  navigation.navigate('TransactionStatus', { transactionId: item.id })
                }
                accessibilityRole="button"
                accessibilityLabel={`${item.bankName} ${item.state}`}
              >
                <SectionCard theme={theme} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <Text
                      style={[
                        theme.typography.bodyStrong,
                        { color: theme.colors.textPrimary, flex: 1 },
                      ]}
                    >
                      {item.bankName}
                    </Text>
                    <StatusPill
                      label={item.state}
                      tone={stateTone(item.state)}
                      theme={theme}
                    />
                  </View>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 6 },
                    ]}
                  >
                    {item.channel === 'USSD_99' ? '*99# USSD' : '123PAY IVR'}
                    {item.amountInr != null ? ` • ₹${item.amountInr.toFixed(2)}` : ''}
                    {item.payeeHint ? ` • ${item.payeeHint}` : ''}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    {new Date(item.createdAt).toLocaleString()}
                    {item.utr ? ` • UTR ${item.utr}` : ''}
                  </Text>
                </SectionCard>
              </Pressable>
            ))}
          </View>
        )}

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
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 6 },
  exportRow: { flexDirection: 'row', gap: 10 },
  exportBtn: { flex: 1 },
  list: { gap: 10 },
  itemCard: { padding: 14 },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
