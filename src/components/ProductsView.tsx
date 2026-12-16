import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  Edit3,
  History,
  ImagePlus,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { usePOS } from '../context/POSContext';
import { Product } from '../types/pos';
import { formatDateTimeID, formatRupiah } from '../utils/format';
import { compressImageFile, getDefaultProductVisual } from '../utils/productImage';

interface ProductsViewProps {
  onNotify: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

const DEFAULT_CATEGORIES = [
  'Bahan Pokok',
  'Bumbu Dapur',
  'Mie Instan',
  'Minuman',
  'Snack',
  'Rokok',
  'Gas Elpiji',
  'Bahan Bakar',
  'Alat Dapur',
  'Kebutuhan Rumah',
  'Lainnya',
];

const DEFAULT_UNITS = [
  'pcs',
  'kg',
  'gram',
  'liter',
  'bks',
  'btl',
  'dus',
  'pack',
  'sak',
  'tabung',
  'galon',
  'renceng',
];

const emptyForm = {
  id: '',
  name: '',
  sku: '',
  barcode: '',
  category: 'Bahan Pokok',
  price: 0,
  costPrice: 0,
  stock: 0,
  minStock: 5,
  unit: 'pcs',
  imageUrl: '',
};

export const ProductsView: React.FC<ProductsViewProps> = ({ onNotify }) => {
  const { products, stockHistory, saveProduct, deleteProduct, adjustStock } = usePOS();

  const [activeSubTab, setActiveSubTab] = useState<'produk' | 'riwayat'>('produk');
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'semua' | 'menipis' | 'habis'>('semua');

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [isCustomUnit, setIsCustomUnit] = useState(false);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    products.forEach((p) => {
      if (p.category?.trim()) set.add(p.category.trim());
    });
    return Array.from(set);
  }, [products]);

  const unitOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_UNITS);
    products.forEach((p) => {
      if (p.unit?.trim()) set.add(p.unit.trim());
    });
    return Array.from(set);
  }, [products]);

  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustMode, setAdjustMode] = useState<'masuk' | 'opname'>('masuk');
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustNote, setAdjustNote] = useState<string>('');

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length,
    [products]
  );
  const outStockCount = useMemo(
    () => products.filter((p) => p.stock <= 0).length,
    [products]
  );
  const totalInventoryValue = useMemo(
    () => products.reduce((sum, p) => sum + Math.max(0, p.stock) * p.costPrice, 0),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (stockFilter === 'habis' && p.stock > 0) return false;
      if (stockFilter === 'menipis' && (p.stock <= 0 || p.stock > p.minStock)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, stockFilter]);

  const openAddModal = () => {
    setForm({
      ...emptyForm,
      sku: `YSM-${String(products.length + 1).padStart(3, '0')}`,
    });
    setIsCustomCategory(false);
    setIsCustomUnit(false);
    setIsProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      sku: product.sku,
      barcode: product.barcode,
      category: product.category,
      price: product.price,
      costPrice: product.costPrice,
      stock: product.stock,
      minStock: product.minStock,
      unit: product.unit,
      imageUrl: product.imageUrl || '',
    });
    setIsCustomCategory(Boolean(product.category && !categoryOptions.includes(product.category)));
    setIsCustomUnit(Boolean(product.unit && !unitOptions.includes(product.unit)));
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) {
      onNotify('Nama produk dan SKU wajib diisi.', 'warning');
      return;
    }
    saveProduct({
      id: form.id || undefined,
      name: form.name.trim(),
      sku: form.sku.trim(),
      barcode: form.barcode.trim(),
      category: form.category.trim() || 'Umum',
      price: Number(form.price) || 0,
      costPrice: Number(form.costPrice) || 0,
      stock: Number(form.stock) || 0,
      minStock: Number(form.minStock) || 0,
      unit: form.unit.trim() || 'pcs',
      imageUrl: form.imageUrl.trim() || undefined,
    });
    setIsProductModalOpen(false);
    onNotify(form.id ? 'Produk berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.', 'success');
  };

  const handleDelete = (product: Product) => {
    if (window.confirm(`Hapus produk "${product.name}"? Tindakan ini tidak dapat dibatalkan.`)) {
      deleteProduct(product.id);
      onNotify(`Produk "${product.name}" dihapus.`, 'success');
    }
  };

  const openAdjustModal = (product: Product) => {
    setAdjustTarget(product);
    setAdjustMode('masuk');
    setAdjustQty(0);
    setAdjustNote('');
  };

  const handleSaveAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const res = adjustStock(adjustTarget.id, adjustMode, Number(adjustQty) || 0, adjustNote.trim());
    if (!res.ok) {
      onNotify(res.error || 'Gagal menyesuaikan stok.', 'error');
      return;
    }
    setAdjustTarget(null);
    onNotify(`Stok "${adjustTarget.name}" berhasil diperbarui.`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Header & Sub-tab */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-white p-1 shadow-xs">
          <button
            onClick={() => setActiveSubTab('produk')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeSubTab === 'produk'
                ? 'bg-[#1B3260] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Package className="h-4 w-4" />
            Daftar Produk ({products.length})
          </button>
          <button
            onClick={() => setActiveSubTab('riwayat')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeSubTab === 'riwayat'
                ? 'bg-[#1B3260] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <History className="h-4 w-4" />
            Riwayat Stok ({stockHistory.length})
          </button>
        </div>

        {activeSubTab === 'produk' && (
          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#1B3260] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#1B3260]/20 transition-all hover:bg-[#14264a] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Tambah Produk
          </button>
        )}
      </div>

      {activeSubTab === 'produk' ? (
        <>
          {/* Ringkasan Stok Singkat */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setStockFilter('semua')}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition-all hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Produk</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1B3260]/10 text-[#1B3260]">
                  <Package className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {products.length} <span className="text-sm font-semibold text-slate-400">item</span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                Nilai modal stok: <strong className="text-slate-700">{formatRupiah(totalInventoryValue)}</strong>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStockFilter('menipis')}
              className={`rounded-2xl border p-4 text-left shadow-xs transition-all hover:shadow-md ${
                lowStockCount > 0
                  ? 'border-amber-200 bg-amber-50/50 hover:bg-amber-50'
                  : 'border-slate-200/90 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-800">Stok Menipis</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-extrabold text-amber-700">
                {lowStockCount} <span className="text-sm font-semibold text-amber-600/80">produk</span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-amber-700/80">
                Perlu segera restok
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStockFilter('habis')}
              className={`rounded-2xl border p-4 text-left shadow-xs transition-all hover:shadow-md ${
                outStockCount > 0
                  ? 'border-rose-200 bg-rose-50/50 hover:bg-rose-50'
                  : 'border-slate-200/90 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-800">Stok Habis</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-extrabold text-rose-700">
                {outStockCount} <span className="text-sm font-semibold text-rose-600/80">produk</span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-rose-700/80">
                Tidak bisa dijual di kasir
              </div>
            </button>
          </div>

          {/* Filter & Pencarian */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama produk, SKU, barcode, kategori..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm transition-colors focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setStockFilter('semua')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  stockFilter === 'semua'
                    ? 'bg-[#1B3260] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({products.length})
              </button>
              <button
                onClick={() => setStockFilter('menipis')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  stockFilter === 'menipis'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-amber-800 hover:bg-amber-100/70'
                }`}
              >
                Menipis ({lowStockCount})
              </button>
              <button
                onClick={() => setStockFilter('habis')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  stockFilter === 'habis'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-rose-700 hover:bg-rose-100/70'
                }`}
              >
                Habis ({outStockCount})
              </button>
            </div>
          </div>

          {/* Tabel Produk */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Harga Jual</th>
                    <th className="px-4 py-3 text-right">HPP / Modal</th>
                    <th className="px-4 py-3 text-center">Stok</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => {
                    const isOut = p.stock <= 0;
                    const isLow = !isOut && p.stock <= p.minStock;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.imageUrl || getDefaultProductVisual(p)}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.src = getDefaultProductVisual(p);
                              }}
                              className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover bg-slate-50"
                            />
                            <div>
                              <div className="font-semibold text-slate-900">{p.name}</div>
                              <div className="text-xs font-mono text-slate-400">
                                {p.sku} {p.barcode ? `• ${p.barcode}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                            {p.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">
                          {formatRupiah(p.price)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500">
                          {formatRupiah(p.costPrice)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                              isOut
                                ? 'bg-rose-100 text-rose-700'
                                : isLow
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isLow && <AlertTriangle className="h-3 w-3" />}
                            {p.stock} {p.unit}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Min: {p.minStock}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openAdjustModal(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              title="Stok Masuk / Opname"
                            >
                              <ArrowDownUp className="h-3.5 w-3.5 text-emerald-600" />
                              Stok
                            </button>
                            <button
                              onClick={() => openEditModal(p)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                              title="Edit Produk"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(p)}
                              className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Hapus Produk"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                        Tidak ada produk yang sesuai filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Tabel Riwayat Stok */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3 text-right">Perubahan</th>
                  <th className="px-4 py-3 text-right">Stok Akhir</th>
                  <th className="px-4 py-3">Catatan</th>
                  <th className="px-4 py-3">Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTimeID(h.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{h.productName}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${
                          h.type === 'masuk' || h.type === 'void'
                            ? 'bg-emerald-50 text-emerald-700'
                            : h.type === 'penjualan'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {h.type}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        h.qtyChange >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {h.qtyChange > 0 ? `+${h.qtyChange}` : h.qtyChange}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {h.stockAfter}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{h.note}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{h.actor}</td>
                  </tr>
                ))}
                {stockHistory.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      Belum ada riwayat perubahan stok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Produk */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setIsProductModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[92vh] flex flex-col animate-fade-in-scale rounded-3xl bg-white shadow-[0_25px_60px_-15px_rgba(15,23,42,0.35)] border border-slate-200/90 overflow-hidden"
          >
            {/* Header Navy Elegan */}
            <div className="flex items-center justify-between bg-gradient-to-r from-[#1B3260] to-[#264582] px-6 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                  <Package className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold tracking-tight">
                    {form.id ? 'Edit Data Produk' : 'Tambah Produk Baru'}
                  </h3>
                  <p className="text-[11px] text-blue-100/80">
                    Lengkapi informasi barang, harga, dan stok minimum
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="rounded-full bg-white/10 p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="overflow-y-auto p-5 sm:p-6 space-y-4">
              {/* Gambar Produk */}
              <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <img
                  src={
                    form.imageUrl ||
                    getDefaultProductVisual({
                      name: form.name || 'Produk',
                      category: form.category || 'Umum',
                    })
                  }
                  alt="Preview produk"
                  onError={(e) => {
                    e.currentTarget.src = getDefaultProductVisual({
                      name: form.name || 'Produk',
                      category: form.category || 'Umum',
                    });
                  }}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-xs"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3260] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#14264a] transition-colors">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Upload Foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const compressed = await compressImageFile(file);
                            setForm((prev) => ({ ...prev, imageUrl: compressed }));
                          } catch (err) {
                            onNotify(
                              err instanceof Error ? err.message : 'Gagal memproses gambar.',
                              'error'
                            );
                          }
                        }}
                      />
                    </label>
                    {form.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                        className="rounded-xl border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder={
                      form.imageUrl.startsWith('data:')
                        ? 'Foto tersimpan offline (upload baru atau hapus)'
                        : 'Atau tempel link URL gambar produk...'
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#1B3260] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Produk *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Tabung Gas 12 Kg"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition-colors focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Barcode (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    placeholder="Scan / ketik barcode"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  />
                </div>
              </div>

              {/* Kategori & Satuan dengan Pilihan Dropdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Kategori
                  </label>
                  <select
                    value={isCustomCategory ? '__custom__' : form.category}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setIsCustomCategory(true);
                        setForm({ ...form, category: '' });
                      } else {
                        setIsCustomCategory(false);
                        setForm({ ...form, category: e.target.value });
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__custom__">+ Ketik Kategori Baru...</option>
                  </select>
                  {isCustomCategory && (
                    <input
                      type="text"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      placeholder="Ketik nama kategori baru"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#1B3260] focus:outline-none"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Satuan</label>
                  <select
                    value={isCustomUnit ? '__custom__' : form.unit}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setIsCustomUnit(true);
                        setForm({ ...form, unit: '' });
                      } else {
                        setIsCustomUnit(false);
                        setForm({ ...form, unit: e.target.value });
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  >
                    {unitOptions.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                    <option value="__custom__">+ Ketik Satuan Lain...</option>
                  </select>
                  {isCustomUnit && (
                    <input
                      type="text"
                      value={form.unit}
                      onChange={(e) => setForm({ ...form, unit: e.target.value })}
                      placeholder="Misal: lusin / kardus"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#1B3260] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga Jual (Rp) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga Modal / HPP (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.costPrice}
                    onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  />
                </div>
              </div>

              {/* Preview Estimasi Laba */}
              {form.price > 0 && (
                <div
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                    form.price >= form.costPrice
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  <span>Estimasi Laba per {form.unit || 'satuan'}</span>
                  <span className="font-extrabold">
                    {formatRupiah(form.price - form.costPrice)}
                    {form.costPrice > 0 &&
                      ` (${Math.round(((form.price - form.costPrice) / form.costPrice) * 100)}%)`}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {form.id ? 'Stok Saat Ini' : 'Stok Awal'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batas Stok Minimum
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B3260] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#1B3260]/25 transition-all hover:bg-[#14264a] active:scale-[0.98]"
                >
                  {form.id ? 'Simpan Perubahan' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Penyesuaian Stok Cepat */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Penyesuaian Stok</h3>
                <p className="text-xs text-slate-500">
                  {adjustTarget.name} (Stok saat ini: {adjustTarget.stock} {adjustTarget.unit})
                </p>
              </div>
              <button
                onClick={() => setAdjustTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAdjust} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('masuk');
                    setAdjustQty(0);
                  }}
                  className={`rounded-xl border py-2 text-xs font-bold ${
                    adjustMode === 'masuk'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  + Stok Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('opname');
                    setAdjustQty(adjustTarget.stock);
                  }}
                  className={`rounded-xl border py-2 text-xs font-bold ${
                    adjustMode === 'opname'
                      ? 'border-amber-600 bg-amber-50 text-amber-800'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Opname (Set Stok)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {adjustMode === 'masuk'
                    ? `Jumlah Tambahan (${adjustTarget.unit})`
                    : `Jumlah Stok Fisik Baru (${adjustTarget.unit})`}
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Perubahan
                </label>
                <input
                  type="text"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder={
                    adjustMode === 'masuk'
                      ? 'Contoh: Restock dari supplier'
                      : 'Contoh: Stok opname mingguan'
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  Simpan Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
