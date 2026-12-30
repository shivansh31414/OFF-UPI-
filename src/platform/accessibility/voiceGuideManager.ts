import * as Speech from 'expo-speech';
import { AppLanguage } from '../../domain/model/models';

const LOCALE_BY_LANGUAGE: Record<AppLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  pa: 'pa-IN',
};

export function getSpeechLocale(language: AppLanguage): string {
  return LOCALE_BY_LANGUAGE[language] ?? 'en-IN';
}

export function speakGuidance(
  text: string,
  language: AppLanguage,
  onDone?: () => void,
): void {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }

  try {
    Speech.stop();
    Speech.speak(trimmed, {
      language: getSpeechLocale(language),
      rate: 0.92,
      pitch: 1.0,
      onDone,
      onStopped: onDone,
      onError: onDone,
    });
  } catch {
    onDone?.();
  }
}

export function stopGuidance(): void {
  try {
    Speech.stop();
  } catch {
    // Ignore stop failures in headless/test environments.
  }
}
