import { Linking } from 'react-native';
import { DialLaunchResult, IvrLauncher, UssdLauncher } from './telephonyContracts';

export function buildUssdTelUri(dialCode: string = '*99#'): string {
  const encoded = dialCode.trim().replace(/#/g, '%23');
  return `tel:${encoded}`;
}

export function buildIvrTelUri(phoneNumber: string): string {
  const cleaned = phoneNumber.replace(/[^\d+*#]/g, '');
  return `tel:${cleaned}`;
}

async function openDialerUri(uri: string): Promise<DialLaunchResult> {
  try {
    const supported = await Linking.canOpenURL(uri);
    if (!supported) {
      return {
        launched: false,
        uri,
        error: 'This device cannot open the phone dialer for this URI.',
      };
    }
    await Linking.openURL(uri);
    return { launched: true, uri };
  } catch (err) {
    return {
      launched: false,
      uri,
      error: err instanceof Error ? err.message : 'Failed to open phone dialer.',
    };
  }
}

export class NativeUssdLauncher implements UssdLauncher {
  async canLaunch(): Promise<boolean> {
    try {
      return await Linking.canOpenURL(buildUssdTelUri('*99#'));
    } catch {
      return false;
    }
  }

  async launch(dialCode: string = '*99#'): Promise<DialLaunchResult> {
    const uri = buildUssdTelUri(dialCode);
    return openDialerUri(uri);
  }
}

export class NativeIvrLauncher implements IvrLauncher {
  async canLaunch(phoneNumber?: string | null): Promise<boolean> {
    if (!phoneNumber || !phoneNumber.trim()) {
      return false;
    }
    try {
      return await Linking.canOpenURL(buildIvrTelUri(phoneNumber));
    } catch {
      return false;
    }
  }

  async launch(phoneNumber: string): Promise<DialLaunchResult> {
    if (!phoneNumber || !phoneNumber.trim()) {
      return {
        launched: false,
        uri: 'tel:',
        error: 'No UPI 123PAY phone number is configured for the selected bank.',
      };
    }
    const uri = buildIvrTelUri(phoneNumber);
    return openDialerUri(uri);
  }
}

export const defaultUssdLauncher = new NativeUssdLauncher();
export const defaultIvrLauncher = new NativeIvrLauncher();
