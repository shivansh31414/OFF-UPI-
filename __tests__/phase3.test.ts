import { BankConfig, SimInfo, TransactionRecord } from '../src/domain/model/models';
import { selectPaymentChannel } from '../src/domain/payment/channelSelector';
import {
  computeEvidenceHash,
  parsePastedBankSms,
} from '../src/domain/payment/smsParser';
import {
  assertTransition,
  canTransition,
  getStateOnDialerReturn,
  isRetryBlocked,
  isTerminalState,
  validateTransition,
} from '../src/domain/payment/transactionFsm';
import {
  buildTransactionsCsv,
  buildTransactionsHtml,
} from '../src/platform/export/statementExporter';
import {
  buildIvrTelUri,
  buildUssdTelUri,
} from '../src/platform/telephony/dialerLaunchers';

const baseSim: SimInfo = {
  slotIndex: 1,
  carrierName: 'Airtel (Simulated)',
  countryIso: 'IN',
  isRegistered: true,
  signalStrength: 'GOOD',
  isDefaultVoice: true,
  isSimulated: true,
};

const bankUnknown: BankConfig = {
  id: 'sbi',
  name: 'State Bank of India',
  shortCode: 'SBI',
  ifscPrefix: 'SBIN',
  channels: {
    ussd99: { status: 'UNKNOWN', dialCode: '*99#' },
    ivr123Pay: { status: 'UNKNOWN', phoneNumber: null },
  },
};

const bankVerifiedIvr: BankConfig = {
  id: 'test-bank',
  name: 'Test Bank',
  shortCode: 'TEST',
  ifscPrefix: 'TEST',
  channels: {
    ussd99: { status: 'UNKNOWN', dialCode: '*99#' },
    ivr123Pay: { status: 'VERIFIED', phoneNumber: '08045163666' },
  },
};

