import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  ChefHat,
  Cigarette,
  Cookie,
  CreditCard,
  CupSoda,
  Flame,
  Fuel,
  Landmark,
  Minus,
  Package,
  PackageX,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Soup,
  StickyNote,
  Trash2,
  Wheat,
  X,
} from 'lucide-react';
import { usePOS } from '../context/POSContext';
import { DiscountType, PaymentMethod, Product, Transaction } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { getDefaultProductVisual } from '../utils/productImage';

interface POSViewProps {
  onTransactionSuccess: (tx: Transaction) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

const PAYMENT_METHODS: { label: PaymentMethod; icon: React.ReactNode }[] = [
  { label: 'Tunai', icon: <Banknote className="h-4 w-4" /> },
  { label: 'QRIS', icon: <QrCode className="h-4 w-4" /> },
  { label: 'Transfer Bank', icon: <Landmark className="h-4 w-4" /> },
  { label: 'Kartu Debit/Kredit', icon: <CreditCard className="h-4 w-4" /> },
];

const QUICK_CASH_AMOUNTS = [10000, 20000, 50000, 100000];

const CATEGORY_STYLES: Record<string, { badge: string; iconBg: string; icon: React.ReactNode }> = {
  'Gas Elpiji': {
    badge: 'bg-cyan-50 text-cyan-800 border-cyan-200/80',
    iconBg: 'bg-cyan-100/80 text-cyan-700',
    icon: <Flame className="h-4 w-4" />,
  },
  'Alat Dapur': {
    badge: 'bg-teal-50 text-teal-800 border-teal-200/80',
    iconBg: 'bg-teal-100/80 text-teal-700',
    icon: <ChefHat className="h-4 w-4" />,
  },
  'Bumbu Dapur': {
    badge: 'bg-lime-50 text-lime-800 border-lime-200/80',
    iconBg: 'bg-lime-100/80 text-lime-700',
    icon: <ChefHat className="h-4 w-4" />,
  },
  'Bahan Bakar': {
    badge: 'bg-rose-50 text-rose-700 border-rose-200/80',
    iconBg: 'bg-rose-100/80 text-rose-600',
    icon: <Fuel className="h-4 w-4" />,
  },
  'Bahan Pokok': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/80',
    iconBg: 'bg-amber-100/80 text-amber-700',
    icon: <Wheat className="h-4 w-4" />,
  },
  'Mie Instan': {
    badge: 'bg-orange-50 text-orange-700 border-orange-200/80',
    iconBg: 'bg-orange-100/80 text-orange-600',
    icon: <Soup className="h-4 w-4" />,
  },
  Minuman: {
    badge: 'bg-sky-50 text-sky-700 border-sky-200/80',
    iconBg: 'bg-sky-100/80 text-sky-600',
    icon: <CupSoda className="h-4 w-4" />,
  },
  Snack: {
    badge: 'bg-purple-50 text-purple-700 border-purple-200/80',
    iconBg: 'bg-purple-100/80 text-purple-600',
    icon: <Cookie className="h-4 w-4" />,
  },
  Rokok: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    iconBg: 'bg-indigo-100/80 text-indigo-600',
    icon: <Cigarette className="h-4 w-4" />,
  },
};

const DEFAULT_CATEGORY_STYLE = {
  badge: 'bg-slate-100 text-slate-600 border-slate-200/70',
  iconBg: 'bg-slate-100 text-slate-500',
  icon: <Package className="h-4 w-4" />,
};

