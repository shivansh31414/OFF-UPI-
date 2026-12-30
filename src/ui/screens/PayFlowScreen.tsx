import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getBankById } from '../../data/repo/bankCatalogRepo';
import { createInitiatedTransaction } from '../../data/repo/transactionRepo';
import { PaymentChannel, RootStackParamList } from '../../domain/model/models';
import { selectPaymentChannel } from '../../domain/payment/channelSelector';
import {
  defaultIvrLauncher,
  defaultUssdLauncher,
} from '../../platform/telephony/dialerLaunchers';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import {
  InfoBanner,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusPill,
} from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'PayFlow'>;

const USSD_STEPS = [
  'Tap "Open Native Dialer" below to launch *99# in your Phone app.',
  'Choose your registered SIM if your phone asks which SIM to dial from.',
  'Follow the telecom menu to Send Money using UPI ID or mobile number.',
  'Enter your UPI PIN strictly inside the bank/telecom session—never in SetuPay.',
  'Return here afterward to record confirmation or paste your bank SMS.',
];

const IVR_STEPS = [
  'Tap "Open Native Dialer" below to dial your bank’s UPI 123PAY IVR number.',
  'Listen to the voice prompt and choose the payment option.',
  'Authenticate using your UPI PIN directly on the call keypad.',
  'Return here afterward to confirm status or paste your bank SMS.',
];

