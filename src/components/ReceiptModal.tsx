import React, { useState } from 'react';
import { Check, CheckCircle2, Download, Printer, Share2, X } from 'lucide-react';
import { StoreSettings, Transaction } from '../types/pos';
import { formatDateTimeID, formatRupiah } from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  settings,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const buildPlainTextReceipt = () => {
    const lines = [
      `=== ${settings.storeName.toUpperCase()} ===`,
      settings.storeAddress,
      `Telp: ${settings.storePhone}`,
      '--------------------------------',
      `No Struk : ${transaction.receiptNo}`,
      `Waktu    : ${formatDateTimeID(transaction.createdAt)}`,
      `Kasir    : ${transaction.cashierName}`,
      transaction.customerName ? `Pelanggan: ${transaction.customerName}` : '',
      transaction.status === 'void'
        ? 'STATUS   : DIBATALKAN (VOID)'
        : transaction.status === 'hutang'
        ? 'STATUS   : BELUM LUNAS (HUTANG)'
        : 'STATUS   : LUNAS',
      '--------------------------------',
      ...transaction.items.flatMap((item) => {
        const main = `${item.name}\n  ${item.qty} x ${formatRupiah(item.price)} = ${formatRupiah(item.subtotal)}`;
        return item.note ? [main, `  Catatan: ${item.note}`] : [main];
      }),
      '--------------------------------',
      `Subtotal : ${formatRupiah(transaction.subtotal)}`,
      transaction.discountAmount > 0
        ? `Diskon   : -${formatRupiah(transaction.discountAmount)}`
        : '',
      transaction.taxEnabled && transaction.taxAmount > 0
        ? `PPN (${transaction.taxRate}%) : ${formatRupiah(transaction.taxAmount)}`
        : '',
      `TOTAL    : ${formatRupiah(transaction.total)}`,
      `Bayar (${transaction.paymentMethod}) : ${formatRupiah(transaction.amountPaid)}`,
      transaction.status === 'hutang'
        ? `Sisa Hutang : ${formatRupiah(
            transaction.debtAmount ?? Math.max(0, transaction.total - transaction.amountPaid)
          )}`
        : transaction.paymentMethod === 'Tunai'
        ? `Kembali  : ${formatRupiah(transaction.change)}`
        : '',
      '--------------------------------',
      settings.receiptFooter,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTxt = () => {
    const text = buildPlainTextReceipt();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `struk-${transaction.receiptNo}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const text = buildPlainTextReceipt();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Struk ${settings.storeName} - ${transaction.receiptNo}`,
          text,
        });
        return;
      } catch {
        // fallback ke clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-md flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header Modal */}
        <div className="flex items-center justify-between bg-gradient-to-r from-blue-900 to-blue-800 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <CheckCircle2 className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Struk Transaksi</h3>
              <p className="text-[11px] text-blue-100 font-mono">{transaction.receiptNo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white"
            aria-label="Tutup struk"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Area Preview Struk */}
        <div className="overflow-y-auto p-5 bg-slate-100">
          <div
            id="print-receipt-area"
            className="mx-auto max-w-[320px] rounded-2xl border border-slate-200 bg-white p-5 font-mono text-xs text-slate-800 shadow-sm"
          >
            {/* Header Toko di Struk */}
            <div className="text-center border-b-2 border-dashed border-slate-300 pb-3.5 mb-3.5">
              <img
                src="/logo-toko-yasmin.jpg"
                alt={settings.storeName}
                className="mx-auto mb-2 h-14 w-14 rounded-full object-cover ring-2 ring-[#1B3260]/15 print:hidden"
              />
              <div className="text-base font-extrabold tracking-tight text-slate-950 uppercase">
                {settings.storeName}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                {settings.storeAddress}
              </div>
              <div className="text-[11px] text-slate-500">Telp: {settings.storePhone}</div>
            </div>

            {transaction.status === 'void' ? (
              <div className="mb-3 rounded-lg bg-rose-100 py-1.5 text-center text-[11px] font-extrabold text-rose-700">
                *** DIBATALKAN (VOID) ***
              </div>
            ) : transaction.status === 'hutang' ? (
              <div className="mb-3 rounded-lg bg-amber-50 py-1.5 text-center text-[10px] font-extrabold tracking-wider text-amber-800 border border-amber-300">
                BELUM LUNAS (HUTANG)
                {transaction.customerName ? ` • ${transaction.customerName}` : ''}
              </div>
            ) : (
              <div className="mb-3 rounded-lg bg-emerald-50 py-1 text-center text-[10px] font-bold tracking-widest text-emerald-700 border border-emerald-200/70">
                PEMBAYARAN LUNAS
              </div>
            )}

            {/* Info Meta */}
            <div className="space-y-1 border-b border-dashed border-slate-300 pb-3 mb-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Struk</span>
                <span className="font-bold text-slate-900">{transaction.receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span>{formatDateTimeID(transaction.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kasir</span>
                <span className="font-semibold">{transaction.cashierName}</span>
              </div>
            </div>

            {/* Daftar Item */}
            <div className="space-y-2.5 border-b border-dashed border-slate-300 pb-3 mb-3">
              {transaction.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="leading-snug">
                  <div className="font-bold text-slate-900">{item.name}</div>
                  <div className="flex justify-between text-[11px] text-slate-600 mt-0.5">
                    <span>
                      {item.qty} x {formatRupiah(item.price)}
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                  {item.note && (
                    <div className="text-[10px] italic text-slate-500 mt-0.5">
                      Catatan: {item.note}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Ringkasan Biaya */}
            <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3 mb-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatRupiah(transaction.subtotal)}</span>
              </div>
              {transaction.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>
                    Diskon
                    {transaction.discountType === 'persen'
                      ? ` (${transaction.discountValue}%)`
                      : ''}
                  </span>
                  <span>-{formatRupiah(transaction.discountAmount)}</span>
                </div>
              )}
              {transaction.taxEnabled && transaction.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">PPN ({transaction.taxRate}%)</span>
                  <span>{formatRupiah(transaction.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-950">
                <span>TOTAL</span>
                <span>{formatRupiah(transaction.total)}</span>
              </div>
            </div>

            {/* Pembayaran & Kembalian */}
            <div className="space-y-1 border-b-2 border-dashed border-slate-300 pb-3.5 mb-3.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Bayar ({transaction.paymentMethod})</span>
                <span className="font-bold text-slate-900">
                  {formatRupiah(transaction.amountPaid)}
                </span>
              </div>
              {transaction.status === 'hutang' ? (
                <div className="flex justify-between text-xs font-extrabold text-amber-700">
                  <span>Sisa Hutang</span>
                  <span>
                    {formatRupiah(
                      transaction.debtAmount ?? Math.max(0, transaction.total - transaction.amountPaid)
                    )}
                  </span>
                </div>
              ) : (
                transaction.paymentMethod === 'Tunai' && (
                  <div className="flex justify-between text-xs font-extrabold text-emerald-700">
                    <span>Kembalian</span>
                    <span>{formatRupiah(transaction.change)}</span>
                  </div>
                )
              )}
            </div>

            {/* Footer */}
            <div className="text-center text-[10px] leading-relaxed text-slate-500">
              {settings.receiptFooter}
            </div>
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="grid grid-cols-3 gap-2.5 border-t border-slate-200 bg-white p-4">
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1B3260] px-3 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#14264a]"
            title="Cetak ke printer thermal 58mm (EPPOS EP-RPP02 / EP58M)"
          >
            <Printer className="h-4 w-4" />
            Cetak 58mm
          </button>
          <button
            onClick={handleDownloadTxt}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Unduh
          </button>
          <button
            onClick={handleShare}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Tersalin
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Bagikan
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
