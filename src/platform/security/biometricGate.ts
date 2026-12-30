import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricCapability {
  hasHardware: boolean;
  isEnrolled: boolean;
  available: boolean;
}

export interface BiometricAuthResult {
  success: boolean;
  error?: string;
}

export async function getBiometricCapability(): Promise<BiometricCapability> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;
    return {
      hasHardware,
      isEnrolled,
      available: hasHardware && isEnrolled,
    };
  } catch {
    return {
      hasHardware: false,
      isEnrolled: false,
      available: false,
    };
  }
}

export async function authenticateWithBiometrics(
  promptMessage: string = 'Unlock SetuPay',
): Promise<BiometricAuthResult> {
  try {
    const capability = await getBiometricCapability();
    if (!capability.available) {
      return {
        success: false,
        error: 'Biometric authentication is not set up on this device.',
      };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use Device Passcode',
      cancelLabel: 'Cancel',
    });

    if (result.success) {
      return { success: true };
    }

    return {
      success: false,
      error: result.error ?? 'Authentication cancelled or failed.',
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Biometric authentication error.',
    };
  }
}
