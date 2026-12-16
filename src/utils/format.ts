import { Transaction } from '../types/pos';

/**
 * Format angka ke mata uang Rupiah Indonesia (contoh: Rp 15.000).
 */
export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const prefix = safe < 0 ? '-Rp ' : 'Rp ';
  return prefix + Math.abs(safe).toLocaleString('id-ID');
}

/**
 * Format tanggal & waktu ke format Indonesia (contoh: 13 Des 2026, 21.30).
 */
export function formatDateTimeID(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Format tanggal saja (contoh: Minggu, 13 Desember 2026).
 */
export function formatDateLongID(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Ambil string tanggal lokal YYYY-MM-DD untuk filter tanggal.
 */
export function toLocalDateKey(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateReceiptNo(existingTransactions: Pick<Transaction, 'receiptNo'>[] = []): string {
  let maxNum = 0;
  for (const tx of existingTransactions) {
    const match = /^YZAN-(\d+)$/i.exec(tx.receiptNo.trim());
    if (match) {
      const num = Number(match[1]);
      if (Number.isFinite(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  const nextNum = maxNum + 1;
  return `YZAN-${String(nextNum).padStart(2, '0')}`;
}

/**
 * Ekspor daftar transaksi ke file CSV yang kompatibel dengan Microsoft Excel Indonesia/UTF-8 BOM.
 */
export function exportTransactionsToCSV(transactions: Transaction[], filenamePrefix = 'laporan-toko-yasmin'): void {
  const headers = [
    'No Struk',
    'Waktu',
    'Kasir',
    'Status',
    'Daftar Item',
    'Subtotal',
    'Diskon',
    'Pajak',
    'Total Akhir',
    'Metode Pembayaran',
    'Uang Diterima',
    'Sisa Hutang',
    'Pelanggan',
    'Kembalian',
    'Catatan Void',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => {
    const itemsSummary = tx.items
      .map((item) => `${item.name} (${item.qty}x @${item.price}${item.note ? ` [${item.note}]` : ''})`)
      .join('; ');
    return [
      tx.receiptNo,
      formatDateTimeID(tx.createdAt),
      tx.cashierName,
      tx.status === 'void'
        ? 'DIBATALKAN (VOID)'
        : tx.status === 'hutang'
        ? 'BELUM LUNAS (HUTANG)'
        : 'SELESAI',
      itemsSummary,
      tx.subtotal,
      tx.discountAmount,
      tx.taxAmount,
      tx.total,
      tx.paymentMethod,
      tx.amountPaid,
      tx.status === 'hutang' ? tx.debtAmount ?? Math.max(0, tx.total - tx.amountPaid) : 0,
      tx.customerName || '',
      tx.change,
      tx.voidReason || '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  // BOM UTF-8 agar Excel membaca karakter & format dengan benar
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = toLocalDateKey(new Date().toISOString());
  link.href = url;
  link.download = `${filenamePrefix}-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
