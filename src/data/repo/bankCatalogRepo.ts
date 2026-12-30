import bankCatalogJson from '../../../assets/banks_compatibility.json';
import {
  BankCatalog,
  BankConfig,
  ChannelSupportInfo,
  PaymentChannel,
} from '../../domain/model/models';

const catalog = bankCatalogJson as BankCatalog;

export function getBankCatalog(): BankCatalog {
  return catalog;
}

export function listBanks(): BankConfig[] {
  return catalog.banks;
}

export function getBankById(bankId: string | null | undefined): BankConfig | null {
  if (!bankId) {
    return null;
  }
  return catalog.banks.find((bank) => bank.id === bankId) ?? null;
}

export function searchBanks(query: string): BankConfig[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return catalog.banks;
  }
  return catalog.banks.filter(
    (bank) =>
      bank.name.toLowerCase().includes(normalized) ||
      bank.shortCode.toLowerCase().includes(normalized) ||
      bank.ifscPrefix.toLowerCase().includes(normalized),
  );
}

export function getChannelSupport(
  bank: BankConfig | null,
  channel: PaymentChannel,
): ChannelSupportInfo | null {
  if (!bank) {
    return null;
  }
  return channel === 'USSD_99' ? bank.channels.ussd99 : bank.channels.ivr123Pay;
}
