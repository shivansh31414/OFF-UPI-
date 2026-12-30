import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { TransactionRecord } from '../../domain/model/models';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(timestamp: number): string {
  try {
    return new Date(timestamp).toISOString().replace('T', ' ').slice(0, 19);
  } catch {
    return String(timestamp);
  }
}

export function buildTransactionsCsv(records: TransactionRecord[]): string {
  const header = [
    'ID',
    'Reference ID',
    'Date (UTC)',
    'State',
    'Channel',
    'Bank',
    'SIM Slot',
    'Amount (INR)',
    'Payee Hint',
    'UTR',
    'Evidence Source',
    'Notes',
  ].join(',');

  const rows = records.map((r) =>
    [
      r.id,
      r.referenceId ?? '',
      formatDate(r.createdAt),
      r.state,
      r.channel,
      r.bankName,
      r.simSlot ?? '',
      r.amountInr ?? '',
      r.payeeHint ?? '',
      r.utr ?? '',
      r.sourceEvidence ?? '',
      r.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [header, ...rows].join('\n');
}

export function buildTransactionsHtml(records: TransactionRecord[]): string {
  const generatedAt = formatDate(Date.now());
  const rowsHtml =
    records.length === 0
      ? '<tr><td colspan="7" style="text-align:center;color:#64748b;padding:18px;">No transactions recorded.</td></tr>'
      : records
          .map(
            (r) => `
      <tr>
        <td>${escapeHtml(formatDate(r.createdAt))}</td>
        <td>${escapeHtml(r.bankName)}</td>
        <td>${escapeHtml(r.channel === 'USSD_99' ? '*99#' : '123PAY')}</td>
        <td>${escapeHtml(r.amountInr != null ? `₹${r.amountInr.toFixed(2)}` : '—')}</td>
        <td>${escapeHtml(r.state)}</td>
        <td>${escapeHtml(r.utr ?? '—')}</td>
        <td>${escapeHtml(r.payeeHint ?? '—')}</td>
      </tr>`,
          )
          .join('');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>SetuPay Offline UPI Journal</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; padding: 24px; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      .meta { font-size: 12px; color: #475569; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
      th { background: #f1f5f9; font-weight: 700; }
      .disclaimer { margin-top: 16px; font-size: 11px; color: #475569; background: #f8fafc; padding: 10px; border-radius: 6px; }
    </style>
  </head>
  <body>
    <h1>SetuPay — Offline UPI Transaction Journal</h1>
    <div class="meta">Generated (UTC): ${escapeHtml(generatedAt)} • Records: ${records.length}</div>
    <table>
      <thead>
        <tr>
          <th>Date (UTC)</th>
          <th>Bank</th>
          <th>Channel</th>
          <th>Amount</th>
          <th>Status</th>
          <th>UTR</th>
          <th>Payee Hint</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="disclaimer">
      This is a personal offline orchestration journal stored locally on your device. It is not an official bank statement. Always verify final settlement with your bank.
    </div>
  </body>
</html>`;
}

export interface ExportResult {
  uri: string;
  shared: boolean;
  format: 'csv' | 'pdf';
}

export async function exportTransactionsCsv(records: TransactionRecord[]): Promise<ExportResult> {
  const csv = buildTransactionsCsv(records);
  const fileName = `setupay-journal-${Date.now()}.csv`;
  const file = new File(Paths.cache, fileName);
  file.write(csv);

  let shared = false;
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export SetuPay CSV Journal',
    });
    shared = true;
  }

  return { uri: file.uri, shared, format: 'csv' };
}

export async function exportTransactionsPdf(records: TransactionRecord[]): Promise<ExportResult> {
  const html = buildTransactionsHtml(records);
  const { uri } = await Print.printToFileAsync({ html });

  let shared = false;
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Export SetuPay PDF Journal',
    });
    shared = true;
  }

  return { uri, shared, format: 'pdf' };
}
