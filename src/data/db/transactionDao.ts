import { PaymentChannel, TransactionRecord, TxnState } from '../../domain/model/models';
import { getDatabase } from './database';

interface TransactionRow {
  id: string;
  reference_id: string | null;
  utr: string | null;
  channel: PaymentChannel;
  bank_id: string;
  bank_name: string;
  sim_slot: 1 | 2 | null;
  amount_inr: number | null;
  payee_hint: string | null;
  state: TxnState;
  source_evidence: 'MANUAL' | 'SMS_PASTE' | null;
  evidence_hash: string | null;
  notes: string | null;
  created_at: number;
  updated_at: number;
}

function mapRowToRecord(row: TransactionRow): TransactionRecord {
  return {
    id: row.id,
    referenceId: row.reference_id,
    utr: row.utr,
    channel: row.channel,
    bankId: row.bank_id,
    bankName: row.bank_name,
    simSlot: row.sim_slot,
    amountInr: row.amount_inr,
    payeeHint: row.payee_hint,
    state: row.state,
    sourceEvidence: row.source_evidence,
    evidenceHash: row.evidence_hash,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class DuplicateEvidenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateEvidenceError';
  }
}

export interface TransactionQueryFilter {
  state?: TxnState | 'ALL';
  channel?: PaymentChannel | 'ALL';
  search?: string;
  limit?: number;
}

export async function insertTransaction(record: TransactionRecord): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO transactions (
      id, reference_id, utr, channel, bank_id, bank_name, sim_slot,
      amount_inr, payee_hint, state, source_evidence, evidence_hash,
      notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    record.id,
    record.referenceId ?? null,
    record.utr ?? null,
    record.channel,
    record.bankId,
    record.bankName,
    record.simSlot ?? null,
    record.amountInr ?? null,
    record.payeeHint ?? null,
    record.state,
    record.sourceEvidence ?? null,
    record.evidenceHash ?? null,
    record.notes ?? null,
    record.createdAt,
    record.updatedAt,
  );
}

export async function updateTransaction(record: TransactionRecord): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE transactions
     SET reference_id = ?,
         utr = ?,
         channel = ?,
         bank_id = ?,
         bank_name = ?,
         sim_slot = ?,
         amount_inr = ?,
         payee_hint = ?,
         state = ?,
         source_evidence = ?,
         evidence_hash = ?,
         notes = ?,
         updated_at = ?
     WHERE id = ?`,
    record.referenceId ?? null,
    record.utr ?? null,
    record.channel,
    record.bankId,
    record.bankName,
    record.simSlot ?? null,
    record.amountInr ?? null,
    record.payeeHint ?? null,
    record.state,
    record.sourceEvidence ?? null,
    record.evidenceHash ?? null,
    record.notes ?? null,
    record.updatedAt,
    record.id,
  );
}

export async function getTransactionById(id: string): Promise<TransactionRecord | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE id = ? LIMIT 1',
    id,
  );
  return row ? mapRowToRecord(row) : null;
}

export async function findByEvidenceHash(
  evidenceHash: string,
  excludeTransactionId?: string,
): Promise<TransactionRecord | null> {
  const db = await getDatabase();
  const row = excludeTransactionId
    ? await db.getFirstAsync<TransactionRow>(
        'SELECT * FROM transactions WHERE evidence_hash = ? AND id != ? LIMIT 1',
        evidenceHash,
        excludeTransactionId,
      )
    : await db.getFirstAsync<TransactionRow>(
        'SELECT * FROM transactions WHERE evidence_hash = ? LIMIT 1',
        evidenceHash,
      );
  return row ? mapRowToRecord(row) : null;
}

export async function findByUtr(
  utr: string,
  excludeTransactionId?: string,
): Promise<TransactionRecord | null> {
  const db = await getDatabase();
  const row = excludeTransactionId
    ? await db.getFirstAsync<TransactionRow>(
        'SELECT * FROM transactions WHERE UPPER(utr) = UPPER(?) AND id != ? LIMIT 1',
        utr,
        excludeTransactionId,
      )
    : await db.getFirstAsync<TransactionRow>(
        'SELECT * FROM transactions WHERE UPPER(utr) = UPPER(?) LIMIT 1',
        utr,
      );
  return row ? mapRowToRecord(row) : null;
}

export async function queryTransactions(
  filter: TransactionQueryFilter = {},
): Promise<TransactionRecord[]> {
  const db = await getDatabase();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.state && filter.state !== 'ALL') {
    clauses.push('state = ?');
    params.push(filter.state);
  }
  if (filter.channel && filter.channel !== 'ALL') {
    clauses.push('channel = ?');
    params.push(filter.channel);
  }
  if (filter.search && filter.search.trim().length > 0) {
    const like = `%${filter.search.trim()}%`;
    clauses.push('(bank_name LIKE ? OR payee_hint LIKE ? OR utr LIKE ? OR notes LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const limitSql = filter.limit ? `LIMIT ${Math.max(1, Math.floor(filter.limit))}` : '';
  const sql = `SELECT * FROM transactions ${whereSql} ORDER BY created_at DESC ${limitSql}`;

  const rows = await db.getAllAsync<TransactionRow>(sql, ...params);
  return rows.map(mapRowToRecord);
}

export async function deleteTransactionById(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}
