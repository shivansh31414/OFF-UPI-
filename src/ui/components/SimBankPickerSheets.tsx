import React, { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BankConfig, SimInfo } from '../../domain/model/models';
import { AppTheme } from '../theme/theme';
import { PillTone, StatusPill } from './CommonComponents';

interface SimPickerSheetProps {
  visible: boolean;
  sims: SimInfo[];
  selectedSimSlot: 1 | 2 | null;
  theme: AppTheme;
  onSelect: (slot: 1 | 2) => void;
  onClose: () => void;
}

export function SimPickerSheet({
  visible,
  sims,
  selectedSimSlot,
  theme,
  onSelect,
  onClose,
}: SimPickerSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}>
        <Pressable
          style={styles.backdropTouch}
          onPress={onClose}
          accessibilityLabel="Close SIM picker"
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderTopLeftRadius: theme.radius.lg,
              borderTopRightRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
          <View style={styles.sheetHeader}>
            <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
              Select SIM Slot
            </Text>
            <StatusPill label="SIMULATED IN EXPO GO" tone="warning" theme={theme} />
          </View>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginBottom: 14 },
            ]}
          >
            Choose the SIM registered with your bank account. Actual slot detection
            requires a native Android module outside Expo Go.
          </Text>

          {sims.length === 0 ? (
            <View
              style={[
                styles.emptyState,
                { backgroundColor: theme.colors.dangerBg, borderRadius: theme.radius.md },
              ]}
            >
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.dangerText }]}>
                No active SIM detected
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.dangerText, marginTop: 4 }]}>
                Insert a SIM card registered with your bank to use *99# or UPI 123PAY.
              </Text>
            </View>
          ) : (
            sims.map((sim) => {
              const selected = sim.slotIndex === selectedSimSlot;
              const signalTone: PillTone =
                sim.signalStrength === 'GOOD'
                  ? 'success'
                  : sim.signalStrength === 'WEAK'
                  ? 'warning'
                  : 'danger';

              return (
                <Pressable
                  key={`sim-${sim.slotIndex}`}
                  onPress={() => {
                    onSelect(sim.slotIndex);
                    onClose();
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`SIM ${sim.slotIndex}, ${sim.carrierName}, signal ${sim.signalStrength}`}
                  style={({ pressed }) => [
                    styles.rowItem,
                    {
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : pressed
                        ? theme.colors.neutralBg
                        : theme.colors.surface,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.rowTextBlock}>
                    <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                      SIM {sim.slotIndex} — {sim.carrierName}
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                      {sim.isRegistered ? 'Registered on network' : 'Not registered'}
                      {sim.isDefaultVoice ? ' • Default voice' : ''}
                    </Text>
                  </View>
                  <StatusPill label={sim.signalStrength} tone={signalTone} theme={theme} />
                </Pressable>
              );
            })
          )}

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Done"
            style={[
              styles.closeButton,
              { borderColor: theme.colors.border, borderRadius: theme.radius.md },
            ]}
          >
            <Text style={[theme.typography.button, { color: theme.colors.textPrimary }]}>
              Close
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

interface BankPickerSheetProps {
  visible: boolean;
  banks: BankConfig[];
  selectedBankId: string | null;
  theme: AppTheme;
  onSelect: (bankId: string) => void;
  onClose: () => void;
}

function channelTone(status: 'VERIFIED' | 'UNSUPPORTED' | 'UNKNOWN'): PillTone {
  if (status === 'VERIFIED') return 'success';
  if (status === 'UNSUPPORTED') return 'danger';
  return 'neutral';
}

export function BankPickerSheet({
  visible,
  banks,
  selectedBankId,
  theme,
  onSelect,
  onClose,
}: BankPickerSheetProps) {
  const [query, setQuery] = useState('');

  const filteredBanks = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return banks;
    return banks.filter(
      (bank) =>
        bank.name.toLowerCase().includes(trimmed) ||
        bank.shortCode.toLowerCase().includes(trimmed) ||
        bank.ifscPrefix.toLowerCase().includes(trimmed)
    );
  }, [banks, query]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={styles.backdropTouch}
          onPress={onClose}
          accessibilityLabel="Close bank picker"
        />
        <View
          style={[
            styles.sheet,
            styles.bankSheetHeight,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderTopLeftRadius: theme.radius.lg,
              borderTopRightRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
          <Text style={[theme.typography.heading, { color: theme.colors.textPrimary }]}>
            Select Your Bank
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginTop: 4, marginBottom: 12 },
            ]}
          >
            Channel statuses come from externalized config and stay UNKNOWN until verified.
          </Text>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search bank name or code (e.g. SBI, HDFC)"
            placeholderTextColor={theme.colors.textSecondary}
            accessibilityLabel="Search banks"
            style={[
              styles.searchInput,
              {
                color: theme.colors.textPrimary,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.md,
              },
            ]}
          />

          <FlatList
            data={filteredBanks}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 20 },
                ]}
              >
                No matching banks found.
              </Text>
            }
            renderItem={({ item }) => {
              const selected = item.id === selectedBankId;
              return (
                <Pressable
                  onPress={() => {
                    onSelect(item.id);
                    setQuery('');
                    onClose();
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${item.name}, USSD status ${item.channels.ussd99.status}, IVR status ${item.channels.ivr123Pay.status}`}
                  style={({ pressed }) => [
                    styles.rowItem,
                    {
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : pressed
                        ? theme.colors.neutralBg
                        : theme.colors.surface,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.rowTextBlock}>
                    <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                      {item.name}
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                      {item.shortCode} • IFSC {item.ifscPrefix}
                    </Text>
                    <View style={styles.badgeRow}>
                      <StatusPill
                        label={`*99#: ${item.channels.ussd99.status}`}
                        tone={channelTone(item.channels.ussd99.status)}
                        theme={theme}
                      />
                      <StatusPill
                        label={`123PAY: ${item.channels.ivr123Pay.status}`}
                        tone={channelTone(item.channels.ivr123Pay.status)}
                        theme={theme}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close bank picker"
            style={[
              styles.closeButton,
              { borderColor: theme.colors.border, borderRadius: theme.radius.md },
            ]}
          >
            <Text style={[theme.typography.button, { color: theme.colors.textPrimary }]}>
              Close
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  bankSheetHeight: {
    maxHeight: '82%',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 999,
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  searchInput: {
    minHeight: 48,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    fontSize: 15,
    marginBottom: 12,
  },
  listContent: {
    paddingBottom: 12,
  },
  rowItem: {
    minHeight: 64,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTextBlock: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  emptyState: {
    padding: 16,
    marginBottom: 12,
  },
  closeButton: {
    minHeight: 48,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
});