export function PayFlowScreen({ navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));
  const selectedBankId = useAppStore((s) => s.selectedBankId);
  const selectedSimSlot = useAppStore((s) => s.selectedSimSlot);
  const availableSims = useAppStore((s) => s.availableSims);

  const selectedBank = useMemo(() => getBankById(selectedBankId), [selectedBankId]);
  const selectedSim = useMemo(
    () => availableSims.find((s) => s.slotIndex === selectedSimSlot) ?? null,
    [availableSims, selectedSimSlot],
  );

  const [preferredChannel, setPreferredChannel] = useState<PaymentChannel | undefined>(undefined);
  const [amountInput, setAmountInput] = useState('');
  const [payeeHint, setPayeeHint] = useState('');
  const [notes, setNotes] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const decision = useMemo(
    () =>
      selectPaymentChannel({
        bank: selectedBank,
        selectedSim,
        preferredChannel,
      }),
    [selectedBank, selectedSim, preferredChannel],
  );

  const activeChannel = decision.recommendedChannel;
  const activeOption = decision.options[activeChannel];
  const steps = activeChannel === 'USSD_99' ? USSD_STEPS : IVR_STEPS;

  const parsedAmount = useMemo(() => {
    const cleaned = amountInput.replace(/,/g, '').trim();
    if (!cleaned) return null;
    const num = Number.parseFloat(cleaned);
    return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : null;
  }, [amountInput]);

  const handleLaunchDialer = async () => {
    setLaunchError(null);
    setIsLaunching(true);
    try {
      const target = activeOption.target;
      const launchResult =
        activeChannel === 'USSD_99'
          ? await defaultUssdLauncher.launch(target ?? '*99#')
          : await defaultIvrLauncher.launch(target ?? '');

      if (!launchResult.launched) {
        const errorMsg = launchResult.error ?? 'Could not open the phone dialer.';
        setLaunchError(errorMsg);
        await createInitiatedTransaction({
          channel: activeChannel,
          bankId: selectedBank?.id ?? 'unknown',
          bankName: selectedBank?.name ?? 'Unknown Bank',
          simSlot: selectedSimSlot,
          amountInr: parsedAmount,
          payeeHint,
          notes: notes.trim() ? `${notes.trim()} | Dialer error: ${errorMsg}` : `Dialer error: ${errorMsg}`,
          initialState: 'FAILED',
        });
        return;
      }

      const txn = await createInitiatedTransaction({
        channel: activeChannel,
        bankId: selectedBank?.id ?? 'unknown',
        bankName: selectedBank?.name ?? 'Unknown Bank',
        simSlot: selectedSimSlot,
        amountInr: parsedAmount,
        payeeHint,
        notes,
        initialState: 'INITIATED',
      });

      navigation.navigate('TransactionStatus', { transactionId: txn.id });
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.badgeRow}>
          <StatusPill label="ACTION_DIAL ONLY" tone="primary" theme={theme} />
          <StatusPill
            label={selectedBank ? selectedBank.shortCode : 'NO BANK'}
            tone={selectedBank ? 'neutral' : 'warning'}
            theme={theme}
          />
          <StatusPill
            label={selectedSimSlot ? `SIM ${selectedSimSlot}` : 'NO SIM'}
            tone={selectedSimSlot ? 'neutral' : 'warning'}
            theme={theme}
          />
        </View>

        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
          Offline Payment Flow
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Choose a channel and hand off safely to your native phone dialer. No CALL_PHONE or
          READ_SMS permission is used.
        </Text>

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            1. Recommended Channel
          </Text>
          <View style={styles.channelList}>
            {(['USSD_99', 'IVR_123PAY'] as PaymentChannel[]).map((ch) => {
              const option = decision.options[ch];
              const isSelected = activeChannel === ch;
              const isDisabled = !option.available;
              return (
                <Pressable
                  key={ch}
                  disabled={isDisabled}
                  onPress={() => setPreferredChannel(ch)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected, disabled: isDisabled }}
                  style={[
                    styles.channelCard,
                    {
                      borderRadius: theme.radius.md,
                      borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: isSelected
                        ? theme.colors.primarySoft
                        : theme.colors.background,
                      opacity: isDisabled ? 0.6 : 1,
                    },
                  ]}
                >
                  <View style={styles.channelHeader}>
                    <Text
                      style={[
                        theme.typography.bodyStrong,
                        { color: isSelected ? theme.colors.primary : theme.colors.textPrimary },
                      ]}
                    >
                      {option.label}
                    </Text>
                    <StatusPill
                      label={option.supportStatus}
                      tone={
                        option.supportStatus === 'VERIFIED'
                          ? 'success'
                          : option.supportStatus === 'UNSUPPORTED'
                            ? 'danger'
                            : 'warning'
                      }
                      theme={theme}
                    />
                  </View>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 4 },
                    ]}
                  >
                    {option.reason}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {decision.reasons.map((reason, idx) => (
            <Text
              key={`${idx}-${reason}`}
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 6 },
              ]}
            >
              • {reason}
            </Text>
          ))}
        </SectionCard>

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            2. Optional Journal Details (No PIN / OTP)
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginTop: 4 },
            ]}
          >
            Stored locally on this device to help you match your bank SMS later.
          </Text>

          <Text style={[styles.inputLabel, theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Amount (INR, optional)
          </Text>
          <TextInput
            value={amountInput}
            onChangeText={setAmountInput}
            keyboardType="decimal-pad"
            placeholder="e.g. 250"
            placeholderTextColor={theme.colors.textSecondary}
            accessibilityLabel="Optional amount in INR"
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

          <Text style={[styles.inputLabel, theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Payee Label / Hint (optional)
          </Text>
          <TextInput
            value={payeeHint}
            onChangeText={setPayeeHint}
            placeholder="e.g. Chai shop or name@upi"
            placeholderTextColor={theme.colors.textSecondary}
            accessibilityLabel="Optional payee hint"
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

          <Text style={[styles.inputLabel, theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Personal Note (optional)
          </Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Groceries"
            placeholderTextColor={theme.colors.textSecondary}
            accessibilityLabel="Optional note"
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
        </SectionCard>

        <SectionCard theme={theme}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            3. Step-by-Step Guide
          </Text>
          {steps.map((step, idx) => (
            <View key={step} style={styles.stepRow}>
              <Text style={[theme.typography.caption, { color: theme.colors.primary, fontWeight: '700' }]}>
                {idx + 1}.
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, flex: 1 },
                ]}
              >
                {step}
              </Text>
            </View>
          ))}
        </SectionCard>

        <InfoBanner
          theme={theme}
          tone="primary"
          title="Zero Credential Capture"
          body="Never enter your UPI PIN, OTP, or banking password in SetuPay. Enter credentials strictly in your bank/telecom session."
        />

        {launchError && (
          <InfoBanner
            theme={theme}
            tone="warning"
            title="Dialer Handoff Failed"
            body={launchError}
          />
        )}

        <PrimaryButton
          title={
            isLaunching
              ? 'Opening Dialer...'
              : `Open Native Dialer (${activeChannel === 'USSD_99' ? activeOption.target ?? '*99#' : activeOption.target ?? '123PAY'})`
          }
          onPress={() => void handleLaunchDialer()}
          disabled={isLaunching || !activeOption.available}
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
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  channelList: { gap: 10, marginTop: 10 },
  channelCard: { borderWidth: 1.5, padding: 12 },
  channelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inputLabel: { marginTop: 10, marginBottom: 4, fontWeight: '600' },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
  },
  stepRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
});
