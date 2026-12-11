import React, { useEffect, useRef, useState } from 'react';
import { Lock, ArrowLeft, ShieldCheck, Delete, Loader2 } from 'lucide-react';
import {
  ADMIN_PIN_MAX_LENGTH,
  ADMIN_PIN_MIN_LENGTH,
  describeAdminSignInError,
  signInAdminWithPin,
} from '../../adminAuth';

interface AdminPinGateProps {
  coupleShort: string;
  monogram: string;
  onViewWebsite: () => void;
}

// The PIN is checked by Firebase on its own servers (see src/adminAuth.ts);
// it is not stored anywhere in the website code.
export function AdminPinGate({ coupleShort, monogram, onViewWebsite }: AdminPinGateProps) {
  const [pin, setPin] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const pinRef = useRef('');
  const error = errorText !== null;

  useEffect(() => {
    pinRef.current = pin;
  }, [pin]);

  const updatePin = (next: string) => {
    pinRef.current = next;
    setPin(next);
    setErrorText(null);
  };

  const checkPin = async (candidate: string) => {
    if (isChecking) return;
    if (candidate.length < ADMIN_PIN_MIN_LENGTH) {
      setErrorText(`PIN minimal ${ADMIN_PIN_MIN_LENGTH} angka.`);
      return;
    }
    setIsChecking(true);
    try {
      // On success the dashboard opens by itself (it listens for the login).
      await signInAdminWithPin(candidate);
    } catch (err) {
      setErrorText(describeAdminSignInError(err));
      window.setTimeout(() => {
        // Clear the typed PIN but keep the error message visible.
        pinRef.current = '';
        setPin('');
      }, 420);
    } finally {
      setIsChecking(false);
    }
  };

  const handleDigit = (digit: string) => {
    // Read the latest PIN from a ref so very fast taps never drop a digit.
    const current = pinRef.current;
    if (current.length >= ADMIN_PIN_MAX_LENGTH || isChecking) return;
    updatePin(current + digit);
  };

  const handleBackspace = () => {
    updatePin(pinRef.current.slice(0, -1));
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void checkPin(pinRef.current);
  };

  const dotCount = Math.max(ADMIN_PIN_MIN_LENGTH, pin.length);

  return (
    <div className="min-h-[100dvh] w-full bg-[#081A14] text-[#F7F3EA] flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden">
      {/* Subtle Royal Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 50% 25%, rgba(201,162,75,0.16) 0%, rgba(10,46,35,0.6) 52%, rgba(8,26,20,1) 100%)',
        }}
      />

      <div className="pin-card-in relative z-10 w-full max-w-[380px] rounded-3xl bg-[#0A2E23] border border-[#C9A24B]/55 shadow-[0_28px_64px_rgba(0,0,0,0.6)] p-6 sm:p-7 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#113D2F] border border-[#C9A24B]/70 flex items-center justify-center shadow-inner">
            <Lock className="w-6 h-6 text-[#E7C97E]" />
          </div>
          <p className="text-[10px] font-sans font-semibold tracking-[0.28em] uppercase text-[#E7C97E]">
            {monogram} · Saoraja Admin
          </p>
          <h1 className="font-serif text-2xl font-semibold text-[#F7F3EA]">
            Dashboard Undangan
          </h1>
          <p className="text-xs text-[#F7F3EA]/72">
            Masukkan PIN Admin lalu tekan <strong className="text-[#E7C97E]">Buka</strong> untuk mengelola undangan{' '}
            <span className="text-[#E7C97E] font-medium">{coupleShort}</span>.
          </p>
        </div>

        {/* Visual PIN Dots + Keyboard Input */}
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div
            className={`flex flex-wrap items-center justify-center gap-2 ${error ? 'pin-shake' : ''}`}
          >
            {Array.from({ length: dotCount }, (_, idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`w-9 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                    error
                      ? 'border-red-400 bg-red-950/40'
                      : filled
                      ? 'border-[#E7C97E] bg-[#164A39]'
                      : 'border-[#C9A24B]/35 bg-[#08221A]'
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full transition-transform ${
                      filled ? 'bg-[#E7C97E] scale-100' : 'bg-[#C9A24B]/20 scale-75'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Accessible direct keyboard input */}
          <input
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            maxLength={ADMIN_PIN_MAX_LENGTH}
            value={pin}
            disabled={isChecking}
            onChange={(e) => updatePin(e.target.value.replace(/\D/g, '').slice(0, ADMIN_PIN_MAX_LENGTH))}
            placeholder="Ketik PIN..."
            aria-label="Masukkan PIN Admin"
            className="w-full min-h-[42px] rounded-xl bg-[#072018] border border-[#C9A24B]/35 px-4 py-2 text-center text-sm tracking-[0.35em] text-[#F7F3EA] placeholder:tracking-normal placeholder:text-[#F7F3EA]/40 focus:outline-none focus:border-[#E7C97E]"
          />

          {error && (
            <p role="alert" className="text-center text-xs font-medium text-red-300">
              {errorText}
            </p>
          )}

          {/* Tactile Keypad */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="min-h-[48px] rounded-xl bg-[#113D2F] hover:bg-[#195341] active:scale-95 border border-[#C9A24B]/30 text-lg font-serif font-semibold text-[#F7F3EA] transition-all cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Hapus digit"
              className="min-h-[48px] rounded-xl bg-[#08221A] hover:bg-[#113D2F] active:scale-95 border border-[#C9A24B]/25 text-[#E7C97E] flex items-center justify-center transition-all cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="min-h-[48px] rounded-xl bg-[#113D2F] hover:bg-[#195341] active:scale-95 border border-[#C9A24B]/30 text-lg font-serif font-semibold text-[#F7F3EA] transition-all cursor-pointer"
            >
              0
            </button>
            <button
              type="submit"
              disabled={isChecking}
              aria-label="Masuk Admin"
              className="min-h-[48px] rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 active:scale-95 text-[#0A2E23] font-sans text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              {isChecking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>{isChecking ? 'Cek…' : 'Buka'}</span>
            </button>
          </div>
        </form>

        <div className="pt-2 border-t border-[#C9A24B]/25">
          <button
            type="button"
            onClick={onViewWebsite}
            className="w-full min-h-[42px] rounded-xl border border-[#C9A24B]/40 hover:bg-[#113D2F] text-[#E7C97E] text-xs font-medium tracking-wider uppercase inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Halaman Undangan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