describe('Phase 3 payment orchestration, FSM, SMS parser, and export', () => {
  describe('selectPaymentChannel', () => {
    it('defaults to USSD_99 when IVR has no configured phone number', () => {
      const decision = selectPaymentChannel({ bank: bankUnknown, selectedSim: baseSim });
      expect(decision.recommendedChannel).toBe('USSD_99');
      expect(decision.options.IVR_123PAY.available).toBe(false);
      expect(decision.fallbackChannel).toBeNull();
      expect(decision.requiresManualConfirmation).toBe(true);
    });

    it('recommends VERIFIED IVR over UNKNOWN USSD and preserves fallback', () => {
      const decision = selectPaymentChannel({ bank: bankVerifiedIvr, selectedSim: baseSim });
      expect(decision.recommendedChannel).toBe('IVR_123PAY');
      expect(decision.fallbackChannel).toBe('USSD_99');
    });

    it('respects user preference when the preferred channel is available', () => {
      const decision = selectPaymentChannel({
        bank: bankVerifiedIvr,
        selectedSim: baseSim,
        preferredChannel: 'USSD_99',
      });
      expect(decision.recommendedChannel).toBe('USSD_99');
    });
  });

  describe('transactionFsm', () => {
    it('never allows INITIATED -> SUCCESS directly', () => {
      expect(canTransition('INITIATED', 'SUCCESS')).toBe(false);
      const check = validateTransition('INITIATED', 'SUCCESS');
      expect(check.allowed).toBe(false);
      expect(() => assertTransition('INITIATED', 'SUCCESS')).toThrow();
      expect(getStateOnDialerReturn('INITIATED')).toBe('AWAITING_CONFIRMATION');
    });

    it('enforces legal transitions and blocks retry on UNKNOWN/PENDING', () => {
      expect(canTransition('NOT_STARTED', 'INITIATED')).toBe(true);
      expect(canTransition('INITIATED', 'AWAITING_CONFIRMATION')).toBe(true);
      expect(canTransition('AWAITING_CONFIRMATION', 'SUCCESS')).toBe(true);
      expect(canTransition('SUCCESS', 'REVERSED')).toBe(true);
      expect(canTransition('FAILED', 'SUCCESS')).toBe(false);

      expect(isRetryBlocked('UNKNOWN')).toBe(true);
      expect(isRetryBlocked('PENDING')).toBe(true);
      expect(isRetryBlocked('FAILED')).toBe(false);
      expect(isTerminalState('SUCCESS')).toBe(true);
      expect(isTerminalState('AWAITING_CONFIRMATION')).toBe(false);
    });
  });

  describe('parsePastedBankSms', () => {
    it('extracts SUCCESS, UTR, amount, and deterministic evidenceHash', () => {
      const sms =
        'Rs. 250.50 debited from A/c XX1234 via UPI Ref No 432156789012. Txn successful.';
      const parsed = parsePastedBankSms(sms);
      expect(parsed.isRejectedAsSensitive).toBe(false);
      expect(parsed.statusHint).toBe('SUCCESS');
      expect(parsed.amountInr).toBe(250.5);
      expect(parsed.utr).toBe('432156789012');
      expect(parsed.evidenceHash).toBeTruthy();

      const repeat = parsePastedBankSms(`  ${sms}  `);
      expect(repeat.evidenceHash).toBe(parsed.evidenceHash);
    });

    it('detects FAILED, REVERSED, and PENDING messages', () => {
      expect(parsePastedBankSms('UPI txn of INR 100 failed. RRN 123456789012').statusHint).toBe(
        'FAILED',
      );
      expect(
        parsePastedBankSms('Amount Rs 500 reversed back to your account. Ref 999888777666')
          .statusHint,
      ).toBe('REVERSED');
      expect(parsePastedBankSms('Payment of ₹45 is pending confirmation').statusHint).toBe(
        'PENDING',
      );
    });

    it('rejects and redacts OTP and UPI PIN messages', () => {
      const otpSms = 'Your OTP for transaction is 482913. Do not share this code with anyone.';
      const parsed = parsePastedBankSms(otpSms);
      expect(parsed.isRejectedAsSensitive).toBe(true);
      expect(parsed.evidenceHash).toBeNull();
      expect(parsed.utr).toBeNull();
      expect(parsed.sanitizedPreview).not.toContain('482913');
    });

    it('computes stable hashes', () => {
      expect(computeEvidenceHash('Hello  World')).toBe(computeEvidenceHash('hello world'));
    });
  });

  describe('dialerLaunchers URI builders', () => {
    it('encodes # in *99# and cleans IVR numbers', () => {
      expect(buildUssdTelUri('*99#')).toBe('tel:*99%23');
      expect(buildUssdTelUri('*99*41#')).toBe('tel:*99*41%23');
      expect(buildIvrTelUri('080-4516 3666')).toBe('tel:08045163666');
    });
  });

  describe('statementExporter builders', () => {
    const sample: TransactionRecord = {
      id: 'txn_1',
      referenceId: 'SP-ABC-123',
      utr: '432156789012',
      channel: 'USSD_99',
      bankId: 'sbi',
      bankName: 'State Bank of India',
      simSlot: 1,
      amountInr: 250,
      payeeHint: 'Tea, "Corner"',
      state: 'SUCCESS',
      sourceEvidence: 'SMS_PASTE',
      evidenceHash: 'abcd1234',
      notes: 'Morning tea',
      createdAt: 1700000000000,
      updatedAt: 1700000005000,
    };

    it('escapes CSV cells and generates safe HTML for PDF printing', () => {
      const csv = buildTransactionsCsv([sample]);
      expect(csv).toContain('ID,Reference ID,Date (UTC)');
      expect(csv).toContain('"Tea, ""Corner"""');
      expect(csv).toContain('432156789012');

      const html = buildTransactionsHtml([
        { ...sample, payeeHint: '<script>alert(1)</script>' },
      ]);
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).toContain('₹250.00');
    });
  });
});
