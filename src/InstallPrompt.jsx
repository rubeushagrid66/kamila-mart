import React, { useEffect, useState } from 'react';
import { X, Share, Plus, CheckCircle2, ArrowDown } from 'lucide-react';

// ---------------------------------------------------------------------------
// Ajakan "Pasang di layar utama HP".
//  - Android / Chrome: pakai event `beforeinstallprompt`. Tombol Pasang memanggil
//    dialog resmi browser; begitu user setuju, ikon langsung muncul di layar utama.
//  - iPhone / iPad: iOS tidak punya dialog otomatis, jadi tombol Pasang membuka
//    panduan 3 langkah (Bagikan > Tambah ke Layar Utama > Tambah).
//  - Tidak muncul kalau app sudah dibuka dari layar utama, atau sudah ditutup
//    user dalam 7 hari terakhir.
// ---------------------------------------------------------------------------

const DISMISS_KEY = 'kamila_install_dismissed';
const DISMISS_DAYS = 7;

// Event ini bisa terpicu sebelum komponen tampil, jadi ditangkap di level modul.
let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

const isStandalone = () =>
  (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
  window.navigator.standalone === true;

const isIOS = () => {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
};

const recentlyDismissed = () => {
  try {
    const t = Number(localStorage.getItem(DISMISS_KEY));
    return !!t && Date.now() - t < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
};

export default function InstallPrompt() {
  const [, rerender] = useState(0);
  const [dismissed, setDismissed] = useState(() => isStandalone() || recentlyDismissed());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const fn = () => rerender((n) => n + 1);
    const onInstalled = () => setDone(true);
    listeners.add(fn);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      listeners.delete(fn);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!done) return undefined;
    const t = setTimeout(() => setDone(false), 6000);
    return () => clearTimeout(t);
  }, [done]);

  const ios = isIOS();
  const canPrompt = !!deferredPrompt;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* penyimpanan diblokir: abaikan */
    }
    setDismissed(true);
    setSheetOpen(false);
  };

  const install = async () => {
    if (deferredPrompt) {
      const evt = deferredPrompt;
      deferredPrompt = null; // event ini hanya bisa dipakai sekali
      evt.prompt();
      const choice = await evt.userChoice;
      if (choice && choice.outcome === 'accepted') setDone(true);
      else dismiss();
      notify();
      return;
    }
    if (ios) setSheetOpen(true);
  };

  if (done) {
    return (
      <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-emerald-50 py-3 pl-4 pr-2 text-emerald-700">
        <CheckCircle2 size={24} aria-hidden="true" />
        <p className="flex-1 text-sm font-semibold">Kamila Mart sudah ada di layar utama HP kamu.</p>
        <button
          onClick={() => setDone(false)}
          aria-label="Tutup"
          className="flex h-11 w-11 items-center justify-center rounded-xl"
        >
          <X size={18} />
        </button>
      </div>
    );
  }

  if (dismissed || (!canPrompt && !ios)) return null;

  return (
    <>
      <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-slate-900 py-3 pl-3.5 pr-1.5 text-white">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-blue-600 font-display text-xl font-extrabold">
          K
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">Pasang di layar utama HP</p>
          <p className="mt-0.5 text-xs leading-snug text-slate-300">Sekali ketuk, langsung buka dan pesan.</p>
        </div>
        <button
          onClick={install}
          className="h-11 flex-shrink-0 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 active:scale-[0.98]"
        >
          Pasang
        </button>
        <button
          onClick={dismiss}
          aria-label="Tutup ajakan pasang"
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-slate-300"
        >
          <X size={18} />
        </button>
      </div>

      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60"
          onClick={() => setSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Cara memasang Kamila Mart"
        >
          <div
            className="w-full max-w-md rounded-t-3xl bg-white px-5 pb-24 pt-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-blue-600 font-display text-xl font-extrabold text-white">
                K
              </div>
              <div className="flex-1">
                <p className="font-display text-[17px] font-bold leading-tight text-slate-900">Pasang Kamila Mart di HP</p>
                <p className="mt-0.5 text-sm text-slate-500">Tiga langkah, tidak sampai satu menit.</p>
              </div>
              <button
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup"
                className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-xl text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <ol className="mt-5 space-y-3.5 text-sm text-slate-800">
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-[13px] font-bold text-blue-600">1</span>
                <span className="flex items-center gap-1.5">
                  Ketuk tombol <b className="font-semibold">Bagikan</b> <Share size={16} className="text-blue-600" aria-hidden="true" /> di Safari
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-[13px] font-bold text-blue-600">2</span>
                <span className="flex items-center gap-1.5">
                  Pilih <b className="font-semibold">Tambah ke Layar Utama</b> <Plus size={16} className="text-blue-600" aria-hidden="true" />
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-[13px] font-bold text-blue-600">3</span>
                <span>Ketuk <b className="font-semibold">Tambah</b>, ikonnya langsung muncul</span>
              </li>
            </ol>
          </div>
          <ArrowDown
            size={28}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-1/2 -ml-3.5 text-white motion-safe:animate-bounce"
          />
        </div>
      )}
    </>
  );
}
