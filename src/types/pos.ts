export type UserRole = 'kasir' | 'admin';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer Bank' | 'Kartu Debit/Kredit';

export type DiscountType = 'nominal' | 'persen';

export type TransactionStatus = 'selesai' | 'hutang' | 'void';

export type StockMovementType = 'masuk' | 'opname' | 'penjualan' | 'void';

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  price: number;
  costPrice: number;
  stock: number;
  minStock: number;
  unit: string;
  imageUrl?: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  costPrice: number;
  qty: number;
  note: string;
  maxStock: number;
}

export interface TransactionItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  costPrice: number;
  qty: number;
  note: string;
  subtotal: number;
}

export interface Transaction {
  id: string;
  receiptNo: string;
  createdAt: string;
  cashierName: string;
  items: TransactionItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxEnabled: boolean;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  change: number;
  status: TransactionStatus;
  customerName?: string;
  customerPhone?: string;
  debtAmount?: number;
  paidAt?: string;
  voidReason?: string;
  voidedAt?: string;
  syncedToSheet?: boolean;
}

export interface StockHistory {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  qtyChange: number;
  stockBefore: number;
  stockAfter: number;
  note: string;
  createdAt: string;
  actor: string;
}

export interface CashierAccount {
  id: string;
  name: string;
  username: string;
  password: string;
}

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  receiptFooter: string;
  cashierName: string;
  taxEnabled: boolean;
  taxRate: number;
  defaultDiscountType: DiscountType;
  defaultDiscountValue: number;
  kasirUsername?: string;
  kasirPassword?: string;
  cashierAccounts: CashierAccount[];
  adminUsername: string;
  adminPin: string;
  googleSheetWebAppUrl: string;
  autoSync: boolean;
}

export interface PendingSyncItem {
  id: string;
  action: 'upsert_product' | 'delete_product' | 'adjust_stock' | 'create_transaction' | 'pay_off_debt' | 'void_transaction' | 'save_settings';
  payload: unknown;
  createdAt: string;
}
