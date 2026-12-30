import { ChannelSupportStatus, PaymentChannel } from './models';

export interface ChannelOption {
  channel: PaymentChannel;
  label: string;
  target: string | null;
  supportStatus: ChannelSupportStatus;
  available: boolean;
  reason: string;
}

export interface ChannelDecision {
  recommendedChannel: PaymentChannel;
  fallbackChannel: PaymentChannel | null;
  options: Record<PaymentChannel, ChannelOption>;
  reasons: string[];
  requiresManualConfirmation: boolean;
}
