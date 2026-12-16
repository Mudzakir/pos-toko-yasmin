import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, User, UserPlus } from 'lucide-react';
import { CashierAccount, UserRole } from '../types/pos';

interface LoginScreenProps {
  storeName: string;
  onLogin: (username: string, password: string) => { ok: boolean; role?: UserRole; error?: string };
  onRegisterCashier: (
    name: string,
    username: string,
    password: string
  ) => { ok: boolean; error?: string; account?: CashierAccount };
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  storeName,
  onLogin,
  onRegisterCashier,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'login') {
      const res = onLogin(username, password);
      if (!res.ok) {
        setError(res.error || 'Username atau password salah.');
      }
      return;
    }

    const res = onRegisterCashier(name, username, password);
    if (!res.ok) {
      setError(res.error || 'Gagal mendaftarkan kasir.');
      return;
    }

    setMode('login');
    setUsername(res.account?.username || username.trim());
    setPassword('');
    setName('');
    setSuccessMsg(
      `Akun kasir "${res.account?.name}" berhasil didaftarkan! Silakan masuk menggunakan username dan password Anda.`
    );
  };

  const switchMode = (target: 'login' | 'register') => {
    setMode(target);
    setError('');
    setSuccessMsg('');
    setPassword('');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#eef3fb] via-[#f7f9fc] to-[#e4ecf8] flex items-center justify-center p-4">
      {/* Dekorasi latar lembut */}
      <div className="pointer-events-none absolute -top-28 -left-28 h-80 w-80 rounded-full bg-[#1B3260]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-28 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-[390px] animate-fade-in-scale">
        <div className="rounded-3xl bg-white/95 backdrop-blur-md p-7 sm:p-8 shadow-[0_20px_50px_-12px_rgba(27,50,96,0.16)] border border-slate-200/80">
          {/* Logo & Judul */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="mb-3.5 rounded-full p-1 bg-white shadow-md ring-2 ring-[#1B3260]/15">
              <img
                src="/logo-toko-yasmin.jpg"
                alt={`Logo ${storeName}`}
                className="h-24 w-24 rounded-full object-cover"
              />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#1B3260]">
              {storeName}
            </h1>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              {mode === 'register'
                ? 'Pendaftaran Akun Kasir Baru'
                : 'Toko Kelontong & Sembako • Gombong - Kebumen'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  Nama Kasir
                </label>
                <div className="relative">
                  <UserPlus className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError('');
                    }}
                    placeholder="Contoh: Siti / Kasir 3"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-3 text-sm font-semibold text-slate-900 transition-colors focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                  />
                </div>
              </div>
            )}

            {/* Username */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError('');
                  }}
                  placeholder={mode === 'register' ? 'Buat username (tanpa spasi)' : 'Masukkan username'}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-3 text-sm font-semibold text-slate-900 transition-colors focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder={mode === 'register' ? 'Buat password (min. 4 karakter)' : 'Masukkan password'}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-11 py-3 text-sm font-semibold text-slate-900 transition-colors focus:border-[#1B3260] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3260]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1B3260] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#1B3260]/25 transition-all hover:bg-[#14264a] active:scale-[0.98]"
            >
              <span>{mode === 'register' ? 'Daftar Akun Kasir' : 'Masuk'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            {mode === 'login' ? (
              <>
                Kasir baru?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-bold text-[#1B3260] hover:underline"
                >
                  Daftar di sini
                </button>
              </>
            ) : (
              <>
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-bold text-[#1B3260] hover:underline"
                >
                  Masuk sekarang
                </button>
              </>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] font-medium text-slate-400">
          POS Toko Yasmin • Siap Offline &amp; Cetak Struk 58mm
        </p>
      </div>
    </div>
  );
};
