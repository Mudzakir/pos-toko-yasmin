import React, { useEffect, useRef, useState } from 'react';
import { Delete, Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (pin: string) => { ok: boolean; error?: string };
}

export const PinModal: React.FC<PinModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setShowPin(false);
      setError('');
      setShake(false);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const triggerError = (msg: string) => {
    setError(msg);
    setPin('');
    setShake(true);
    setTimeout(() => setShake(false), 450);
    inputRef.current?.focus();
  };

  const submitPinValue = (value: string) => {
    if (!value.trim()) {
      triggerError('Masukkan PIN terlebih dahulu');
      return;
    }
    const res = onSubmit(value);
    if (!res.ok) {
      triggerError(res.error || 'PIN Admin salah');
    } else {
      onClose();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPinValue(pin);
  };

  const handleDigit = (digit: string) => {
    setError('');
    if (pin.length < 8) {
      setPin((prev) => prev + digit);
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError('');
    setPin('');
    inputRef.current?.focus();
  };

  const dotCount = Math.max(4, pin.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[360px] animate-fade-in-scale overflow-hidden rounded-3xl bg-white shadow-[0_25px_60px_-15px_rgba(15,23,42,0.35)] border border-slate-200/90 ${
          shake ? 'animate-shake' : ''
        }`}
      >
        {/* Header Navy Elegan */}
        <div className="relative bg-gradient-to-br from-[#1B3260] to-[#264582] px-6 pt-6 pb-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-xs">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-base font-extrabold tracking-tight">Verifikasi PIN Admin</h3>
            <p className="mt-0.5 text-xs text-blue-100/80">
              Masukkan PIN untuk membuka akses pengelolaan
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Indikator Titik PIN + Input */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-semibold text-slate-500">
                <Lock className="h-3 w-3" />
                PIN Keamanan
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-500">
                Default: 1234
              </span>
            </div>

            {/* Kotak Display PIN */}
            <div className="relative flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-[#1B3260] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1B3260]/15 transition-all">
              {showPin ? (
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setError('');
                  }}
                  placeholder="••••"
                  className="w-full bg-transparent text-center text-xl font-extrabold tracking-[0.35em] text-[#1B3260] focus:outline-none"
                />
              ) : (
                <>
                  <input
                    ref={inputRef}
                    type="password"
                    inputMode="numeric"
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      setError('');
                    }}
                    aria-label="Masukkan PIN Admin"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <div className="flex items-center justify-center gap-3 py-1">
                    {Array.from({ length: dotCount }).map((_, idx) => {
                      const filled = idx < pin.length;
                      return (
                        <span
                          key={idx}
                          className={`h-3.5 w-3.5 rounded-full transition-all duration-150 ${
                            filled
                              ? 'scale-110 bg-[#1B3260] shadow-xs'
                              : 'border-2 border-slate-300 bg-white'
                          }`}
                        />
                      );
                    })}
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="relative z-10 ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                title={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200/80 px-3 py-2 text-center text-xs font-semibold text-rose-600">
                {error}
              </div>
            )}
          </div>

          {/* Keypad Angka Modern (Nyaman untuk HP/Tablet & Laptop) */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-11 rounded-xl border border-slate-200/90 bg-slate-50/70 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:border-slate-300 active:scale-95 active:bg-[#1B3260] active:text-white"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="h-11 rounded-xl border border-slate-200/90 bg-white text-xs font-bold text-slate-500 transition-all hover:bg-slate-100 active:scale-95"
            >
              Hapus
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-11 rounded-xl border border-slate-200/90 bg-slate-50/70 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:border-slate-300 active:scale-95 active:bg-[#1B3260] active:text-white"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="flex h-11 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-rose-600 transition-all hover:bg-rose-50 active:scale-95"
              aria-label="Hapus satu digit"
            >
              <Delete className="h-4 w-4" />
            </button>
          </div>

          {/* Tombol Aksi */}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-[1.5] rounded-xl bg-[#1B3260] py-3 text-xs font-bold text-white shadow-md shadow-[#1B3260]/25 transition-all hover:bg-[#14264a] active:scale-[0.98]"
            >
              Buka Akses
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
