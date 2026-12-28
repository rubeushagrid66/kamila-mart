import React from 'react';
import { Lock, User, Key, ArrowLeft } from 'lucide-react';
import Footer from './Footer';

export default function LoginPage({ onLogin, onBack }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50">
      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[420px] animate-in fade-in zoom-in duration-300">
          <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white" aria-hidden="true">
                <Lock size={26} />
              </div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">Portal Admin</h1>
              <p className="mt-1 text-sm text-slate-500">Silakan masuk untuk mengelola toko</p>
            </div>

            <form onSubmit={onLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-username" className="text-[13px] font-semibold text-slate-700">Username</label>
                <div className="relative">
                  <User size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                  <input
                    id="login-username"
                    required
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    className="h-12 w-full rounded-2xl border border-slate-300 bg-white pl-11 pr-4 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="login-password" className="text-[13px] font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <Key size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                  <input
                    id="login-password"
                    required
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    className="h-12 w-full rounded-2xl border border-slate-300 bg-white pl-11 pr-4 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="h-12 w-full rounded-2xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 active:scale-[0.99]"
              >
                Masuk sekarang
              </button>
            </form>

            <button
              onClick={onBack}
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <ArrowLeft size={16} aria-hidden="true" /> Kembali ke beranda toko
            </button>
          </div>
        </div>
      </div>
      <div className="px-4"><Footer /></div>
    </div>
  );
}
