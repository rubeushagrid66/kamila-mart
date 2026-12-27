import { formatIDR } from './utils';

// Normalisasi nomor WhatsApp ke format internasional tanpa "+" (0812… -> 62812…).
// Tidak mengubah data transaksi: hanya dipakai untuk membentuk link wa.me.
export function normalizePhone(raw) {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  if (!digits) return { ok: false, reason: 'kosong', number: '' };
  let n = digits;
  if (n.startsWith('62')) { /* sudah internasional */ }
  else if (n.startsWith('0')) n = '62' + n.slice(1);
  else if (n.startsWith('8')) n = '62' + n;
  if (!n.startsWith('62') || n.length < 10 || n.length > 15) {
    return { ok: false, reason: 'tidak valid', number: '' };
  }
  return { ok: true, reason: '', number: n };
}

export const TEMPLATE_KEY = 'kamila_reminder_template';
export const DEFAULT_TEMPLATE =
  'Halo {nama}, ini dari {toko}. Pesanan kamu tanggal {tanggal} sebesar {total} belum dibayar. {rekening}Terima kasih!';

export function loadTemplate() {
  try { return localStorage.getItem(TEMPLATE_KEY) || DEFAULT_TEMPLATE; } catch { return DEFAULT_TEMPLATE; }
}
export function saveTemplate(t) {
  try {
    if (!t || t === DEFAULT_TEMPLATE) localStorage.removeItem(TEMPLATE_KEY);
    else localStorage.setItem(TEMPLATE_KEY, t);
  } catch { /* abaikan */ }
}

const txDate = (tx) => (tx.date instanceof Date ? tx.date : new Date(tx.date));

export function buildReminderMessage(tx, settings = {}, template = DEFAULT_TEMPLATE) {
  const d = txDate(tx);
  const tanggal = isNaN(d.getTime()) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  const hasBank = settings.bankName && settings.bankAccountNumber;
  const rekening = hasBank
    ? `Bisa transfer ke ${settings.bankName} ${settings.bankAccountNumber}${settings.bankAccountName ? ` a/n ${settings.bankAccountName}` : ''}, atau dibayar saat pengantaran berikutnya. `
    : 'Bisa dibayar saat pengantaran berikutnya. ';
  return template
    .replace(/\{nama\}/g, tx.customer || 'Kak')
    .replace(/\{toko\}/g, settings.martName || 'Kamila Mart')
    .replace(/\{tanggal\}/g, tanggal)
    .replace(/\{total\}/g, formatIDR(tx.total || 0))
    .replace(/\{rekening\}/g, rekening)
    .replace(/\s+/g, ' ')
    .trim();
}

// Mengembalikan { ok, url, reason }. url hanya ada bila nomor valid.
export function reminderLink(tx, settings, template) {
  const p = normalizePhone(tx.phone);
  if (!p.ok) return { ok: false, url: null, reason: p.reason };
  return { ok: true, url: `https://wa.me/${p.number}?text=${encodeURIComponent(buildReminderMessage(tx, settings, template))}`, reason: '' };
}
