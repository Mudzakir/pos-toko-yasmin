import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, INITIAL_PRODUCTS } from '../data/seedData';
import {
  pullFromGoogleSheet,
  pushActionToGoogleSheet,
} from '../services/googleSheetsService';
import {
  CartItem,
  CashierAccount,
  DiscountType,
  PaymentMethod,
  PendingSyncItem,
  Product,
  StockHistory,
  StoreSettings,
  Transaction,
  TransactionItem,
  UserRole,
} from '../types/pos';
import { generateId, generateReceiptNo } from '../utils/format';

const STORAGE_KEYS = {
  PRODUCTS: 'pos_yasmin_products_v2',
  TRANSACTIONS: 'pos_yasmin_transactions_v1',
  STOCK_HISTORY: 'pos_yasmin_stock_history_v1',
  SETTINGS: 'pos_yasmin_settings_v1',
  CART: 'pos_yasmin_cart_v1',
  ROLE: 'pos_yasmin_role_v1',
  PENDING_SYNC: 'pos_yasmin_pending_sync_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ProcessTransactionParams {
  discountType: DiscountType;
  discountValue: number;
  taxEnabled: boolean;
  taxRate: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  allowDebt?: boolean;
  customerName?: string;
  customerPhone?: string;
}

interface POSContextValue {
  role: UserRole;
  switchRole: (targetRole: UserRole, pin?: string) => { ok: boolean; error?: string };
  loginWithCredentials: (
    username: string,
    password: string
  ) => { ok: boolean; role?: UserRole; error?: string };
  registerCashier: (
    name: string,
    username: string,
    password: string
  ) => { ok: boolean; error?: string; account?: CashierAccount };
  products: Product[];
  transactions: Transaction[];
  stockHistory: StockHistory[];
  settings: StoreSettings;
  cart: CartItem[];
  pendingSync: PendingSyncItem[];
  isSyncing: boolean;
  lastSyncMessage: string | null;

  // Keranjang
  addToCart: (product: Product) => { ok: boolean; message?: string };
  updateCartQty: (productId: string, delta: number) => { ok: boolean; message?: string };
  setCartQtyDirect: (productId: string, qty: number) => { ok: boolean; message?: string };
  updateCartNote: (productId: string, note: string) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  // Transaksi
  processTransaction: (params: ProcessTransactionParams) => {
    ok: boolean;
    transaction?: Transaction;
    error?: string;
  };
  voidTransaction: (transactionId: string, reason: string) => { ok: boolean; error?: string };
  payOffDebt: (transactionId: string) => { ok: boolean; transaction?: Transaction; error?: string };

  // Produk & Stok
  saveProduct: (productData: Omit<Product, 'id' | 'updatedAt'> & { id?: string }) => Product;
  deleteProduct: (productId: string) => void;
  adjustStock: (
    productId: string,
    mode: 'masuk' | 'opname',
    qtyValue: number,
    note: string
  ) => { ok: boolean; error?: string };

  // Pengaturan & Sync
  updateSettings: (partial: Partial<StoreSettings>) => void;
  syncNow: () => Promise<{ ok: boolean; message: string }>;
  pullSheetData: () => Promise<{ ok: boolean; message: string }>;
  pushAllToSheet: () => Promise<{ ok: boolean; message: string }>;
}

const POSContext = createContext<POSContextValue | null>(null);

