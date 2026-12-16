import React, { useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  DownloadCloud,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Store,
  TableProperties,
  Trash2,
  Users,
} from 'lucide-react';
import { usePOS } from '../context/POSContext';
import { pingGoogleSheet } from '../services/googleSheetsService';

interface SettingsViewProps {
  onNotify: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onNotify }) => {
  const {
    settings,
    pendingSync,
    isSyncing,
    lastSyncMessage,
    updateSettings,
    syncNow,
    pullSheetData,
    pushAllToSheet,
  } = usePOS();

  const [form, setForm] = useState(settings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    onNotify('Pengaturan berhasil disimpan.', 'success');
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await pingGoogleSheet(form.googleSheetWebAppUrl);
    setTestResult(res);
    setTesting(false);
    onNotify(res.message, res.ok ? 'success' : 'error');
  };

  const handleSyncQueue = async () => {
    const res = await syncNow();
    onNotify(res.message, res.ok ? 'success' : 'warning');
  };

  const handlePull = async () => {
    const res = await pullSheetData();
    onNotify(res.message, res.ok ? 'success' : 'error');
  };

  const handlePushAll = async () => {
    const res = await pushAllToSheet();
    onNotify(res.message, res.ok ? 'success' : 'error');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <form onSubmit={handleSave} className="space-y-5">
        {/* Profil Toko */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B3260]/10 text-[#1B3260]">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1B3260]">Profil Toko &amp; Struk</h3>
              <p className="text-[11px] text-slate-500">Informasi yang tercetak pada kepala dan kaki struk belanja</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Toko
              </label>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kasir Aktif
              </label>
              <input
                type="text"
                value={form.cashierName}
                onChange={(e) => setForm({ ...form, cashierName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Toko
              </label>
              <input
                type="text"
                value={form.storeAddress}
                onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Telepon / WA
              </label>
              <input
                type="text"
                value={form.storePhone}
                onChange={(e) => setForm({ ...form, storePhone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Kaki Struk (Footer)
            </label>
            <textarea
              rows={2}
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Pajak, Diskon & Keamanan PIN */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B3260]/10 text-[#1B3260]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1B3260]">Pajak, Admin &amp; Akun Kasir</h3>
              <p className="text-[11px] text-slate-500">Kelola tarif PPN, 1 akun Admin, dan daftar akun Kasir</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
              <div>
                <div className="text-xs font-bold text-slate-800">Aktifkan PPN Default</div>
                <div className="text-[11px] text-slate-500">Otomatis centang pajak di kasir</div>
              </div>
              <input
                type="checkbox"
                checked={form.taxEnabled}
                onChange={(e) => setForm({ ...form, taxEnabled: e.target.checked })}
                className="h-4 w-4 rounded text-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tarif Pajak / PPN (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username Admin (1 Akun)
              </label>
              <input
                type="text"
                value={form.adminUsername}
                onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
                placeholder="admin"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password / PIN Admin
              </label>
              <input
                type="text"
                value={form.adminPin}
                onChange={(e) => setForm({ ...form, adminPin: e.target.value })}
                placeholder="Password Admin"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Daftar Akun Kasir (Bisa Lebih dari 1) */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#1B3260]" />
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    Akun Kasir ({form.cashierAccounts.length})
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Anda dapat menambahkan lebih dari 1 akun kasir dengan username &amp; password masing-masing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextNum = form.cashierAccounts.length + 1;
                  setForm({
                    ...form,
                    cashierAccounts: [
                      ...form.cashierAccounts,
                      {
                        id: `kasir-${Date.now()}`,
                        name: `Kasir ${nextNum}`,
                        username: `kasir${nextNum}`,
                        password: '1234',
                      },
                    ],
                  });
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#1B3260] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#14264a] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Kasir
              </button>
            </div>

            <div className="space-y-2">
              {form.cashierAccounts.map((acc, idx) => (
                <div
                  key={acc.id}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nama Kasir (Tampil di Struk)
                    </label>
                    <input
                      type="text"
                      value={acc.name}
                      onChange={(e) => {
                        const next = [...form.cashierAccounts];
                        next[idx] = { ...acc, name: e.target.value };
                        setForm({ ...form, cashierAccounts: next });
                      }}
                      placeholder="Misal: Siti"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold focus:border-[#1B3260] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      value={acc.username}
                      onChange={(e) => {
                        const next = [...form.cashierAccounts];
                        next[idx] = { ...acc, username: e.target.value };
                        setForm({ ...form, cashierAccounts: next });
                      }}
                      placeholder="kasir1"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:border-[#1B3260] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Password
                    </label>
                    <input
                      type="text"
                      value={acc.password}
                      onChange={(e) => {
                        const next = [...form.cashierAccounts];
                        next[idx] = { ...acc, password: e.target.value };
                        setForm({ ...form, cashierAccounts: next });
                      }}
                      placeholder="Password"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:border-[#1B3260] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={form.cashierAccounts.length <= 1}
                      onClick={() => {
                        if (form.cashierAccounts.length <= 1) return;
                        setForm({
                          ...form,
                          cashierAccounts: form.cashierAccounts.filter((c) => c.id !== acc.id),
                        });
                      }}
                      className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Hapus akun kasir"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Integrasi Google Sheets */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <TableProperties className="h-5 w-5 text-emerald-600" />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Penyimpanan Google Sheets (Apps Script)
                </h3>
                <p className="text-xs text-slate-500">
                  Data tetap tersimpan aman di browser (offline-first) dan otomatis tersinkron ke
                  Google Sheets.
                </p>
              </div>
            </div>
            {pendingSync.length > 0 && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                {pendingSync.length} antrean belum sync
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              URL Web App Google Apps Script
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={form.googleSheetWebAppUrl}
                onChange={(e) => setForm({ ...form, googleSheetWebAppUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing || !form.googleSheetWebAppUrl}
                className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {testing ? 'Menguji...' : 'Uji Koneksi'}
              </button>
            </div>
            {testResult && (
              <p
                className={`mt-1.5 text-xs font-medium ${
                  testResult.ok ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {testResult.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
            <div>
              <div className="text-xs font-bold text-slate-800">Sinkronisasi Otomatis</div>
              <div className="text-[11px] text-slate-500">
                Langsung kirim ke Google Sheets setiap transaksi atau perubahan produk
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.autoSync}
              onChange={(e) => setForm({ ...form, autoSync: e.target.checked })}
              className="h-4 w-4 rounded text-emerald-600"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleSyncQueue}
              disabled={isSyncing || pendingSync.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              Kirim Antrean ({pendingSync.length})
            </button>

            <button
              type="button"
              onClick={handlePushAll}
              disabled={isSyncing || !settings.googleSheetWebAppUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <CloudUpload className="h-3.5 w-3.5 text-emerald-600" />
              Unggah Semua Data Lokal ke Sheet
            </button>

            <button
              type="button"
              onClick={handlePull}
              disabled={isSyncing || !settings.googleSheetWebAppUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <DownloadCloud className="h-3.5 w-3.5 text-blue-600" />
              Tarik Data dari Sheet
            </button>
          </div>

          {lastSyncMessage && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>{lastSyncMessage}</span>
            </div>
          )}

          {/* Panduan Singkat Setup */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-950 space-y-1.5">
            <div className="font-bold">Cara Menghubungkan ke Google Sheets:</div>
            <ol className="list-decimal list-inside space-y-1 text-emerald-900">
              <li>Buat Google Sheets baru di Google Drive Anda.</li>
              <li>
                Buka menu <strong>Ekstensi &rarr; Apps Script</strong>.
              </li>
              <li>
                Salin kode dari file <code>google-apps-script/Code.gs</code> di folder proyek ini,
                tempel ke editor Apps Script, lalu simpan.
              </li>
              <li>
                Klik <strong>Deploy &rarr; New deployment &rarr; Web app</strong>, pilih{' '}
                <em>Execute as: Me</em> dan <em>Who has access: Anyone</em>.
              </li>
              <li>
                Salin URL Web App yang muncul, tempel di kolom atas, klik{' '}
                <strong>Simpan Pengaturan</strong> lalu <strong>Unggah Semua Data Lokal</strong>.
              </li>
            </ol>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B3260] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#1B3260]/20 transition-all hover:bg-[#14264a] active:scale-[0.98]"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </div>
  );
};