export const POSView: React.FC<POSViewProps> = ({ onTransactionSuccess, onNotify }) => {
  const {
    products,
    cart,
    settings,
    addToCart,
    updateCartQty,
    setCartQtyDirect,
    updateCartNote,
    removeFromCart,
    clearCart,
    processTransaction,
  } = usePOS();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [discountType, setDiscountType] = useState<DiscountType>(settings.defaultDiscountType);
  const [discountValue, setDiscountValue] = useState<number>(settings.defaultDiscountValue);
  const [taxEnabled, setTaxEnabled] = useState<boolean>(settings.taxEnabled);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashReceivedInput, setCashReceivedInput] = useState<string>('');
  const [allowDebt, setAllowDebt] = useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sinkronkan default pajak saat pengaturan berubah
  useEffect(() => {
    setTaxEnabled(settings.taxEnabled);
  }, [settings.taxEnabled]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.category))).sort();
    return ['Semua', ...cats];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCategory = selectedCategory === 'Semua' || p.category === selectedCategory;
      if (!matchCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  // Kalkulasi tagihan
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (subtotal <= 0 || discountValue <= 0) return 0;
    const raw =
      discountType === 'persen'
        ? Math.round((subtotal * Math.min(100, discountValue)) / 100)
        : discountValue;
    return Math.min(subtotal, Math.max(0, raw));
  }, [subtotal, discountType, discountValue]);

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = useMemo(() => {
    if (!taxEnabled || afterDiscount <= 0) return 0;
    return Math.round((afterDiscount * settings.taxRate) / 100);
  }, [taxEnabled, afterDiscount, settings.taxRate]);

  const total = afterDiscount + taxAmount;

  const cashReceived = useMemo(() => {
    const num = Number(cashReceivedInput.replace(/\D/g, ''));
    return Number.isFinite(num) ? num : 0;
  }, [cashReceivedInput]);

  const change = Math.max(0, cashReceived - total);
  const isCashInsufficient = paymentMethod === 'Tunai' && cashReceived < total;
  const isDebtMode = cart.length > 0 && isCashInsufficient && allowDebt;
  const debtRemaining = isDebtMode ? Math.max(0, total - cashReceived) : 0;
  const canCheckout =
    cart.length > 0 &&
    (!isCashInsufficient || (allowDebt && customerName.trim().length > 0));

  const handleAddProduct = (product: Product) => {
    const res = addToCart(product);
    if (!res.ok && res.message) {
      onNotify(res.message, 'warning');
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const exactMatch = products.find(
        (p) => p.barcode.toLowerCase() === q || p.sku.toLowerCase() === q
      );
      if (exactMatch) {
        handleAddProduct(exactMatch);
        setSearchQuery('');
      } else if (filteredProducts.length === 1) {
        handleAddProduct(filteredProducts[0]);
        setSearchQuery('');
      }
    }
  };

  const handleCheckout = () => {
    if (!canCheckout) return;
    const res = processTransaction({
      discountType,
      discountValue,
      taxEnabled,
      taxRate: settings.taxRate,
      paymentMethod,
      amountPaid: paymentMethod === 'Tunai' ? cashReceived : total,
      allowDebt: isDebtMode,
      customerName: isDebtMode ? customerName.trim() : undefined,
      customerPhone: isDebtMode ? customerPhone.trim() : undefined,
    });
    if (!res.ok || !res.transaction) {
      onNotify(res.error || 'Gagal memproses transaksi', 'error');
      return;
    }
    setCashReceivedInput('');
    setAllowDebt(false);
    setCustomerName('');
    setCustomerPhone('');
    setDiscountValue(settings.defaultDiscountValue);
    setEditingNoteId(null);
    setIsMobileCartOpen(false);
    if (res.transaction.status === 'hutang') {
      onNotify(
        `Hutang ${res.transaction.customerName} (${res.transaction.receiptNo}) dicatat! Kurang ${formatRupiah(
          res.transaction.debtAmount || 0
        )}.`,
        'warning'
      );
    } else {
      onNotify(`Transaksi ${res.transaction.receiptNo} berhasil!`, 'success');
    }
    onTransactionSuccess(res.transaction);
  };

  // Shortcut keyboard kasir: F2 fokus pencarian, F9 / Ctrl+Enter proses transaksi
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F9' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault();
        if (canCheckout) {
          handleCheckout();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start pb-20 lg:pb-0">
      {/* PANEL KIRI: Pencarian, Kategori & Grid Produk */}
      <div className="flex flex-col gap-3 lg:col-span-7 xl:col-span-8">
        {/* Bar Pencarian & Filter Kategori */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Cari nama produk, SKU, atau scan barcode... (Tekan F2)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-16 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
            />
            {!searchQuery && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                F2
              </span>
            )}
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#1B3260] text-white shadow-sm shadow-[#1B3260]/20'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid Produk */}
        <div className="pr-0.5">
          {filteredProducts.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-center p-6">
              <PackageX className="h-10 w-10 text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">Produk tidak ditemukan</p>
              <p className="text-xs text-slate-500 mt-1">
                Coba ubah kata kunci pencarian atau pilih kategori lain.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const isOutOfStock = product.stock <= 0;
                const isLowStock = !isOutOfStock && product.stock <= product.minStock;
                const inCart = cart.find((c) => c.productId === product.id);
                const catStyle = CATEGORY_STYLES[product.category] || DEFAULT_CATEGORY_STYLE;

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleAddProduct(product)}
                    disabled={isOutOfStock}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-3 text-left transition-all duration-200 ${
                      isOutOfStock
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-60'
                        : inCart
                        ? 'border-[#1B3260] bg-[#1B3260]/[0.03] shadow-sm ring-1 ring-[#1B3260]/25'
                        : 'border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-[#1B3260]/40 hover:shadow-md active:scale-[0.98]'
                    }`}
                  >
                    <div>
                      {/* Gambar Produk */}
                      <div
                        className={`relative mb-2.5 flex h-24 w-full items-center justify-center overflow-hidden rounded-xl ${
                          product.imageUrl ? 'bg-slate-50' : catStyle.iconBg
                        }`}
                      >
                        <img
                          src={product.imageUrl || getDefaultProductVisual(product)}
                          alt={product.name}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = getDefaultProductVisual(product);
                          }}
                          className={`h-full w-full transition-transform duration-200 group-hover:scale-105 ${
                            product.imageUrl ? 'object-cover' : 'object-contain p-2.5'
                          }`}
                        />
                        {isOutOfStock ? (
                          <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs">
                            Habis
                          </span>
                        ) : isLowStock ? (
                          <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-md bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            Menipis
                          </span>
                        ) : null}
                      </div>

                      <div className="mb-1 flex items-center justify-between gap-1">
                        <span
                          className={`inline-block rounded-md border px-1.5 py-0.5 text-[9px] font-bold ${catStyle.badge}`}
                        >
                          {product.category}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{product.sku}</span>
                      </div>

                      <h3 className="line-clamp-2 text-[13px] font-bold text-slate-900 group-hover:text-[#1B3260] leading-snug">
                        {product.name}
                      </h3>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-end justify-between">
                      <div>
                        {product.price > 0 ? (
                          <div className="text-sm font-extrabold text-[#1B3260]">
                            {formatRupiah(product.price)}
                          </div>
                        ) : (
                          <div className="inline-block rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold text-rose-600">
                            Harga belum diisi
                          </div>
                        )}
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isOutOfStock
                                ? 'bg-rose-500'
                                : isLowStock
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                          />
                          <span>
                            Stok: {product.stock} {product.unit}
                          </span>
                        </div>
                      </div>

                      {inCart ? (
                        <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-[#1B3260] px-2 text-xs font-bold text-white shadow-sm">
                          {inCart.qty}
                        </span>
                      ) : (
                        !isOutOfStock && (
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1B3260]/10 text-[#1B3260] group-hover:bg-[#1B3260] group-hover:text-white transition-colors">
                            <Plus className="h-3.5 w-3.5" />
                          </span>
                        )
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Backdrop Mobile Drawer */}
      {isMobileCartOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setIsMobileCartOpen(false)}
        />
      )}

      {/* PANEL KANAN: Keranjang & Checkout (Side panel di desktop, Drawer di HP/Tablet) */}
      <div
        className={`${
          isMobileCartOpen
            ? 'fixed inset-x-0 bottom-0 top-12 z-50 flex rounded-t-3xl'
            : 'hidden lg:flex rounded-2xl'
        } flex-col border border-slate-200/90 bg-white shadow-xl lg:shadow-sm lg:sticky lg:top-[4.5rem] lg:col-span-5 xl:col-span-4 lg:max-h-[calc(100vh-5.5rem)] overflow-y-auto`}
      >
        {/* Header Keranjang */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50/70 rounded-t-3xl lg:rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1B3260]/10 text-[#1B3260]">
              <ShoppingCart className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Keranjang Belanja</h2>
              <p className="text-[11px] text-slate-500">
                {cart.reduce((a, b) => a + b.qty, 0)} item dipilih
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
              >
                Kosongkan
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(false)}
              className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
              aria-label="Tutup keranjang"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Daftar Item Keranjang */}
        <div className="flex-1 min-h-[135px] overflow-y-auto divide-y divide-slate-100 px-4">
          {cart.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center px-4">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingCart className="h-6 w-6" />
              </div>
              <p className="text-xs font-bold text-slate-600">Keranjang masih kosong</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Klik kartu produk di sebelah kiri untuk mulai transaksi.
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.productId} className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      {formatRupiah(item.price)} / item
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {formatRupiah(item.price * item.qty)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      aria-label="Kurangi jumlah"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={item.maxStock}
                      value={item.qty}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!Number.isNaN(val)) {
                          const res = setCartQtyDirect(item.productId, val);
                          if (!res.ok && res.message) onNotify(res.message, 'warning');
                        }
                      }}
                      className="h-7 w-12 rounded-lg border border-slate-200 text-center text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateCartQty(item.productId, 1);
                        if (!res.ok && res.message) onNotify(res.message, 'warning');
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      aria-label="Tambah jumlah"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingNoteId(editingNoteId === item.productId ? null : item.productId)
                      }
                      className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
                        item.note
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                      title="Tambah catatan item"
                    >
                      <StickyNote className="h-3.5 w-3.5" />
                      Catatan
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {(editingNoteId === item.productId || item.note) && (
                  <input
                    type="text"
                    value={item.note}
                    onChange={(e) => updateCartNote(item.productId, e.target.value)}
                    placeholder="Catatan item (misal: tidak pedas, extra es)..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                )}
              </div>
            ))
          )}
        </div>

        {/* Ringkasan & Pembayaran */}
        <div className="shrink-0 border-t border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
          {/* Diskon & Pajak */}
          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900">{formatRupiah(subtotal)}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Diskon</span>
              <div className="flex items-center gap-1">
                <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setDiscountType('nominal')}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      discountType === 'nominal'
                        ? 'bg-[#1B3260] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Rp
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('persen')}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      discountType === 'persen'
                        ? 'bg-[#1B3260] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    %
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  max={discountType === 'persen' ? 100 : undefined}
                  value={discountValue || ''}
                  onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Potongan Diskon</span>
                <span>-{formatRupiah(discountAmount)}</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                <input
                  type="checkbox"
                  checked={taxEnabled}
                  onChange={(e) => setTaxEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Pajak / PPN ({settings.taxRate}%)</span>
              </label>
              <span className="font-semibold text-slate-900">{formatRupiah(taxAmount)}</span>
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-200 pt-2.5">
              <span className="text-sm font-bold text-slate-900">Total Akhir</span>
              <span className="text-xl font-extrabold text-[#1B3260]">{formatRupiah(total)}</span>
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Metode Pembayaran
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm.label;
                return (
                  <button
                    key={pm.label}
                    type="button"
                    onClick={() => setPaymentMethod(pm.label)}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                      active
                        ? 'border-[#1B3260] bg-[#1B3260]/[0.06] text-[#1B3260] shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {pm.icon}
                    <span className="truncate">{pm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input Tunai & Pecahan Cepat */}
          {paymentMethod === 'Tunai' && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">Uang Diterima</label>
                <div className="flex w-40 items-center rounded-lg border border-slate-300 bg-slate-50/50 px-2.5 py-1.5 focus-within:border-[#1B3260] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1B3260]/15 transition-all">
                  <span className="text-xs font-bold text-slate-400 mr-1">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cashReceivedInput}
                    onChange={(e) => setCashReceivedInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-full bg-transparent text-right text-sm font-extrabold text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashReceivedInput(String(total))}
                  disabled={total === 0}
                  className="rounded-lg bg-[#1B3260]/10 px-2.5 py-1 text-[11px] font-bold text-[#1B3260] hover:bg-[#1B3260]/20 disabled:opacity-40 transition-colors"
                >
                  Uang Pas
                </button>
                {QUICK_CASH_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashReceivedInput(String(amt))}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {formatRupiah(amt)}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                <span className="font-medium text-slate-600">
                  {isDebtMode ? 'Sisa Hutang' : 'Kembalian'}
                </span>
                {cart.length > 0 && isCashInsufficient ? (
                  <span className={`font-bold ${isDebtMode ? 'text-amber-600' : 'text-rose-600'}`}>
                    Kurang {formatRupiah(total - cashReceived)}
                  </span>
                ) : (
                  <span className="text-sm font-extrabold text-emerald-700">
                    {formatRupiah(change)}
                  </span>
                )}
              </div>

              {cart.length > 0 && isCashInsufficient && (
                <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 space-y-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-amber-900">
                    <input
                      type="checkbox"
                      checked={allowDebt}
                      onChange={(e) => setAllowDebt(e.target.checked)}
                      className="h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span>Catat kurang bayar sebagai Hutang / Kasbon</span>
                  </label>

                  {allowDebt && (
                    <div className="space-y-1.5 pt-1">
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Nama pelanggan / penghutang *"
                        className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="No. HP / catatan (opsional)"
                        className="w-full rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tombol Proses Transaksi */}
          <button
            type="button"
            onClick={handleCheckout}
            disabled={!canCheckout}
            className={`w-full rounded-xl py-3.5 text-sm font-bold text-white shadow-lg transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:shadow-none ${
              isDebtMode
                ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/25'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-600/20'
            }`}
          >
            {cart.length > 0
              ? isDebtMode
                ? `Simpan Hutang • Kurang ${formatRupiah(debtRemaining)}`
                : `Bayar & Cetak Struk • ${formatRupiah(total)}`
              : 'Bayar & Cetak Struk (F9)'}
          </button>
        </div>
      </div>

      {/* Tombol Keranjang Mengambang (Khusus HP / Tablet) */}
      <div className="fixed bottom-4 inset-x-4 z-30 lg:hidden">
        <button
          type="button"
          onClick={() => setIsMobileCartOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl bg-[#1B3260] px-5 py-3.5 text-white shadow-xl shadow-[#1B3260]/30 active:scale-[0.99] transition-all hover:bg-[#14264a]"
        >
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <ShoppingCart className="h-5 w-5" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-slate-950">
                  {cart.reduce((a, b) => a + b.qty, 0)}
                </span>
              )}
            </span>
            <div className="text-left">
              <div className="text-xs font-bold text-blue-100">
                {cart.length > 0
                  ? `${cart.reduce((a, b) => a + b.qty, 0)} Item di Keranjang`
                  : 'Keranjang Kosong'}
              </div>
              <div className="text-sm font-extrabold">
                {cart.length > 0 ? formatRupiah(total) : 'Tap untuk lihat'}
              </div>
            </div>
          </div>
          <span className="rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-blue-700 shadow-xs">
            Bayar &rarr;
          </span>
        </button>
      </div>
    </div>
  );
};
