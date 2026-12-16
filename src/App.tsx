import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Cloud,
  CloudOff,
  Download,
  Lock,
  LogOut,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  Unlock,
} from 'lucide-react';
import { POSProvider, usePOS } from './context/POSContext';
import { POSView } from './components/POSView';
import { ProductsView } from './components/ProductsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ReceiptModal } from './components/ReceiptModal';
import { PinModal } from './components/PinModal';
import { LoginScreen } from './components/LoginScreen';
import { Transaction } from './types/pos';
import { formatDateLongID, formatRupiah } from './utils/format';

type TabKey = 'kasir' | 'produk' | 'laporan' | 'pengaturan';

interface ToastState {
  message: string;
  type: 'success' | 'error' | 'warning';
}

const POSAppContent: React.FC = () => {
  const {
    role,
    switchRole,
    loginWithCredentials,
    registerCashier,
    settings,
    transactions,
    pendingSync,
    isSyncing,
    syncNow,
  } = usePOS();
  const [isEntered, setIsEntered] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('pos_yasmin_entered') === '1';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<TabKey>('kasir');
  const [reportInitialFilter, setReportInitialFilter] = useState<'semua' | 'hutang'>('semua');
  const [reportKey, setReportKey] = useState(0);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pendingTabAfterPin, setPendingTabAfterPin] = useState<TabKey | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<
    (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null
  >(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(
        e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
      );
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPromptEvent(null);
      notify('Aplikasi POS Toko Yasmin berhasil di-install!', 'success');
    }
  };

  const handleLogin = (username: string, password: string) => {
    const res = loginWithCredentials(username, password);
    if (!res.ok) return res;
    setActiveTab('kasir');
    try {
      sessionStorage.setItem('pos_yasmin_entered', '1');
    } catch {
      // ignore
    }
    setIsEntered(true);
    return res;
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem('pos_yasmin_entered');
    } catch {
      // ignore
    }
    setIsEntered(false);
  };

  const notify = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  const handleSelectTab = (tab: TabKey) => {
    if ((tab === 'produk' || tab === 'pengaturan') && role !== 'admin') {
      setPendingTabAfterPin(tab);
      setIsPinModalOpen(true);
      return;
    }
    setActiveTab(tab);
  };

  const handleRoleToggle = () => {
    if (role === 'admin') {
      switchRole('kasir');
      if (activeTab === 'produk' || activeTab === 'pengaturan') {
        setActiveTab('kasir');
      }
      notify('Beralih ke Mode Kasir.', 'success');
    } else {
      setPendingTabAfterPin(null);
      setIsPinModalOpen(true);
    }
  };

  const handlePinSubmit = (pin: string) => {
    const res = switchRole('admin', pin);
    if (res.ok) {
      notify('Mode Admin aktif.', 'success');
      if (pendingTabAfterPin) {
        setActiveTab(pendingTabAfterPin);
        setPendingTabAfterPin(null);
      }
    }
    return res;
  };

  const isSheetConnected = Boolean(settings.googleSheetWebAppUrl?.trim());
  const unpaidDebts = transactions.filter((t) => t.status === 'hutang');
  const totalDebtAmount = unpaidDebts.reduce(
    (sum, t) => sum + (t.debtAmount ?? Math.max(0, t.total - t.amountPaid)),
    0
  );

  useEffect(() => {
    if (isEntered && unpaidDebts.length > 0) {
      notify(
        `Pengingat: Ada ${unpaidDebts.length} transaksi hutang belum lunas (${formatRupiah(
          totalDebtAmount
        )}).`,
        'warning'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEntered]);

  if (!isEntered) {
    return (
      <LoginScreen
        storeName={settings.storeName}
        onLogin={handleLogin}
        onRegisterCashier={registerCashier}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-900 flex flex-col">
      {/* Top Navbar Bersih & Modern */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-[0_2px_10px_-4px_rgba(27,50,96,0.08)]">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-2.5">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <img
              src="/logo-toko-yasmin.jpg"
              alt={settings.storeName}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[#1B3260]/15 shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-[#1B3260]">
                  {settings.storeName}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    role === 'admin'
                      ? 'bg-[#1B3260]/10 text-[#1B3260] border border-[#1B3260]/20'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {role === 'admin' ? 'Admin' : 'Kasir'}
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {formatDateLongID(new Date().toISOString())} • {settings.cashierName}
              </p>
            </div>
          </div>

          {/* Navigasi Utama */}
          <nav className="flex items-center gap-1 rounded-2xl bg-slate-100/90 p-1 border border-slate-200/60">
            <button
              onClick={() => handleSelectTab('kasir')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'kasir'
                  ? 'bg-[#1B3260] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Kasir</span>
            </button>

            <button
              onClick={() => {
                setReportInitialFilter('semua');
                handleSelectTab('laporan');
              }}
              className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'laporan'
                  ? 'bg-[#1B3260] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Laporan</span>
              {unpaidDebts.length > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                  {unpaidDebts.length}
                </span>
              )}
            </button>

            <button
              onClick={() => handleSelectTab('produk')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'produk'
                  ? 'bg-[#1B3260] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Produk & Stok</span>
            </button>

            <button
              onClick={() => handleSelectTab('pengaturan')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'pengaturan'
                  ? 'bg-[#1B3260] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Pengaturan</span>
            </button>
          </nav>

          {/* Status Google Sheets & Switch Mode */}
          <div className="flex items-center gap-2">
            {unpaidDebts.length > 0 && (
              <button
                onClick={() => {
                  setReportInitialFilter('hutang');
                  setReportKey((k) => k + 1);
                  setActiveTab('laporan');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors"
                title={`Ada ${unpaidDebts.length} transaksi hutang belum lunas (${formatRupiah(
                  totalDebtAmount
                )})`}
              >
                <Bell className="h-3.5 w-3.5 text-amber-600 animate-pulse" />
                <span>{unpaidDebts.length}</span>
                <span className="hidden md:inline">Hutang</span>
              </button>
            )}
            {installPromptEvent && (
              <button
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B3260] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#14264a] transition-colors"
                title="Install Aplikasi ke Laptop / HP Android"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}
            {isSheetConnected ? (
              <button
                onClick={async () => {
                  const res = await syncNow();
                  notify(res.message, res.ok ? 'success' : 'warning');
                }}
                className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
                title="Klik untuk sinkronisasi Google Sheets"
              >
                {isSyncing ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" />
                )}
                <span>
                  {pendingSync.length > 0
                    ? `Sync (${pendingSync.length})`
                    : 'Sheet Aktif'}
                </span>
              </button>
            ) : (
              <button
                onClick={() => handleSelectTab('pengaturan')}
                className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                title="Berjalan Offline — Klik untuk hubungkan Google Sheets"
              >
                <CloudOff className="h-3.5 w-3.5 text-slate-400" />
                <span>Offline</span>
              </button>
            )}

            <button
              onClick={handleRoleToggle}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                role === 'admin'
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title={role === 'admin' ? 'Kunci dan kembali ke Mode Kasir' : 'Buka Mode Admin (PIN: 1234)'}
            >
              {role === 'admin' ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Ke Kasir</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Admin</span>
                </>
              )}
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-colors"
              title="Kembali ke layar pilih akun (Kasir / Admin)"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4">
        {activeTab === 'kasir' && (
          <POSView
            onTransactionSuccess={(tx) => setReceiptTx(tx)}
            onNotify={notify}
          />
        )}
        {activeTab === 'laporan' && (
          <ReportsView
            key={reportKey}
            initialStatusFilter={reportInitialFilter}
            onViewReceipt={(tx) => setReceiptTx(tx)}
            onNotify={notify}
          />
        )}
        {activeTab === 'produk' && <ProductsView onNotify={notify} />}
        {activeTab === 'pengaturan' && <SettingsView onNotify={notify} />}
      </main>

      {/* Modal Struk Digital */}
      <ReceiptModal
        transaction={receiptTx}
        settings={settings}
        onClose={() => setReceiptTx(null)}
      />

      {/* Modal PIN Admin */}
      <PinModal
        isOpen={isPinModalOpen}
        onClose={() => {
          setIsPinModalOpen(false);
          setPendingTabAfterPin(null);
        }}
        onSubmit={handlePinSubmit}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-fade-in-scale">
          <div
            className={`rounded-2xl px-4 py-3 text-xs font-bold text-white shadow-xl border ${
              toast.type === 'error'
                ? 'bg-rose-600 border-rose-500'
                : toast.type === 'warning'
                ? 'bg-amber-600 border-amber-500'
                : 'bg-[#1B3260] border-[#264582]'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <POSProvider>
      <POSAppContent />
    </POSProvider>
  );
}

export default App;
