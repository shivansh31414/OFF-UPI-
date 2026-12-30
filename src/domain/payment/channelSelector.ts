import { BankConfig, PaymentChannel, SimInfo } from '../model/models';
import { ChannelDecision, ChannelOption } from '../model/channelDecision';

export interface SelectChannelInput {
  bank: BankConfig | null;
  selectedSim: SimInfo | null;
  preferredChannel?: PaymentChannel;
}

/**
 * Deterministic offline payment channel selector.
 * Chooses between *99# USSD and UPI 123PAY IVR based on bank catalog status,
 * SIM signal strength, and optional user preference. Never fabricates support.
 */
export function selectPaymentChannel(input: SelectChannelInput): ChannelDecision {
  const { bank, selectedSim, preferredChannel } = input;
  const reasons: string[] = [];

  const ussdInfo = bank?.channels.ussd99;
  const ivrInfo = bank?.channels.ivr123Pay;

  const ussdStatus = ussdInfo?.status ?? 'UNKNOWN';
  const ivrStatus = ivrInfo?.status ?? 'UNKNOWN';

  const ussdAvailable = ussdStatus !== 'UNSUPPORTED';
  const ivrAvailable = ivrStatus !== 'UNSUPPORTED' && Boolean(ivrInfo?.phoneNumber);

  const ussdOption: ChannelOption = {
    channel: 'USSD_99',
    label: '*99# USSD',
    target: ussdInfo?.dialCode ?? '*99#',
    supportStatus: ussdStatus,
    available: ussdAvailable,
    reason: !bank
      ? 'No bank selected; standard *99# dialer handoff still available.'
      : ussdStatus === 'VERIFIED'
        ? `${bank.shortCode} marks *99# as VERIFIED.`
        : ussdStatus === 'UNSUPPORTED'
          ? `${bank.shortCode} marks *99# as UNSUPPORTED.`
          : `${bank.shortCode} *99# status is UNKNOWN; verify with your bank.`,
  };

  const ivrOption: ChannelOption = {
    channel: 'IVR_123PAY',
    label: 'UPI 123PAY (IVR)',
    target: ivrInfo?.phoneNumber ?? null,
    supportStatus: ivrStatus,
    available: ivrAvailable,
    reason: !bank
      ? 'Select a bank with a verified UPI 123PAY number to enable IVR dialing.'
      : !ivrInfo?.phoneNumber
        ? `No verified UPI 123PAY phone number configured for ${bank.shortCode}.`
        : ivrStatus === 'VERIFIED'
          ? `${bank.shortCode} marks UPI 123PAY as VERIFIED.`
          : ivrStatus === 'UNSUPPORTED'
            ? `${bank.shortCode} marks UPI 123PAY as UNSUPPORTED.`
            : `${bank.shortCode} UPI 123PAY status is UNKNOWN.`,
  };

  let recommendedChannel: PaymentChannel = 'USSD_99';

  if (preferredChannel === 'IVR_123PAY' && ivrAvailable) {
    recommendedChannel = 'IVR_123PAY';
    reasons.push('Using your preferred UPI 123PAY channel.');
  } else if (preferredChannel === 'USSD_99' && ussdAvailable) {
    recommendedChannel = 'USSD_99';
    reasons.push('Using your preferred *99# USSD channel.');
  } else if (!ussdAvailable && ivrAvailable) {
    recommendedChannel = 'IVR_123PAY';
    reasons.push('*99# is unavailable for the selected bank; falling back to UPI 123PAY.');
  } else if (
    ussdStatus !== 'VERIFIED' &&
    ivrStatus === 'VERIFIED' &&
    ivrAvailable
  ) {
    recommendedChannel = 'IVR_123PAY';
    reasons.push('UPI 123PAY is VERIFIED while *99# is unverified.');
  } else if (
    selectedSim &&
    selectedSim.signalStrength === 'WEAK' &&
    ivrAvailable
  ) {
    recommendedChannel = 'IVR_123PAY';
    reasons.push('Weak signal detected; voice IVR (123PAY) can be more resilient than USSD.');
  } else {
    recommendedChannel = 'USSD_99';
    reasons.push(ussdOption.reason);
  }

  if (selectedSim && (!selectedSim.isRegistered || selectedSim.signalStrength === 'NONE')) {
    reasons.push('Warning: Selected SIM has no cellular signal; dialer handoff may fail.');
  }

  if (!ivrAvailable && recommendedChannel === 'USSD_99') {
    reasons.push('UPI 123PAY has no verified phone number configured yet.');
  }

  const alternate: PaymentChannel =
    recommendedChannel === 'USSD_99' ? 'IVR_123PAY' : 'USSD_99';
  const fallbackChannel =
    (alternate === 'USSD_99' ? ussdAvailable : ivrAvailable) ? alternate : null;

  return {
    recommendedChannel,
    fallbackChannel,
    options: {
      USSD_99: ussdOption,
      IVR_123PAY: ivrOption,
    },
    reasons,
    requiresManualConfirmation: true,
  };
}
