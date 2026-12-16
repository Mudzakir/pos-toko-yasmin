import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  PackageCheck,
  Receipt,
  Search,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { usePOS } from '../context/POSContext';
import { PaymentMethod, Transaction } from '../types/pos';
import {
  exportTransactionsToCSV,
  formatDateTimeID,
  formatRupiah,
  toLocalDateKey,
} from '../utils/format';

interface ReportsViewProps {
  onViewReceipt: (tx: Transaction) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'warning') => void;
  initialStatusFilter?: 'semua' | 'selesai' | 'hutang' | 'void';
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  onViewReceipt,
  onNotify,
  initialStatusFilter = 'semua',
}) => {
  const { transactions, voidTransaction, payOffDebt } = usePOS();

  const todayKey = toLocalDateKey(new Date().toISOString());
  const [activePreset, setActivePreset] = useState<'hari_ini' | '7_hari' | 'bulan_ini' | 'semua' | 'custom'>(
    initialStatusFilter === 'hutang' ? 'semua' : 'hari_ini'
  );
  const [dateFrom, setDateFrom] = useState<string>(initialStatusFilter === 'hutang' ? '' : todayKey);
  const [dateTo, setDateTo] = useState<string>(initialStatusFilter === 'hutang' ? '' : todayKey);
  const [statusFilter, setStatusFilter] = useState<'semua' | 'selesai' | 'hutang' | 'void'>(
    initialStatusFilter
  );
  const [search, setSearch] = useState<string>('');
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);
  const [voidReason, setVoidReason] = useState<string>('');

  const setPresetRange = (preset: 'hari_ini' | '7_hari' | 'bulan_ini' | 'semua') => {
    setActivePreset(preset);
    const now = new Date();
    const endKey = toLocalDateKey(now.toISOString());
    if (preset === 'hari_ini') {
      setDateFrom(endKey);
      setDateTo(endKey);
    } else if (preset === '7_hari') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      setDateFrom(toLocalDateKey(start.toISOString()));
      setDateTo(endKey);
    } else if (preset === 'bulan_ini') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(toLocalDateKey(start.toISOString()));
      setDateTo(endKey);
    } else {
      setDateFrom('');
      setDateTo('');
    }
  };

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== 'semua' && tx.status !== statusFilter) return false;
      const txDate = toLocalDateKey(tx.createdAt);
      if (dateFrom && txDate < dateFrom) return false;
      if (dateTo && txDate > dateTo) return false;
      if (!q) return true;
      return (
        tx.receiptNo.toLowerCase().includes(q) ||
        tx.cashierName.toLowerCase().includes(q) ||
        (tx.customerName && tx.customerName.toLowerCase().includes(q)) ||
        (tx.customerPhone && tx.customerPhone.toLowerCase().includes(q)) ||
        tx.paymentMethod.toLowerCase().includes(q) ||
        tx.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [transactions, dateFrom, dateTo, search, statusFilter]);

  const allUnpaidDebts = useMemo(() => {
    const list = transactions.filter((t) => t.status === 'hutang');
    const totalDebt = list.reduce(
      (s, t) => s + (t.debtAmount ?? Math.max(0, t.total - t.amountPaid)),
      0
    );
    return { count: list.length, totalDebt };
  }, [transactions]);

  const summary = useMemo(() => {
    const validTx = filteredTransactions.filter((t) => t.status !== 'void');
    const totalOmzet = validTx.reduce((s, t) => s + t.total, 0);
    const totalPaid = validTx.reduce((s, t) => s + Math.min(t.total, t.amountPaid), 0);
    const totalDebtFiltered = validTx
      .filter((t) => t.status === 'hutang')
      .reduce((s, t) => s + (t.debtAmount ?? Math.max(0, t.total - t.amountPaid)), 0);
    const totalItemsSold = validTx.reduce(
      (s, t) => s + t.items.reduce((acc, i) => acc + i.qty, 0),
      0
    );
    const count = validTx.length;
    const avg = count > 0 ? Math.round(totalOmzet / count) : 0;

    const byPayment: Record<PaymentMethod, number> = {
      Tunai: 0,
      QRIS: 0,
      'Transfer Bank': 0,
      'Kartu Debit/Kredit': 0,
    };

    const productMap = new Map<string, { name: string; qty: number; revenue: number }>();

    validTx.forEach((tx) => {
      byPayment[tx.paymentMethod] = (byPayment[tx.paymentMethod] || 0) + tx.total;
      tx.items.forEach((item) => {
        const existing = productMap.get(item.productId) || {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        existing.qty += item.qty;
        existing.revenue += item.subtotal;
        productMap.set(item.productId, existing);
      });
    });

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return { totalOmzet, totalPaid, totalDebtFiltered, totalItemsSold, count, avg, byPayment, topProducts };
  }, [filteredTransactions]);

  const handlePayOffDebt = (tx: Transaction) => {
    const res = payOffDebt(tx.id);
    if (!res.ok) {
      onNotify(res.error || 'Gagal melunasi hutang.', 'error');
      return;
    }
    onNotify(
      `Hutang ${tx.customerName || tx.receiptNo} (${tx.receiptNo}) telah dilunasi!`,
      'success'
    );
  };

  const handleConfirmVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    const res = voidTransaction(voidTarget.id, voidReason.trim());
    if (!res.ok) {
      onNotify(res.error || 'Gagal membatalkan transaksi.', 'error');
      return;
    }
    onNotify(`Transaksi ${voidTarget.receiptNo} dibatalkan (void) & stok dikembalikan.`, 'success');
    setVoidTarget(null);
    setVoidReason('');
  };

  return (
    <div className="space-y-4">
      {/* Filter Periode & Ekspor */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'hari_ini', label: 'Hari Ini' },
                { id: '7_hari', label: '7 Hari' },
                { id: 'bulan_ini', label: 'Bulan Ini' },
                { id: 'semua', label: 'Semua' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetRange(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  activePreset === p.id
                    ? 'bg-[#1B3260] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setActivePreset('custom');
                setDateFrom(e.target.value);
              }}
              className="bg-transparent py-0.5 text-xs font-medium text-slate-700 focus:outline-none"
            />
            <span className="text-slate-400">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setActivePreset('custom');
                setDateTo(e.target.value);
              }}
              className="bg-transparent py-0.5 text-xs font-medium text-slate-700 focus:outline-none"
            />
          </div>
        </div>

        <button
          onClick={() => exportTransactionsToCSV(filteredTransactions)}
          disabled={filteredTransactions.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B3260] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#1B3260]/20 transition-all hover:bg-[#14264a] active:scale-[0.98] disabled:bg-slate-300 disabled:shadow-none"
        >
          <Download className="h-4 w-4" />
          Ekspor CSV / Excel
        </button>
      </div>

      {/* Kartu Ringkasan KPI */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Omzet (Valid)</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {formatRupiah(summary.totalOmzet)}
          </div>
          <div className="mt-1 text-[11px] font-medium text-slate-500">
            Uang masuk:{' '}
            <span className="font-bold text-emerald-700">{formatRupiah(summary.totalPaid)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Jumlah Transaksi</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1B3260]/10 text-[#1B3260]">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {summary.count} <span className="text-sm font-semibold text-slate-400">struk</span>
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <PackageCheck className="h-3.5 w-3.5 text-slate-400" />
            <span>{summary.totalItemsSold} item terjual</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Rata-rata Transaksi</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {formatRupiah(summary.avg)}
          </div>
          <div className="mt-1 text-[11px] font-medium text-slate-500">
            Nilai rata-rata per struk
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('hutang');
            setActivePreset('semua');
            setDateFrom('');
            setDateTo('');
          }}
          className={`rounded-2xl border p-4 text-left shadow-xs transition-all hover:shadow-md ${
            allUnpaidDebts.count > 0
              ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50/70 hover:border-amber-400'
              : 'border-slate-200/90 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-900">Piutang / Hutang Aktif</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-amber-700">
            {formatRupiah(allUnpaidDebts.totalDebt)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-amber-800/80">
            {allUnpaidDebts.count} transaksi belum lunas • Klik untuk lihat
          </div>
        </button>
      </div>

      {/* Rincian Metode Pembayaran & Produk Terlaris */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#1B3260]">
            <BarChart3 className="h-4 w-4" />
            Rincian Metode Pembayaran
          </h3>
          <div className="space-y-3 text-sm">
            {(Object.keys(summary.byPayment) as PaymentMethod[]).map((method) => {
              const amount = summary.byPayment[method];
              const pct =
                summary.totalOmzet > 0 ? Math.round((amount / summary.totalOmzet) * 100) : 0;
              const barColor =
                method === 'Tunai'
                  ? 'bg-emerald-500'
                  : method === 'QRIS'
                  ? 'bg-blue-500'
                  : method === 'Transfer Bank'
                  ? 'bg-indigo-500'
                  : 'bg-amber-500';
              return (
                <div key={method} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{method}</span>
                    <span className="font-bold text-slate-900">
                      {formatRupiah(amount)}{' '}
                      <span className="ml-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {pct}%
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#1B3260]">
            <TrendingUp className="h-4 w-4" />
            Produk Terlaris
          </h3>
          {summary.topProducts.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Belum ada data penjualan pada periode ini.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              {summary.topProducts.map((tp, idx) => {
                const maxQty = summary.topProducts[0]?.qty || 1;
                const widthPct = Math.round((tp.qty / maxQty) * 100);
                const badgeStyle =
                  idx === 0
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : idx === 1
                    ? 'bg-slate-200 text-slate-700 border-slate-300'
                    : idx === 2
                    ? 'bg-orange-100 text-orange-800 border-orange-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';
                return (
                  <div key={tp.name} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-extrabold ${badgeStyle}`}
                        >
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-800">{tp.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-[#1B3260]">{tp.qty} terjual</span>
                        <span className="ml-2 text-slate-400">•</span>
                        <span className="ml-2 font-semibold text-slate-600">
                          {formatRupiah(tp.revenue)}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#1B3260]/75 transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Pencarian & Tabel Riwayat Transaksi */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 mr-2">
              Riwayat Transaksi ({filteredTransactions.length})
            </h3>
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'selesai', label: 'Lunas' },
                  { id: 'hutang', label: `Hutang (${allUnpaidDebts.count})` },
                  { id: 'void', label: 'Void' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                    statusFilter === tab.id
                      ? tab.id === 'hutang'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari struk, pelanggan, produk..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">No. Struk & Waktu</th>
                <th className="px-4 py-3">Kasir</th>
                <th className="px-4 py-3">Item Terjual</th>
                <th className="px-4 py-3">Pembayaran</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-bold text-slate-900">
                      {tx.receiptNo}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatDateTimeID(tx.createdAt)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{tx.cashierName}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-xs">
                    {tx.items.map((i) => `${i.name} (${i.qty}x)`).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold text-slate-800">{tx.paymentMethod}</span>
                    {tx.status === 'hutang' ? (
                      <div className="text-[11px] font-semibold text-amber-700">
                        {tx.customerName || 'Pelanggan'} • Kurang:{' '}
                        {formatRupiah(tx.debtAmount ?? Math.max(0, tx.total - tx.amountPaid))}
                      </div>
                    ) : (
                      tx.paymentMethod === 'Tunai' && (
                        <div className="text-[11px] text-slate-500">
                          Kembali: {formatRupiah(tx.change)}
                        </div>
                      )
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {formatRupiah(tx.total)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {tx.status === 'void' ? (
                      <span
                        className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700"
                        title={tx.voidReason}
                      >
                        Void
                      </span>
                    ) : tx.status === 'hutang' ? (
                      <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-300">
                        Hutang
                      </span>
                    ) : (
                      <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        Selesai
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onViewReceipt(tx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        Struk
                      </button>
                      {tx.status === 'hutang' && (
                        <button
                          onClick={() => handlePayOffDebt(tx)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Lunasi
                        </button>
                      )}
                      {tx.status !== 'void' && (
                        <button
                          onClick={() => setVoidTarget(tx)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Void
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    Belum ada transaksi pada periode atau pencarian ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Konfirmasi Void */}
      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">
              Batalkan Transaksi (Void)?
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Struk <span className="font-mono font-bold">{voidTarget.receiptNo}</span> senilai{' '}
              <span className="font-bold">{formatRupiah(voidTarget.total)}</span> akan dibatalkan
              dan seluruh stok item akan dikembalikan otomatis.
            </p>
            <form onSubmit={handleConfirmVoid} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alasan Pembatalan / Retur *
                </label>
                <input
                  type="text"
                  required
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="Misal: Salah input item / pelanggan batal beli"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVoidTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
                >
                  Ya, Void Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
