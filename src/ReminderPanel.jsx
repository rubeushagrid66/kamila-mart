import React, { useState } from 'react';
import { MessageCircle, AlertTriangle, ChevronDown } from 'lucide-react';
import { buildReminderMessage, DEFAULT_TEMPLATE, saveTemplate } from './reminder';

// Panel pesan pengingat (expand/collapse, default tertutup) di atas daftar saat filter "Belum Bayar" aktif.
export default function ReminderPanel({ sample, settings, template, setTemplate, noPhoneCount, total, onlyNoPhone, setOnlyNoPhone }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const preview = sample ? buildReminderMessage(sample, settings, template) : '';

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-2 sm:pr-4">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="reminder-body"
          className="flex min-h-[48px] min-w-0 flex-1 basis-[220px] items-center gap-3 rounded-xl px-3 text-left hover:bg-slate-50"
        >
          <MessageCircle size={18} className="flex-shrink-0 text-emerald-600" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-bold text-slate-900">Pesan pengingat</span>
            {!open && <span className="block truncate text-xs text-slate-500">Ketuk untuk lihat atau ubah isi pesan</span>}
          </span>
          <ChevronDown size={18} aria-hidden="true" className={`flex-shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {noPhoneCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pl-3 sm:pl-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
              <AlertTriangle size={14} aria-hidden="true" /> {noPhoneCount} dari {total} tanpa nomor valid
            </span>
            <button type="button" onClick={() => setOnlyNoPhone(!onlyNoPhone)} className="h-11 rounded-xl border border-amber-200 bg-white px-3 text-xs font-semibold text-amber-700">
              {onlyNoPhone ? 'Tampilkan semua' : 'Tampilkan yang tanpa nomor'}
            </button>
          </div>
        )}
      </div>

      {open && (
        <div id="reminder-body" className="border-t border-slate-200 p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
            <div className="min-w-0 lg:flex-1">
              <p className="text-[13px] leading-relaxed text-slate-500">
                Tombol Kirim pengingat membuka WhatsApp pelanggan dengan pesan ini sudah terisi. Kamu tinggal menekan kirim.
                Nama, tanggal, total, dan rekening terisi otomatis dari pesanan dan Pengaturan.
              </p>
              <button type="button" onClick={() => setEditing(!editing)} className="mt-3 h-11 rounded-xl border border-slate-300 bg-white px-4 text-[13.5px] font-semibold text-blue-600">
                {editing ? 'Selesai' : 'Ubah isi pesan'}
              </button>
            </div>
            <div className="min-w-0 lg:flex-[1.4]">
              {editing && (
                <div className="mb-3">
                  <label htmlFor="reminder-template" className="text-xs font-semibold text-slate-600">Isi pesan (disimpan di perangkat ini)</label>
                  <textarea
                    id="reminder-template"
                    value={template}
                    onChange={(e) => { setTemplate(e.target.value); saveTemplate(e.target.value); }}
                    rows={4}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30"
                  />
                  <p className="mt-1 text-xs text-slate-500">Bisa pakai: {'{nama} {toko} {tanggal} {total} {rekening}'}</p>
                  <button type="button" onClick={() => { setTemplate(DEFAULT_TEMPLATE); saveTemplate(DEFAULT_TEMPLATE); }} className="mt-1 h-11 rounded-lg px-3 text-xs font-semibold text-slate-600 underline">Kembalikan isi awal</button>
                </div>
              )}
              {preview && (
                <div className="rounded-[4px_18px_18px_18px] bg-emerald-50 px-4 py-3.5 text-sm leading-relaxed text-slate-900" aria-label="Contoh pesan">{preview}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