export const POSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>(() => readStorage<UserRole>(STORAGE_KEYS.ROLE, 'kasir'));
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    const seedById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
    const seedByName = new Map(INITIAL_PRODUCTS.map((p) => [p.name.toLowerCase(), p]));
    const migrated = saved.map((prod) => {
      const seedMatch = seedById.get(prod.id) || seedByName.get(prod.name.toLowerCase());
      if (
        seedMatch &&
        (prod.category === 'Alat Dapur' ||
          (prod.category === 'Bahan Pokok' && seedMatch.category !== 'Bahan Pokok'))
      ) {
        return { ...prod, category: seedMatch.category };
      }
      return prod;
    });
    const savedIds = new Set(migrated.map((p) => p.id));
    const missingSeeds = INITIAL_PRODUCTS.filter((p) => !savedIds.has(p.id));
    return missingSeeds.length > 0 ? [...migrated, ...missingSeeds] : migrated;
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    readStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, [])
  );
  const [stockHistory, setStockHistory] = useState<StockHistory[]>(() =>
    readStorage<StockHistory[]>(STORAGE_KEYS.STOCK_HISTORY, [])
  );
  const [settings, setSettings] = useState<StoreSettings>(() => {
    const saved = readStorage<Partial<StoreSettings>>(STORAGE_KEYS.SETTINGS, {});
    const merged: StoreSettings = {
      ...DEFAULT_SETTINGS,
      ...saved,
    };
    if (merged.storeAddress === 'Jl. Melati Raya No. 18, Kel. Sukamaju') {
      merged.storeAddress = DEFAULT_SETTINGS.storeAddress;
    }
    if (merged.storePhone === '0812-3456-7890') {
      merged.storePhone = DEFAULT_SETTINGS.storePhone;
    }
    if (!Array.isArray(merged.cashierAccounts) || merged.cashierAccounts.length === 0) {
      merged.cashierAccounts = DEFAULT_SETTINGS.cashierAccounts;
    }
    return merged;
  });
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(STORAGE_KEYS.CART, []));
  const [pendingSync, setPendingSync] = useState<PendingSyncItem[]>(() =>
    readStorage<PendingSyncItem[]>(STORAGE_KEYS.PENDING_SYNC, [])
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);

  // Persistensi otomatis ke localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ROLE, JSON.stringify(role));
  }, [role]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STOCK_HISTORY, JSON.stringify(stockHistory));
  }, [stockHistory]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PENDING_SYNC, JSON.stringify(pendingSync));
  }, [pendingSync]);

  // Helper kirim aksi ke Google Sheets atau masukkan ke antrean offline
  const dispatchSheetSync = useCallback(
    async (action: PendingSyncItem['action'], payload: unknown) => {
      const url = settings.googleSheetWebAppUrl?.trim();
      if (!url || !settings.autoSync) {
        if (url && !settings.autoSync) {
          setPendingSync((prev) => [
            ...prev,
            { id: generateId('sync'), action, payload, createdAt: new Date().toISOString() },
          ]);
        }
        return;
      }

      const result = await pushActionToGoogleSheet(url, action, payload);
      if (!result.ok) {
        setPendingSync((prev) => [
          ...prev,
          { id: generateId('sync'), action, payload, createdAt: new Date().toISOString() },
        ]);
        setLastSyncMessage(`Tertunda: ${result.error || 'Gagal kirim ke Sheet'}`);
      } else {
        setLastSyncMessage(`Tersinkron ke Google Sheets (${new Date().toLocaleTimeString('id-ID')})`);
      }
    },
    [settings.googleSheetWebAppUrl, settings.autoSync]
  );

  const loginWithCredentials = useCallback(
    (username: string, password: string) => {
      const u = username.trim().toLowerCase();
      const adminUser = (settings.adminUsername || 'admin').trim().toLowerCase();
      const adminPass = settings.adminPin || '1234';

      if (!u || !password) {
        return { ok: false, error: 'Username dan password wajib diisi.' };
      }

      if (u === adminUser && password === adminPass) {
        setRole('admin');
        setSettings((prev) => ({ ...prev, cashierName: 'Admin' }));
        return { ok: true, role: 'admin' as UserRole };
      }

      const accounts =
        Array.isArray(settings.cashierAccounts) && settings.cashierAccounts.length > 0
          ? settings.cashierAccounts
          : DEFAULT_SETTINGS.cashierAccounts;

      const matchedCashier = accounts.find(
        (acc) => acc.username.trim().toLowerCase() === u && acc.password === password
      );

      if (matchedCashier) {
        setRole('kasir');
        setSettings((prev) => ({ ...prev, cashierName: matchedCashier.name || 'Kasir' }));
        return { ok: true, role: 'kasir' as UserRole };
      }

      return { ok: false, error: 'Username atau password salah.' };
    },
    [settings.adminUsername, settings.adminPin, settings.cashierAccounts]
  );

  const switchRole = useCallback(
    (targetRole: UserRole, pin?: string) => {
      if (targetRole === 'kasir') {
        setRole('kasir');
        return { ok: true };
      }
      if (!settings.adminPin || pin === settings.adminPin) {
        setRole('admin');
        return { ok: true };
      }
      return { ok: false, error: 'PIN Admin salah. Silakan coba lagi.' };
    },
    [settings.adminPin]
  );

  const addToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        return { ok: false, message: `Stok "${product.name}" habis!` };
      }
      let added = true;
      let msg = '';
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        if (existing) {
          if (existing.qty >= product.stock) {
            added = false;
            msg = `Stok "${product.name}" tersisa ${product.stock} ${product.unit}.`;
            return prev;
          }
          return prev.map((item) =>
            item.productId === product.id
              ? { ...item, qty: item.qty + 1, maxStock: product.stock, price: product.price }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            sku: product.sku,
            price: product.price,
            costPrice: product.costPrice,
            qty: 1,
            note: '',
            maxStock: product.stock,
          },
        ];
      });
      return { ok: added, message: msg || undefined };
    },
    []
  );

  const updateCartQty = useCallback(
    (productId: string, delta: number) => {
      let ok = true;
      let message = '';
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? product.stock : 9999;

      setCart((prev) =>
        prev
          .map((item) => {
            if (item.productId !== productId) return item;
            const nextQty = item.qty + delta;
            if (nextQty <= 0) return null;
            if (nextQty > maxStock) {
              ok = false;
              message = `Maksimal stok tersedia: ${maxStock}`;
              return item;
            }
            return { ...item, qty: nextQty, maxStock };
          })
          .filter((x): x is CartItem => x !== null)
      );
      return { ok, message: message || undefined };
    },
    [products]
  );

  const setCartQtyDirect = useCallback(
    (productId: string, qty: number) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? product.stock : 9999;
      if (qty <= 0) {
        setCart((prev) => prev.filter((item) => item.productId !== productId));
        return { ok: true };
      }
      if (qty > maxStock) {
        return { ok: false, message: `Stok tersisa hanya ${maxStock}` };
      }
      setCart((prev) =>
        prev.map((item) => (item.productId === productId ? { ...item, qty, maxStock } : item))
      );
      return { ok: true };
    },
    [products]
  );

  const updateCartNote = useCallback((productId: string, note: string) => {
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, note } : item))
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const processTransaction = useCallback(
    (params: ProcessTransactionParams) => {
      if (cart.length === 0) {
        return { ok: false, error: 'Keranjang masih kosong.' };
      }

      // Cek kecukupan stok terkini
      for (const item of cart) {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod || prod.stock < item.qty) {
          return {
            ok: false,
            error: `Stok "${item.name}" tidak mencukupi (tersisa ${prod ? prod.stock : 0}).`,
          };
        }
      }

      const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      const rawDiscount =
        params.discountType === 'persen'
          ? Math.round((subtotal * Math.min(100, Math.max(0, params.discountValue))) / 100)
          : Math.max(0, params.discountValue);
      const discountAmount = Math.min(subtotal, rawDiscount);
      const afterDiscount = Math.max(0, subtotal - discountAmount);
      const taxAmount = params.taxEnabled
        ? Math.round((afterDiscount * Math.max(0, params.taxRate)) / 100)
        : 0;
      const total = afterDiscount + taxAmount;

      const amountPaid =
        params.paymentMethod === 'Tunai' ? params.amountPaid : total;

      const isDebt = Boolean(params.allowDebt && params.paymentMethod === 'Tunai' && amountPaid < total);

      if (params.paymentMethod === 'Tunai' && amountPaid < total && !params.allowDebt) {
        return { ok: false, error: 'Uang tunai yang diterima kurang dari total tagihan.' };
      }

      if (isDebt && !params.customerName?.trim()) {
        return { ok: false, error: 'Nama pelanggan wajib diisi untuk mencatat hutang.' };
      }

      const debtAmount = isDebt ? Math.max(0, total - amountPaid) : 0;
      const change = Math.max(0, amountPaid - total);
      const nowIso = new Date().toISOString();
      const receiptNo = generateReceiptNo(transactions);

      const txItems: TransactionItem[] = cart.map((c) => ({
        productId: c.productId,
        name: c.name,
        sku: c.sku,
        price: c.price,
        costPrice: c.costPrice,
        qty: c.qty,
        note: c.note,
        subtotal: c.price * c.qty,
      }));

      const newTransaction: Transaction = {
        id: generateId('trx'),
        receiptNo,
        createdAt: nowIso,
        cashierName: settings.cashierName || 'Kasir',
        items: txItems,
        subtotal,
        discountType: params.discountType,
        discountValue: params.discountValue,
        discountAmount,
        taxEnabled: params.taxEnabled,
        taxRate: params.taxRate,
        taxAmount,
        total,
        paymentMethod: params.paymentMethod,
        amountPaid,
        change,
        status: isDebt ? 'hutang' : 'selesai',
        customerName: isDebt ? params.customerName?.trim() : undefined,
        customerPhone: isDebt && params.customerPhone?.trim() ? params.customerPhone.trim() : undefined,
        debtAmount,
        syncedToSheet: Boolean(settings.googleSheetWebAppUrl && settings.autoSync),
      };

      const updatedProductsList: Product[] = [];
      const newHistories: StockHistory[] = [];

      const nextProducts = products.map((p) => {
        const cartItem = cart.find((c) => c.productId === p.id);
        if (!cartItem) return p;
        const stockBefore = p.stock;
        const stockAfter = Math.max(0, stockBefore - cartItem.qty);
        const updated: Product = { ...p, stock: stockAfter, updatedAt: nowIso };
        updatedProductsList.push(updated);
        newHistories.push({
          id: generateId('stk'),
          productId: p.id,
          productName: p.name,
          type: 'penjualan',
          qtyChange: -cartItem.qty,
          stockBefore,
          stockAfter,
          note: `Penjualan ${receiptNo}`,
          createdAt: nowIso,
          actor: settings.cashierName || 'Kasir',
        });
        return updated;
      });

      setProducts(nextProducts);
      setTransactions((prev) => [newTransaction, ...prev]);
      setStockHistory((prev) => [...newHistories, ...prev]);
      setCart([]);

      void dispatchSheetSync('create_transaction', {
        transaction: newTransaction,
        updatedProducts: updatedProductsList,
        stockHistories: newHistories,
      });

      return { ok: true, transaction: newTransaction };
    },
    [cart, products, settings, transactions, dispatchSheetSync]
  );

  const payOffDebt = useCallback(
    (transactionId: string) => {
      const target = transactions.find((t) => t.id === transactionId);
      if (!target) {
        return { ok: false, error: 'Transaksi tidak ditemukan.' };
      }
      if (target.status !== 'hutang') {
        return { ok: false, error: 'Transaksi ini sudah lunas atau dibatalkan.' };
      }
      const nowIso = new Date().toISOString();
      const updatedTx: Transaction = {
        ...target,
        status: 'selesai',
        amountPaid: target.total,
        debtAmount: 0,
        paidAt: nowIso,
      };
      setTransactions((prev) => prev.map((t) => (t.id === transactionId ? updatedTx : t)));
      void dispatchSheetSync('pay_off_debt', { transaction: updatedTx });
      return { ok: true, transaction: updatedTx };
    },
    [transactions, dispatchSheetSync]
  );

  const voidTransaction = useCallback(
    (transactionId: string, reason: string) => {
      const target = transactions.find((t) => t.id === transactionId);
      if (!target) {
        return { ok: false, error: 'Transaksi tidak ditemukan.' };
      }
      if (target.status === 'void') {
        return { ok: false, error: 'Transaksi sudah pernah dibatalkan (void).' };
      }

      const nowIso = new Date().toISOString();
      const updatedProductsList: Product[] = [];
      const newHistories: StockHistory[] = [];

      const nextProducts = products.map((p) => {
        const soldQty = target.items
          .filter((i) => i.productId === p.id)
          .reduce((acc, i) => acc + i.qty, 0);
        if (soldQty <= 0) return p;

        const stockBefore = p.stock;
        const stockAfter = stockBefore + soldQty;
        const updated: Product = { ...p, stock: stockAfter, updatedAt: nowIso };
        updatedProductsList.push(updated);
        newHistories.push({
          id: generateId('stk'),
          productId: p.id,
          productName: p.name,
          type: 'void',
          qtyChange: soldQty,
          stockBefore,
          stockAfter,
          note: `Void ${target.receiptNo}: ${reason || 'Retur transaksi'}`,
          createdAt: nowIso,
          actor: role === 'admin' ? 'Admin' : settings.cashierName || 'Kasir',
        });
        return updated;
      });

      const updatedTx: Transaction = {
        ...target,
        status: 'void',
        voidReason: reason || 'Dibatalkan oleh kasir/admin',
        voidedAt: nowIso,
      };

      setProducts(nextProducts);
      setTransactions((prev) =>
        prev.map((t) => (t.id === transactionId ? updatedTx : t))
      );
      setStockHistory((prev) => [...newHistories, ...prev]);

      void dispatchSheetSync('void_transaction', {
        transaction: updatedTx,
        updatedProducts: updatedProductsList,
        stockHistories: newHistories,
      });

      return { ok: true };
    },
    [transactions, products, role, settings.cashierName, dispatchSheetSync]
  );

  const saveProduct = useCallback(
    (productData: Omit<Product, 'id' | 'updatedAt'> & { id?: string }) => {
      const nowIso = new Date().toISOString();
      const isEdit = Boolean(productData.id);
      const saved: Product = {
        ...productData,
        id: productData.id || generateId('prd'),
        updatedAt: nowIso,
      };

      setProducts((prev) => {
        if (isEdit) {
          return prev.map((p) => (p.id === saved.id ? saved : p));
        }
        return [saved, ...prev];
      });

      if (!isEdit && saved.stock > 0) {
        const initHist: StockHistory = {
          id: generateId('stk'),
          productId: saved.id,
          productName: saved.name,
          type: 'masuk',
          qtyChange: saved.stock,
          stockBefore: 0,
          stockAfter: saved.stock,
          note: 'Stok awal produk baru',
          createdAt: nowIso,
          actor: 'Admin',
        };
        setStockHistory((prev) => [initHist, ...prev]);
      }

      void dispatchSheetSync('upsert_product', saved);
      return saved;
    },
    [dispatchSheetSync]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      void dispatchSheetSync('delete_product', { id: productId });
    },
    [dispatchSheetSync]
  );

  const adjustStock = useCallback(
    (productId: string, mode: 'masuk' | 'opname', qtyValue: number, note: string) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return { ok: false, error: 'Produk tidak ditemukan.' };

      const nowIso = new Date().toISOString();
      const stockBefore = product.stock;
      const stockAfter = mode === 'masuk' ? stockBefore + qtyValue : Math.max(0, qtyValue);
      const qtyChange = stockAfter - stockBefore;

      const updatedProduct: Product = {
        ...product,
        stock: stockAfter,
        updatedAt: nowIso,
      };

      const historyEntry: StockHistory = {
        id: generateId('stk'),
        productId: product.id,
        productName: product.name,
        type: mode,
        qtyChange,
        stockBefore,
        stockAfter,
        note: note || (mode === 'masuk' ? 'Tambah stok masuk' : 'Penyesuaian opname stok'),
        createdAt: nowIso,
        actor: 'Admin',
      };

      setProducts((prev) => prev.map((p) => (p.id === productId ? updatedProduct : p)));
      setStockHistory((prev) => [historyEntry, ...prev]);

      void dispatchSheetSync('adjust_stock', {
        product: updatedProduct,
        history: historyEntry,
      });

      return { ok: true };
    },
    [products, dispatchSheetSync]
  );

  const updateSettings = useCallback(
    (partial: Partial<StoreSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        void dispatchSheetSync('save_settings', next);
        return next;
      });
    },
    [dispatchSheetSync]
  );

  const registerCashier = useCallback(
    (name: string, username: string, password: string) => {
      const cleanName = name.trim();
      const cleanUser = username.trim();
      const lowerUser = cleanUser.toLowerCase();

      if (!cleanName || !cleanUser || !password) {
        return { ok: false, error: 'Nama, username, dan password wajib diisi.' };
      }
      if (cleanUser.includes(' ')) {
        return { ok: false, error: 'Username tidak boleh mengandung spasi.' };
      }
      if (password.length < 4) {
        return { ok: false, error: 'Password minimal 4 karakter.' };
      }

      const adminUser = (settings.adminUsername || 'admin').trim().toLowerCase();
      const currentAccounts =
        Array.isArray(settings.cashierAccounts) && settings.cashierAccounts.length > 0
          ? settings.cashierAccounts
          : DEFAULT_SETTINGS.cashierAccounts;

      if (
        lowerUser === adminUser ||
        currentAccounts.some((acc) => acc.username.trim().toLowerCase() === lowerUser)
      ) {
        return { ok: false, error: `Username "${cleanUser}" sudah digunakan. Pilih yang lain.` };
      }

      const newAccount: CashierAccount = {
        id: generateId('kasir'),
        name: cleanName,
        username: cleanUser,
        password,
      };

      updateSettings({
        cashierAccounts: [...currentAccounts, newAccount],
      });

      return { ok: true, account: newAccount };
    },
    [settings.adminUsername, settings.cashierAccounts, updateSettings]
  );

  const syncNow = useCallback(async () => {
    const url = settings.googleSheetWebAppUrl?.trim();
    if (!url) {
      return { ok: false, message: 'URL Google Apps Script belum diatur di Pengaturan.' };
    }
    if (pendingSync.length === 0) {
      return { ok: true, message: 'Semua data sudah tersinkron dengan Google Sheets.' };
    }

    setIsSyncing(true);
    let successCount = 0;
    const remaining: PendingSyncItem[] = [];

    for (const item of pendingSync) {
      const res = await pushActionToGoogleSheet(url, item.action, item.payload);
      if (res.ok) {
        successCount++;
      } else {
        remaining.push(item);
      }
    }

    setPendingSync(remaining);
    setIsSyncing(false);

    if (remaining.length === 0) {
      const msg = `${successCount} perubahan berhasil disinkronkan ke Google Sheets.`;
      setLastSyncMessage(msg);
      return { ok: true, message: msg };
    }
    const msg = `${successCount} berhasil, ${remaining.length} gagal disinkronkan.`;
    setLastSyncMessage(msg);
    return { ok: false, message: msg };
  }, [settings.googleSheetWebAppUrl, pendingSync]);

  const pullSheetData = useCallback(async () => {
    const url = settings.googleSheetWebAppUrl?.trim();
    if (!url) {
      return { ok: false, message: 'URL Google Apps Script belum diatur.' };
    }
    setIsSyncing(true);
    const res = await pullFromGoogleSheet(url);
    setIsSyncing(false);

    if (!res.ok) {
      return { ok: false, message: res.error || 'Gagal menarik data dari Google Sheets.' };
    }

    if (res.products && res.products.length > 0) {
      setProducts(res.products);
    }
    if (res.transactions) {
      setTransactions(
        [...res.transactions].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
    }
    if (res.stockHistory) {
      setStockHistory(
        [...res.stockHistory].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
    }
    if (res.settings && Object.keys(res.settings).length > 0) {
      setSettings((prev) => ({
        ...prev,
        ...res.settings,
        googleSheetWebAppUrl: prev.googleSheetWebAppUrl,
      }));
    }

    const msg = 'Data berhasil dimuat dari Google Sheets!';
    setLastSyncMessage(msg);
    return { ok: true, message: msg };
  }, [settings.googleSheetWebAppUrl]);

  const pushAllToSheet = useCallback(async () => {
    const url = settings.googleSheetWebAppUrl?.trim();
    if (!url) {
      return { ok: false, message: 'URL Google Apps Script belum diatur.' };
    }
    setIsSyncing(true);
    const res = await pushActionToGoogleSheet(url, 'sync_all', {
      products,
      transactions,
      settings,
    });
    setIsSyncing(false);
    if (!res.ok) {
      return { ok: false, message: res.error || 'Gagal mengunggah data ke Google Sheets.' };
    }
    setPendingSync([]);
    const msg = 'Seluruh data lokal berhasil diunggah ke Google Sheets!';
    setLastSyncMessage(msg);
    return { ok: true, message: msg };
  }, [settings.googleSheetWebAppUrl, products, transactions]);

  return (
    <POSContext.Provider
      value={{
        role,
        switchRole,
        loginWithCredentials,
        registerCashier,
        products,
        transactions,
        stockHistory,
        settings,
        cart,
        pendingSync,
        isSyncing,
        lastSyncMessage,
        addToCart,
        updateCartQty,
        setCartQtyDirect,
        updateCartNote,
        removeFromCart,
        clearCart,
        processTransaction,
        voidTransaction,
        payOffDebt,
        saveProduct,
        deleteProduct,
        adjustStock,
        updateSettings,
        syncNow,
        pullSheetData,
        pushAllToSheet,
      }}
    >
      {children}
    </POSContext.Provider>
  );
};

export function usePOS(): POSContextValue {
  const ctx = useContext(POSContext);
  if (!ctx) {
    throw new Error('usePOS harus digunakan di dalam POSProvider');
  }
  return ctx;
}
