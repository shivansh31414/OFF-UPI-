import { PaymentChannel, TransactionRecord, TxnState } from '../../domain/model/models';
import { assertTransition } from '../../domain/payment/transactionFsm';
import { useAppStore } from '../../state/useAppStore';
import {
  DuplicateEvidenceError,
  findByEvidenceHash,
  findByUtr,
  getTransactionById,
  insertTransaction,
  queryTransactions,
  TransactionQueryFilter,
  updateTransaction,
} from '../db/transactionDao';

export interface CreateInitiatedTransactionInput {
  channel: PaymentChannel;
  bankId: string;
  bankName: string;
  simSlot: 1 | 2 | null;
  amountInr?: number | null;
  payeeHint?: string | null;
  notes?: string | null;
  initialState?: Extract<TxnState, 'INITIATED' | 'FAILED' | 'UNKNOWN'>;
}

export interface ResolveTransactionInput {
  transactionId: string;
  targetState: TxnState;
  sourceEvidence: 'MANUAL' | 'SMS_PASTE';
  utr?: string | null;
  amountInr?: number | null;
  evidenceHash?: string | null;
  notes?: string | null;
}

function generateTransactionId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `txn_${Date.now()}_${rand}`;
}

export function generateReferenceId(): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `SP-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

async function syncRecentToStore(): Promise<void> {
  try {
    const recent = await queryTransactions({ limit: 20 });
    useAppStore.getState().setRecentTransactions(recent);
  } catch {
    // Keep store stable if SQLite is unavailable in a unit test environment.
  }
}

export async function refreshRecentTransactions(limit: number = 20): Promise<TransactionRecord[]> {
  const records = await queryTransactions({ limit });
  useAppStore.getState().setRecentTransactions(records);
  return records;
}

export async function createInitiatedTransaction(
  input: CreateInitiatedTransactionInput,
): Promise<TransactionRecord> {
  const now = Date.now();
  const initialState = input.initialState ?? 'INITIATED';
  assertTransition('NOT_STARTED', 'INITIATED');

  const record: TransactionRecord = {
    id: generateTransactionId(),
    referenceId: generateReferenceId(),
    utr: null,
    channel: input.channel,
    bankId: input.bankId,
    bankName: input.bankName,
    simSlot: input.simSlot,
    amountInr: input.amountInr ?? null,
    payeeHint: input.payeeHint?.trim() || null,
    state: initialState,
    sourceEvidence: null,
    evidenceHash: null,
    notes: input.notes?.trim() || null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await insertTransaction(record);
    await syncRecentToStore();
  } catch {
    // Fallback to in-memory store entry so UI remains responsive if DB write fails.
    const current = useAppStore.getState().recentTransactions;
    useAppStore.getState().setRecentTransactions([record, ...current].slice(0, 20));
  }

  return record;
}

export async function transitionTransactionState(
  transactionId: string,
  targetState: TxnState,
  extra: Partial<Pick<TransactionRecord, 'notes' | 'sourceEvidence' | 'utr' | 'evidenceHash' | 'amountInr'>> = {},
): Promise<TransactionRecord> {
  let existing = await getTransactionById(transactionId).catch(() => null);
  if (!existing) {
    existing =
      useAppStore.getState().recentTransactions.find((r) => r.id === transactionId) ?? null;
  }
  if (!existing) {
    throw new Error(`Transaction ${transactionId} not found.`);
  }

  const nextState =
    existing.state === targetState ? targetState : assertTransition(existing.state, targetState);

  const normalizedUtr = extra.utr?.trim() ? extra.utr.trim().toUpperCase() : existing.utr;
  const normalizedHash = extra.evidenceHash ?? existing.evidenceHash;

  if (normalizedHash) {
    const duplicate = await findByEvidenceHash(normalizedHash, transactionId).catch(() => null);
    if (duplicate) {
      throw new DuplicateEvidenceError(
        `This SMS evidence is already linked to transaction ${duplicate.referenceId ?? duplicate.id}.`,
      );
    }
  }

  if (normalizedUtr) {
    const duplicateUtr = await findByUtr(normalizedUtr, transactionId).catch(() => null);
    if (duplicateUtr) {
      throw new DuplicateEvidenceError(
        `UTR ${normalizedUtr} is already linked to transaction ${duplicateUtr.referenceId ?? duplicateUtr.id}.`,
      );
    }
  }

  const updated: TransactionRecord = {
    ...existing,
    state: nextState,
    utr: normalizedUtr,
    amountInr: extra.amountInr ?? existing.amountInr,
    sourceEvidence: extra.sourceEvidence ?? existing.sourceEvidence,
    evidenceHash: normalizedHash,
    notes: extra.notes !== undefined ? extra.notes : existing.notes,
    updatedAt: Date.now(),
  };

  try {
    await updateTransaction(updated);
    await syncRecentToStore();
  } catch {
    const current = useAppStore.getState().recentTransactions;
    useAppStore
      .getState()
      .setRecentTransactions(current.map((r) => (r.id === updated.id ? updated : r)));
  }

  return updated;
}

export async function resolveTransactionWithEvidence(
  input: ResolveTransactionInput,
): Promise<TransactionRecord> {
  return transitionTransactionState(input.transactionId, input.targetState, {
    sourceEvidence: input.sourceEvidence,
    utr: input.utr,
    amountInr: input.amountInr,
    evidenceHash: input.evidenceHash,
    notes: input.notes,
  });
}

export async function listTransactions(
  filter: TransactionQueryFilter = {},
): Promise<TransactionRecord[]> {
  try {
    return await queryTransactions(filter);
  } catch {
    const records = useAppStore.getState().recentTransactions;
    return records.filter((r) => {
      if (filter.state && filter.state !== 'ALL' && r.state !== filter.state) return false;
      if (filter.channel && filter.channel !== 'ALL' && r.channel !== filter.channel) return false;
      if (filter.search?.trim()) {
        const q = filter.search.trim().toLowerCase();
        const hay = `${r.bankName} ${r.payeeHint ?? ''} ${r.utr ?? ''} ${r.notes ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }
}

export async function loadTransactionById(id: string): Promise<TransactionRecord | null> {
  try {
    const row = await getTransactionById(id);
    if (row) return row;
  } catch {
    // Fallback to store below.
  }
  return useAppStore.getState().recentTransactions.find((r) => r.id === id) ?? null;
}

export { DuplicateEvidenceError };
