import { ThemeMode } from '../../domain/model/models';

export interface AppTheme {
  mode: ThemeMode;
  colors: {
    background: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    textPrimary: string;
    textSecondary: string;
    textOnPrimary: string;
    primary: string;
    primaryPressed: string;
    primarySoft: string;
    accent: string;
    successBg: string;
    successText: string;
    warningBg: string;
    warningText: string;
    dangerBg: string;
    dangerText: string;
    neutralBg: string;
    neutralText: string;
    overlay: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
  typography: {
    title: { fontSize: number; fontWeight: '700'; lineHeight: number };
    heading: { fontSize: number; fontWeight: '700'; lineHeight: number };
    subheading: { fontSize: number; fontWeight: '600'; lineHeight: number };
    body: { fontSize: number; fontWeight: '400'; lineHeight: number };
    bodyStrong: { fontSize: number; fontWeight: '600'; lineHeight: number };
    caption: { fontSize: number; fontWeight: '500'; lineHeight: number };
    button: { fontSize: number; fontWeight: '700'; lineHeight: number };
  };
}

const sharedTokens = {
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { sm: 8, md: 14, lg: 20, pill: 999 },
  typography: {
    title: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
    heading: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
    subheading: { fontSize: 17, fontWeight: '600' as const, lineHeight: 24 },
    body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
    bodyStrong: { fontSize: 15, fontWeight: '600' as const, lineHeight: 22 },
    caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
    button: { fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  },
};

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: {
    background: '#F4F6FA',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    border: '#CBD5E1',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textOnPrimary: '#FFFFFF',
    primary: '#0B4F9C',
    primaryPressed: '#083A75',
    primarySoft: '#DCEBFC',
    accent: '#0E7490',
    successBg: '#DCFCE7',
    successText: '#14532D',
    warningBg: '#FEF3C7',
    warningText: '#78350F',
    dangerBg: '#FEE2E2',
    dangerText: '#7F1D1D',
    neutralBg: '#E2E8F0',
    neutralText: '#1E293B',
    overlay: 'rgba(15, 23, 42, 0.55)',
  },
  ...sharedTokens,
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: {
    background: '#090F1A',
    surface: '#111827',
    surfaceElevated: '#1A2438',
    border: '#334155',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textOnPrimary: '#090F1A',
    primary: '#60A5FA',
    primaryPressed: '#3B82F6',
    primarySoft: '#1E3A5F',
    accent: '#22D3EE',
    successBg: '#064E3B',
    successText: '#A7F3D0',
    warningBg: '#78350F',
    warningText: '#FDE68A',
    dangerBg: '#7F1D1D',
    dangerText: '#FECACA',
    neutralBg: '#1E293B',
    neutralText: '#E2E8F0',
    overlay: 'rgba(0, 0, 0, 0.72)',
  },
  ...sharedTokens,
};

export function getTheme(mode: ThemeMode): AppTheme {
  return mode === 'dark' ? darkTheme : lightTheme;
}
