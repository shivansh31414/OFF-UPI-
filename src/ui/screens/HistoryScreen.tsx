import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../domain/model/models';
import { useAppStore } from '../../state/useAppStore';
import { getTheme } from '../theme/theme';
import { SecondaryButton, SectionCard, StatusPill } from '../components/CommonComponents';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

export function HistoryScreen({ navigation }: Props) {
  const theme = getTheme(useAppStore((s) => s.themeMode));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <StatusPill label="PHASE 3 PLACEHOLDER" tone="warning" theme={theme} />
        <Text style={[theme.typography.heading, { color: theme.colors.textPrimary, marginTop: 12 }]}>
          Transaction History
        </Text>
        <SectionCard theme={theme} style={styles.card}>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Phase 3 will back this screen with expo-sqlite, search, status/date filters,
            a detail modal, and PDF / CSV export via expo-print and expo-sharing.
          </Text>
        </SectionCard>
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
