import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { AppTheme } from '../theme/theme';

export type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

interface StatusPillProps {
  label: string;
  tone?: PillTone;
  theme: AppTheme;
}

export function StatusPill({ label, tone = 'neutral', theme }: StatusPillProps) {
  const palette = {
    success: { bg: theme.colors.successBg, fg: theme.colors.successText },
    warning: { bg: theme.colors.warningBg, fg: theme.colors.warningText },
    danger: { bg: theme.colors.dangerBg, fg: theme.colors.dangerText },
    neutral: { bg: theme.colors.neutralBg, fg: theme.colors.neutralText },
    primary: { bg: theme.colors.primarySoft, fg: theme.colors.primary },
  }[tone];

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: palette.bg, borderRadius: theme.radius.pill },
      ]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
    >
      <Text style={[theme.typography.caption, { color: palette.fg, fontWeight: '700' }]}>
        {label}
      </Text>
    </View>
  );
}

interface ActionButtonProps {
  title: string;
  onPress: () => void;
  theme: AppTheme;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: ViewStyle;
}

export function PrimaryButton({
  title,
  onPress,
  theme,
  disabled = false,
  accessibilityHint,
  style,
}: ActionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.buttonBase,
        {
          backgroundColor: disabled
            ? theme.colors.neutralBg
            : pressed
            ? theme.colors.primaryPressed
            : theme.colors.primary,
          borderRadius: theme.radius.md,
        },
        style,
      ]}
    >
      <Text
        style={[
          theme.typography.button,
          { color: disabled ? theme.colors.neutralText : theme.colors.textOnPrimary },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function SecondaryButton({
  title,
  onPress,
  theme,
  disabled = false,
  accessibilityHint,
  style,
}: ActionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.buttonBase,
        styles.secondaryBorder,
        {
          backgroundColor: pressed ? theme.colors.primarySoft : theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
        },
        style,
      ]}
    >
      <Text
        style={[
          theme.typography.button,
          { color: disabled ? theme.colors.neutralText : theme.colors.primary },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

interface SectionCardProps {
  theme: AppTheme;
  children: React.ReactNode;
  style?: ViewStyle;
}

export function SectionCard({ theme, children, style }: SectionCardProps) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

interface InfoBannerProps {
  title: string;
  body: string;
  tone?: 'warning' | 'primary' | 'neutral';
  theme: AppTheme;
}

export function InfoBanner({ title, body, tone = 'primary', theme }: InfoBannerProps) {
  const palette = {
    warning: { bg: theme.colors.warningBg, fg: theme.colors.warningText },
    primary: { bg: theme.colors.primarySoft, fg: theme.colors.primary },
    neutral: { bg: theme.colors.neutralBg, fg: theme.colors.neutralText },
  }[tone];

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: palette.bg, borderRadius: theme.radius.md },
      ]}
      accessible
      accessibilityRole="summary"
    >
      <Text style={[theme.typography.bodyStrong, { color: palette.fg }]}>{title}</Text>
      <Text style={[theme.typography.caption, { color: palette.fg, marginTop: 4 }]}>
        {body}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  buttonBase: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBorder: {
    borderWidth: 1.5,
  },
  card: {
    borderWidth: 1,
    padding: 16,
  },
  banner: {
    padding: 14,
  },
});
