import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  DuplicateEvidenceError,
  listTransactions,
  loadTransactionById,
  resolveTransactionWithEvidence,
  transitionTransactionState,
} from '../../data/repo/transactionRepo';
import { RootStackParamList, TransactionRecord, TxnState } from '../../domain/model/models';
import {
  parsePastedBankSms,
  ParsedSmsEvidence,
} from '../../domain/payment/smsParser';
import {
  getStateOnDialerReturn,
  isRetryBlocked,
  isTerminalState,
} from '../../domain/payment/transactionFsm';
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

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionStatus'>;

function stateToTone(state: TxnState): PillTone {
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
    case 'INITIATED':
    case 'NOT_STARTED':
    default:
      return 'primary';
  }
}

export function TransactionStatusScreen({ route, navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));
  const transactionId = route.params?.transactionId;

  const [txn, setTxn] = useState<TransactionRecord | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [smsText, setSmsText] = useState('');
  const [parsedSms, setParsedSms] = useState<ParsedSmsEvidence | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'primary' | 'warning' | 'neutral'; title: string; body: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const appStateRef = useRef<AppStateStatus>((AppState.currentState as AppStateStatus) ?? 'active');

  const loadTxn = useCallback(async () => {
    let record: TransactionRecord | null = null;
    if (transactionId) {
      record = await loadTransactionById(transactionId);
    } else {
      const list = await listTransactions({ limit: 1 });
      record = list[0] ?? null;
    }
    setTxn(record);
    if (record?.utr) {
      setUtrInput(record.utr);
    }
  }, [transactionId]);

  useEffect(() => {
    void loadTxn();
  }, [loadTxn]);

  const moveInitiatedToAwaiting = useCallback(async (current: TransactionRecord) => {
    if (current.state !== 'INITIATED') return;
    const nextState = getStateOnDialerReturn(current.state);
    if (nextState !== current.state) {
      const updated = await transitionTransactionState(current.id, nextState);
      setTxn(updated);
      setFeedback({
        tone: 'primary',
        title: 'Returned From Dialer',
        body: 'Status moved to AWAITING_CONFIRMATION (never automatically SUCCESS). Verify your bank SMS or confirm manually.',
      });
    }
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextAppState) => {
      const wasBackground =
        appStateRef.current === 'background' || appStateRef.current === 'inactive';
      if (wasBackground && nextAppState === 'active' && txn?.state === 'INITIATED') {
        void moveInitiatedToAwaiting(txn);
      }
      appStateRef.current = nextAppState;
    });
    return () => sub.remove();
  }, [moveInitiatedToAwaiting, txn]);

  const handlePasteFromClipboard = async () => {
    try {
      const content = await Clipboard.getStringAsync();
      if (!content.trim()) {
        setFeedback({
          tone: 'neutral',
          title: 'Clipboard Empty',
          body: 'Copy your bank transaction SMS first, then tap Paste from Clipboard.',
        });
        return;
      }
      setSmsText(content);
      setParsedSms(parsePastedBankSms(content));
    } catch {
      setFeedback({
        tone: 'warning',
        title: 'Clipboard Unavailable',
        body: 'Could not read clipboard. You can paste directly into the text box below.',
      });
    }
  };

  const handleAnalyzeSms = () => {
    setFeedback(null);
    const parsed = parsePastedBankSms(smsText);
    setParsedSms(parsed);
  };

  const handleApplySmsEvidence = async () => {
    if (!txn || !parsedSms || parsedSms.isRejectedAsSensitive || !parsedSms.evidenceHash) {
      return;
    }
    setIsBusy(true);
    setFeedback(null);
    try {
      let activeTxn = txn;
      if (activeTxn.state === 'INITIATED') {
        activeTxn = await transitionTransactionState(activeTxn.id, 'AWAITING_CONFIRMATION');
      }
      const updated = await resolveTransactionWithEvidence({
        transactionId: activeTxn.id,
        targetState: parsedSms.statusHint,
        sourceEvidence: 'SMS_PASTE',
        utr: parsedSms.utr ?? (utrInput.trim() || null),
        amountInr: parsedSms.amountInr ?? activeTxn.amountInr,
        evidenceHash: parsedSms.evidenceHash,
      });
      setTxn(updated);
      if (updated.utr) setUtrInput(updated.utr);
      setFeedback({
        tone: 'primary',
        title: 'SMS Evidence Applied',
        body: `Transaction updated to ${updated.state}${updated.utr ? ` (UTR: ${updated.utr})` : ''}.`,
      });
    } catch (err) {
      const message =
        err instanceof DuplicateEvidenceError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to apply SMS evidence.';
      setFeedback({
        tone: 'warning',
        title: 'Evidence Rejected',
        body: message,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleManualResolve = async (targetState: TxnState) => {
    if (!txn) return;
    setIsBusy(true);
    setFeedback(null);
    try {
      let activeTxn = txn;
      if (activeTxn.state === 'INITIATED' && targetState !== 'AWAITING_CONFIRMATION') {
        activeTxn = await transitionTransactionState(activeTxn.id, 'AWAITING_CONFIRMATION');
      }
      const updated = await resolveTransactionWithEvidence({
        transactionId: activeTxn.id,
        targetState,
        sourceEvidence: 'MANUAL',
        utr: utrInput.trim() || null,
      });
      setTxn(updated);
      setFeedback({
        tone: 'primary',
        title: 'Status Updated',
        body: `Transaction marked as ${updated.state} (manual confirmation).`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transition not allowed.';
      setFeedback({
        tone: 'warning',
        title: 'Cannot Update Status',
        body: message,
      });
    } finally {
      setIsBusy(false);
    }
  };

  if (!txn) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
        <View style={styles.emptyWrap}>
          <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
            No Active Transaction
          </Text>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 8 }]}>
            Start an offline payment from PayFlow to track status and attach bank SMS evidence.
          </Text>
          <PrimaryButton
            title="Go to PayFlow"
            onPress={() => navigation.navigate('PayFlow')}
            theme={theme}
            style={styles.mt16}
          />
          <SecondaryButton
            title="Back to Home"
            onPress={() => navigation.navigate('Home')}
            theme={theme}
            style={styles.mt8}
          />
        </View>
      </SafeAreaView>
    );
  }

  const retryBlocked = isRetryBlocked(txn.state);
  const terminal = isTerminalState(txn.state);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.badgeRow}>
          <StatusPill label={txn.state} tone={stateToTone(txn.state)} theme={theme} />
          <StatusPill
            label={txn.channel === 'USSD_99' ? '*99# USSD' : '123PAY IVR'}
            tone="neutral"
            theme={theme}
          />
        </View>

        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
          Transaction Status
        </Text>

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            {txn.bankName}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
            Ref: {txn.referenceId ?? txn.id}
            {txn.simSlot ? ` • SIM ${txn.simSlot}` : ''}
          </Text>
          {txn.amountInr != null && (
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.primary, marginTop: 6 }]}>
              ₹{txn.amountInr.toFixed(2)}
            </Text>
          )}
          {txn.payeeHint && (
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
              Payee hint: {txn.payeeHint}
            </Text>
          )}
          {txn.utr && (
            <Text style={[theme.typography.caption, { color: theme.colors.textPrimary, marginTop: 4 }]}>
              UTR: {txn.utr}
            </Text>
          )}
        </SectionCard>

        {retryBlocked && (
          <InfoBanner
            theme={theme}
            tone="warning"
            title="Auto-Retry Blocked (Double-Debit Protection)"
            body="This transaction is UNKNOWN or PENDING. Do not retry payment until you verify your bank SMS or statement."
          />
        )}

        {feedback && (
          <InfoBanner
            theme={theme}
            tone={feedback.tone}
            title={feedback.title}
            body={feedback.body}
          />
        )}

        {txn.state === 'INITIATED' && (
          <PrimaryButton
            title="I Have Returned From the Dialer"
            onPress={() => void moveInitiatedToAwaiting(txn)}
            theme={theme}
          />
        )}

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            Paste Bank SMS Evidence (No READ_SMS)
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
            Only paste transaction confirmation SMS messages. OTP/PIN messages are automatically
            rejected and redacted.
          </Text>

          <SecondaryButton
            title="Paste from Clipboard"
            onPress={() => void handlePasteFromClipboard()}
            theme={theme}
            style={styles.mt12}
          />

          <TextInput
            value={smsText}
            onChangeText={(value) => {
              setSmsText(value);
              setParsedSms(null);
            }}
            multiline
            numberOfLines={4}
            placeholder="Paste bank confirmation SMS text here..."
            placeholderTextColor={theme.colors.textSecondary}
            accessibilityLabel="Bank SMS text input"
            style={[
              styles.textArea,
              {
                borderColor: theme.colors.border,
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.background,
                borderRadius: theme.radius.md,
              },
            ]}
          />

          <SecondaryButton
            title="Analyze Pasted SMS"
            onPress={handleAnalyzeSms}
            disabled={!smsText.trim()}
            theme={theme}
            style={styles.mt8}
          />

          {parsedSms && (
            <View style={[styles.parsedBox, { borderColor: theme.colors.border, borderRadius: theme.radius.md }]}>
              {parsedSms.isRejectedAsSensitive ? (
                <InfoBanner
                  theme={theme}
                  tone="warning"
                  title="Sensitive Code Detected & Rejected"
                  body={parsedSms.rejectionReason ?? 'OTP/PIN messages cannot be stored.'}
                />
              ) : (
                <>
                  <Text style={[theme.typography.caption, { color: theme.colors.textPrimary }]}>
                    Detected status: <Text style={{ fontWeight: '700' }}>{parsedSms.statusHint}</Text>
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                    UTR: {parsedSms.utr ?? 'Not found'} • Amount:{' '}
                    {parsedSms.amountInr != null ? `₹${parsedSms.amountInr.toFixed(2)}` : 'Not found'}
                  </Text>
                  <PrimaryButton
                    title="Apply Parsed SMS Evidence"
                    onPress={() => void handleApplySmsEvidence()}
                    disabled={isBusy}
                    theme={theme}
                    style={styles.mt12}
                  />
                </>
              )}
            </View>
          )}
        </SectionCard>

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            Manual Confirmation & UTR
          </Text>
          <TextInput
            value={utrInput}
            onChangeText={setUtrInput}
            placeholder="Optional 12-digit UTR / RRN"
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="characters"
            accessibilityLabel="Manual UTR or RRN input"
            style={[
              styles.input,
              {
                borderColor: theme.colors.border,
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.background,
                borderRadius: theme.radius.md,
              },
            ]}
          />

          <View style={styles.actionGrid}>
            <SecondaryButton
              title="Mark Success"
              onPress={() => void handleManualResolve('SUCCESS')}
              disabled={isBusy || terminal}
              theme={theme}
            />
            <SecondaryButton
              title="Mark Pending"
              onPress={() => void handleManualResolve('PENDING')}
              disabled={isBusy || terminal}
              theme={theme}
            />
            <SecondaryButton
              title="Mark Failed"
              onPress={() => void handleManualResolve('FAILED')}
              disabled={isBusy || terminal}
              theme={theme}
            />
            <SecondaryButton
              title="Mark Unknown"
              onPress={() => void handleManualResolve('UNKNOWN')}
              disabled={isBusy || terminal}
              theme={theme}
            />
            {txn.state === 'SUCCESS' && (
              <SecondaryButton
                title="Mark Reversed"
                onPress={() => void handleManualResolve('REVERSED')}
                disabled={isBusy}
                theme={theme}
              />
            )}
          </View>
        </SectionCard>

        <SecondaryButton
          title="View History"
          onPress={() => navigation.navigate('History')}
          theme={theme}
        />
        <SecondaryButton
          title="Back to Home"
          onPress={() => navigation.navigate('Home')}
          theme={theme}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 32 },
  emptyWrap: { padding: 20, flex: 1, justifyContent: 'center' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    marginTop: 10,
  },
  textArea: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 92,
    textAlignVertical: 'top',
    marginTop: 10,
  },
  parsedBox: {
    borderWidth: 1,
    padding: 12,
    marginTop: 10,
  },
  actionGrid: { gap: 8, marginTop: 12 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
});
