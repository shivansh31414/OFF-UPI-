import { TxnState } from '../model/models';

export type SmsStatusHint = Extract<TxnState, 'SUCCESS' | 'FAILED' | 'REVERSED' | 'PENDING' | 'UNKNOWN'>;

export interface ParsedSmsEvidence {
  isRejectedAsSensitive: boolean;
  rejectionReason?: string;
  sanitizedPreview: string;
  statusHint: SmsStatusHint;
  utr: string | null;
  amountInr: number | null;
  evidenceHash: string | null;
}

const OTP_PIN_PATTERN =
  /\b(otp|one[\s-]?time[\s-]?password|upi\s*pin|mpin|verification\s*code|secret\s*code|do\s*not\s*share\s*(?:this|your)?\s*(?:code|otp|pin)|cvv)\b/i;

const REVERSED_PATTERN =
  /\b(reversed|reversal|refunded|refund|credited\s*back|auto[\s-]?reversed)\b/i;

const FAILED_PATTERN =
  /\b(failed|failure|declined|unsuccessful|rejected|could\s*not\s*be\s*completed|not\s*processed)\b/i;

const PENDING_PATTERN =
  /\b(pending|processing|awaiting|in\s*progress|awaited)\b/i;

const SUCCESS_PATTERN =
  /\b(debited|paid|sent|successful|completed|transferred|txn\s*success)\b/i;

const UTR_PATTERNS: RegExp[] = [
  /\b(?:utr|rrn|upi\s*ref(?:\s*no)?|ref(?:\s*no)?)\s*[:.#-]?\s*([A-Z0-9]{10,22})\b/i,
  /\b(\d{12})\b/,
];

const AMOUNT_PATTERNS: RegExp[] = [
  /(?:rs\.?|inr|₹)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
  /(?:amount|amt)\s*[:=-]?\s*(?:rs\.?|inr|₹)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
];

function redactDigits(text: string): string {
  return text.replace(/\b\d{4,8}\b/g, '••••');
}

/**
 * Deterministic, pure-JS FNV-1a 64-bit style hex hash (no native crypto dependency).
 * Used to detect duplicate pasted SMS evidence across retries and Jest tests.
 */
export function computeEvidenceHash(normalizedText: string): string {
  const input = normalizedText.trim().toLowerCase().replace(/\s+/g, ' ');
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (
    (h2 >>> 0).toString(16).padStart(8, '0') +
    (h1 >>> 0).toString(16).padStart(8, '0')
  );
}

function extractUtr(text: string): string | null {
  for (const pattern of UTR_PATTERNS) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return match[1].toUpperCase();
    }
  }
  return null;
}

function extractAmount(text: string): number | null {
  for (const pattern of AMOUNT_PATTERNS) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const parsed = Number.parseFloat(match[1].replace(/,/g, ''));
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.round(parsed * 100) / 100;
      }
    }
  }
  return null;
}

function detectStatusHint(text: string): SmsStatusHint {
  if (REVERSED_PATTERN.test(text)) return 'REVERSED';
  if (FAILED_PATTERN.test(text)) return 'FAILED';
  if (PENDING_PATTERN.test(text)) return 'PENDING';
  if (SUCCESS_PATTERN.test(text)) return 'SUCCESS';
  return 'UNKNOWN';
}

/**
 * Pure TypeScript SMS parser operating strictly on user-pasted or clipboard text.
 * Rejects and redacts OTP/PIN/CVV messages so credentials are never stored.
 */
export function parsePastedBankSms(rawText: string): ParsedSmsEvidence {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      isRejectedAsSensitive: false,
      sanitizedPreview: '',
      statusHint: 'UNKNOWN',
      utr: null,
      amountInr: null,
      evidenceHash: null,
    };
  }

  if (OTP_PIN_PATTERN.test(trimmed)) {
    return {
      isRejectedAsSensitive: true,
      rejectionReason:
        'This text looks like an OTP, PIN, or security code. For your safety, SetuPay never accepts or stores authentication codes.',
      sanitizedPreview: redactDigits(trimmed),
      statusHint: 'UNKNOWN',
      utr: null,
      amountInr: null,
      evidenceHash: null,
    };
  }

  const normalized = trimmed.replace(/\s+/g, ' ');
  const utr = extractUtr(normalized);
  const amountInr = extractAmount(normalized);
  const statusHint = detectStatusHint(normalized);
  const hashSource = utr ? `utr:${utr}|status:${statusHint}` : `sms:${normalized}`;

  return {
    isRejectedAsSensitive: false,
    sanitizedPreview: normalized.slice(0, 240),
    statusHint,
    utr,
    amountInr,
    evidenceHash: computeEvidenceHash(hashSource),
  };
}
