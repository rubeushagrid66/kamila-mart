import React, { useState } from 'react';
import {
  Minus, Plus, Wallet, Landmark, CheckCircle2, Phone, Flame, Droplet, Package, ArrowRight, Check
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatIDR, UI_RADIUS, UI_TEXT, UI_BUTTON } from './utils';
import InstallPrompt from './InstallPrompt';

// Data pengiriman disimpan di HP/browser pelanggan sendiri (localStorage),
// supaya pesanan berikutnya tidak perlu mengisi ulang.
const SAVED_KEY = 'kamila_customer_info';
const EMPTY_INFO = { name: '', phone: '', address: '', paymentMethod: 'cod' };

const loadSavedInfo = () => {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data && data.name && data.phone && data.address) return { ...EMPTY_INFO, ...data };
  } catch {
    /* penyimpanan diblokir atau rusak: anggap belum ada */
  }
  return null;
};

const tileFor = (category = '') => {
  const c = category.toLowerCase();
  if (c.includes('gas')) return { Icon: Flame, tile: 'bg-amber-50 text-amber-700' };
  if (c.includes('galon') || c.includes('air')) return { Icon: Droplet, tile: 'bg-blue-50 text-blue-600' };
  return { Icon: Package, tile: 'bg-emerald-50 text-emerald-700' };
};

const inputCls =
  'w-full h-[52px] px-4 bg-slate-50 border border-slate-300 rounded-[14px] outline-none text-base text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/15';

export default function Pemesanan({ settings, products, cart, setCart, showSuccess, setShowSuccess, onNewTransaction }) {
  const [savedInfo, setSavedInfo] = useState(loadSavedInfo);
  const [editing, setEditing] = useState(false);
  const [remember, setRemember] = useState(true);
  const [customerInfo, setCustomerInfo] = useState(() => loadSavedInfo() || EMPTY_INFO);
  const [category, setCategory] = useState('Semua');

  const martName = settings?.martName || 'Kamila Mart';
  const adminWa = settings?.adminPhone ? settings.adminPhone.replace(/[^0-9]/g, '') : '';

  const activeProducts = products.filter(p => p.status === 'aktif' || (!p.status && !p.isArchived));
  const categories = ['Semua', ...Array.from(new Set(activeProducts.map(p => p.category).filter(Boolean)))];
  const visibleProducts = category === 'Semua' ? activeProducts : activeProducts.filter(p => p.category === category);

  const handleAddToCart = (product, change) => {
    const existing = cart.find(item => item.id === product.id);
    const currentQty = existing ? existing.qty : 0;
    const newQty = Math.max(0, currentQty + change);

    if (change > 0 && newQty > product.stock) {
      toast.error(`Stok tidak mencukupi. Stok tersedia: ${product.stock}`);
      return;
    }

    if (newQty <= 0) setCart(cart.filter(item => item.id !== product.id));
    else if (existing) setCart(cart.map(item => item.id === product.id ? { ...item, qty: newQty } : item));
    else setCart([...cart, { ...product, qty: newQty }]);
  };

  const total = cart.reduce((s, i) => s + (i.price * i.qty), 0);
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);
  const showSummaryCard = !!savedInfo && !editing;

  const forgetInfo = () => {
    try { localStorage.removeItem(SAVED_KEY); } catch { /* abaikan */ }
    setSavedInfo(null);
    setEditing(false);
    setCustomerInfo(EMPTY_INFO);
  };

  const handleResetApp = () => {
    setCart([]);
    if (!savedInfo) setCustomerInfo(EMPTY_INFO);
    setEditing(false);
    setShowSuccess(false);
  };

  const handleOrderSubmit = () => {
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.address || cart.length === 0) {
      toast.error('Mohon lengkapi data pemesanan dan pilih produk.');
      return;
    }

    try {
      if (remember) {
        localStorage.setItem(SAVED_KEY, JSON.stringify(customerInfo));
        setSavedInfo(customerInfo);
      } else if (!savedInfo) {
        localStorage.removeItem(SAVED_KEY);
      }
    } catch {
      /* penyimpanan diblokir: pesanan tetap jalan */
    }

    onNewTransaction({
      id: Date.now(),
      customer: customerInfo.name,
      phone: customerInfo.phone,
      address: customerInfo.address,
      items: [...cart],
      total: total,
      method: customerInfo.paymentMethod,
      date: new Date(),
      time: new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
    });

    setEditing(false);
    setShowSuccess(true);
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-white animate-in fade-in duration-500">
        <div className={`w-24 h-24 bg-emerald-50 text-emerald-500 ${UI_RADIUS.full} flex items-center justify-center mb-8 shadow-inner`}>
          <CheckCircle2 size={48} className="animate-bounce" />
        </div>
        <h1 className={UI_TEXT.h1}>Pesanan Berhasil!</h1>
        <p className={`${UI_TEXT.caption} mb-10 max-w-xs leading-relaxed mx-auto`}>
          {customerInfo.paymentMethod === 'transfer'
            ? 'Silakan selesaikan pembayaran dan kirimkan bukti transfer melalui WhatsApp Admin.'
            : 'Terima kasih telah berbelanja! Pesanan Anda akan segera kami antar ke alamat tujuan.'}
        </p>

        <div className="w-full max-w-sm space-y-4">
          {customerInfo.paymentMethod === 'transfer' && adminWa && (
            <a
              href={`https://wa.me/${adminWa}?text=Halo%20Admin%20${encodeURIComponent(martName)},%20saya%20sudah%20transfer%20pembayaran%20untuk%20pesanan%20atas%20nama%20${encodeURIComponent(customerInfo.name)}%20sebesar%20${encodeURIComponent(formatIDR(total))}.%20Berikut%20bukti%20transfernya.`}
              target="_blank"
              rel="noreferrer"
              className={`${UI_BUTTON.base} ${UI_BUTTON.primary} ${UI_RADIUS.inner} w-full py-4.5`}
            >
              <Phone size={20} /> Kirim Bukti Transfer
            </a>
          )}

          <button
            onClick={handleResetApp}
            className={`${UI_BUTTON.base} ${UI_BUTTON.secondary} ${UI_RADIUS.inner} w-full py-4.5 font-semibold`}
          >
            Selesai & Kembali Belanja
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <main className="w-full max-w-6xl mx-auto px-4 lg:px-8 flex-1 pb-40 lg:pb-14">
        <InstallPrompt />

        {/* Header */}
        <header className="flex items-center gap-3 pt-4 pb-1 lg:pt-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-blue-600 font-display text-[21px] font-extrabold text-white">
            {martName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg font-bold leading-tight text-slate-900">{martName}</h1>
            <p className="mt-0.5 text-xs text-slate-500">Layanan harian keluarga</p>
          </div>
          {adminWa && (
            <a
              href={`https://wa.me/${adminWa}?text=Halo%20Admin%20${encodeURIComponent(martName)}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Chat admin lewat WhatsApp"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 transition-colors hover:bg-emerald-100 active:scale-95"
            >
              <Phone size={20} />
            </a>
          )}
        </header>

        {/* Hero */}
        <section className="relative mt-3 overflow-hidden rounded-[22px] bg-blue-600 px-5 py-6 text-white lg:flex lg:items-center lg:justify-between lg:gap-6 lg:rounded-[28px] lg:px-10 lg:py-9">
          <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10" />
          <div className="relative max-w-[280px] lg:max-w-xl">
            <h2 className="font-display text-[25px] font-extrabold leading-tight tracking-tight lg:text-4xl">
              Gas dan galon, diantar sampai depan pintu.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-blue-50 lg:text-base">
              Pilih barang, isi alamat, selesai. Bayar di tempat atau transfer.
            </p>
          </div>
          <div className="relative mt-4 flex flex-wrap gap-2 lg:mt-0">
            <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium lg:px-4 lg:py-2 lg:text-sm">Antar hari ini</span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium lg:px-4 lg:py-2 lg:text-sm">Gratis ongkir komplek</span>
          </div>
        </section>

        <div className="mt-8 lg:flex lg:items-start lg:gap-8">
          {/* Katalog */}
          <section className="min-w-0 lg:flex-1">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900 lg:text-[22px]">Katalog produk</h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600 lg:hidden">{activeProducts.length} item</span>
            </div>

            {categories.length > 2 && (
              <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
                {categories.map(c => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    aria-pressed={category === c}
                    className={`h-10 flex-shrink-0 whitespace-nowrap rounded-full border px-[18px] text-sm transition-colors ${category === c ? 'border-slate-900 bg-slate-900 font-semibold text-white' : 'border-slate-300 bg-white font-medium text-slate-700'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {visibleProducts.map(p => {
                const qty = cart.find(i => i.id === p.id)?.qty || 0;
                const isOutOfStock = p.stock <= 0;
                const { Icon, tile } = tileFor(p.category);
                const low = p.stock > 0 && p.stock < 10;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-3 rounded-[20px] border-[1.5px] bg-white p-3 transition-colors lg:flex-col lg:items-stretch lg:gap-3 lg:rounded-[22px] lg:p-3.5 ${qty > 0 ? 'border-blue-600' : 'border-slate-200'} ${isOutOfStock ? 'opacity-60 grayscale' : ''}`}
                  >
                    <div className={`flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl lg:h-28 lg:w-full ${tile}`}>
                      <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1 lg:flex-none">
                      <h3 className="text-[15px] font-semibold leading-snug text-slate-900 lg:text-base">{p.name}</h3>
                      <p className={`mt-0.5 text-xs ${low ? 'text-amber-700' : 'text-slate-500'}`}>
                        {isOutOfStock ? 'Stok habis' : `${p.category ? p.category + ' · ' : ''}${low ? 'Sisa' : 'Stok'} ${p.stock}`}
                      </p>
                      <p className="mt-1 text-[15px] font-bold tabular-nums text-blue-600 lg:text-base">{formatIDR(p.price)}</p>
                    </div>

                    {isOutOfStock ? (
                      <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600 lg:self-end">Habis</span>
                    ) : qty > 0 ? (
                      <div className="flex flex-shrink-0 items-center rounded-[14px] bg-slate-50 lg:self-end">
                        <button
                          onClick={() => handleAddToCart(p, -1)}
                          aria-label={`Kurangi ${p.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-[14px] text-slate-600"
                        >
                          <Minus size={18} />
                        </button>
                        <span className="w-6 text-center text-base font-bold tabular-nums text-slate-900">{qty}</span>
                        <button
                          onClick={() => handleAddToCart(p, 1)}
                          disabled={qty >= p.stock}
                          aria-label={`Tambah ${p.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-[14px] text-blue-600 disabled:opacity-30"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleAddToCart(p, 1)}
                        aria-label={`Tambah ${p.name}`}
                        className="flex h-11 w-11 flex-shrink-0 items-center justify-center gap-1.5 rounded-[14px] bg-blue-50 text-sm font-semibold text-blue-600 active:scale-95 lg:w-auto lg:self-end lg:px-4"
                      >
                        <Plus size={20} />
                        <span className="hidden lg:inline">Tambah</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {visibleProducts.length === 0 && (
              <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">Belum ada produk tersedia.</p>
            )}
          </section>

          {/* Pengantaran, pembayaran, ringkasan */}
          <aside className="mt-8 space-y-4 lg:sticky lg:top-6 lg:mt-0 lg:w-[400px] lg:flex-shrink-0">
            <h2 className="font-display text-lg font-bold text-slate-900 lg:hidden">Informasi pengantaran</h2>

            {showSummaryCard ? (
              <div className="rounded-3xl border-[1.5px] border-emerald-100 bg-white pb-1.5 pl-[18px] pr-2 pt-4 lg:pl-6 lg:pr-4 lg:pt-5">
                <div className="flex items-center gap-2">
                  <Check size={18} className="text-emerald-700" aria-hidden="true" />
                  <p className="flex-1 text-[13px] font-semibold text-emerald-700">Data pengiriman tersimpan</p>
                  <button onClick={() => setEditing(true)} className="h-11 px-3.5 text-sm font-semibold text-blue-600">Ubah</button>
                </div>
                <div className="pr-3">
                  <p className="text-base font-semibold text-slate-900">{savedInfo.name}</p>
                  <p className="mt-0.5 text-sm text-slate-700">{savedInfo.phone}</p>
                  <p className="mt-0.5 text-sm leading-snug text-slate-700">{savedInfo.address}</p>
                </div>
                <button onClick={forgetInfo} className="mt-0.5 h-11 text-[13px] text-slate-500 underline">
                  Bukan kamu? Hapus data di HP ini
                </button>
              </div>
            ) : (
              <div className="space-y-4 rounded-3xl bg-white p-[18px] lg:p-6">
                <h2 className="hidden font-display text-xl font-bold text-slate-900 lg:block">Informasi pengantaran</h2>
                <div className="space-y-1.5">
                  <label htmlFor="cust-name" className="text-[13px] font-semibold text-slate-700">Nama lengkap</label>
                  <input
                    id="cust-name"
                    placeholder="Nama kamu"
                    autoComplete="name"
                    value={customerInfo.name}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cust-phone" className="text-[13px] font-semibold text-slate-700">Nomor WhatsApp</label>
                  <input
                    id="cust-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0812 3456 7890"
                    value={customerInfo.phone}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cust-address" className="text-[13px] font-semibold text-slate-700">Alamat lengkap</label>
                  <textarea
                    id="cust-address"
                    rows="3"
                    autoComplete="street-address"
                    placeholder="Blok, nomor rumah, patokan"
                    value={customerInfo.address}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                    className={`${inputCls} h-[92px] resize-none py-3.5`}
                  />
                </div>
                <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm font-semibold text-slate-900">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="mt-0.5 h-[22px] w-[22px] flex-shrink-0 accent-blue-600"
                  />
                  <span>
                    Ingat data ini di HP saya
                    <span className="mt-0.5 block text-xs font-normal leading-snug text-slate-500">
                      Tersimpan di perangkat ini saja, jadi pesan berikutnya tinggal ketuk.
                    </span>
                  </span>
                </label>
              </div>
            )}

            <div>
              <h2 className="mb-2.5 font-display text-lg font-bold text-slate-900 lg:hidden">Metode pembayaran</h2>
              <p className="mb-2 hidden text-[13px] font-semibold text-slate-700 lg:block">Metode pembayaran</p>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'cod', label: 'Bayar di tempat', Icon: Wallet },
                  { id: 'transfer', label: 'Transfer bank', Icon: Landmark }
                ].map(({ id, label, Icon }) => {
                  const on = customerInfo.paymentMethod === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setCustomerInfo({ ...customerInfo, paymentMethod: id })}
                      aria-pressed={on}
                      className={`flex min-h-[84px] flex-col items-start justify-between gap-2.5 rounded-[18px] border-[1.5px] p-3.5 text-left text-sm font-semibold transition-colors ${on ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                    >
                      <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>
              {customerInfo.paymentMethod === 'transfer' && (
                <div className="mt-2.5 rounded-[18px] bg-blue-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">Rekening tujuan</p>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">
                    {settings?.bankName || 'BANK'} · {settings?.bankAccountNumber || '-'}
                  </p>
                  <p className="mt-0.5 text-[13px] text-slate-600">a/n {settings?.bankAccountName || '-'}</p>
                </div>
              )}
            </div>

            {/* Ringkasan */}
            <div className="rounded-3xl bg-white p-[18px] lg:bg-slate-900 lg:p-6 lg:text-white">
              <p className="mb-3 font-display text-base font-bold lg:text-lg">Ringkasan pesanan</p>
              <div className="space-y-2">
                {cart.map(i => (
                  <div key={i.id} className="flex justify-between gap-3 text-sm text-slate-700 lg:text-slate-300">
                    <span>{i.qty} × {i.name}</span>
                    <span className="tabular-nums">{formatIDR(i.price * i.qty)}</span>
                  </div>
                ))}
                {cart.length === 0 && <p className="text-sm text-slate-500 lg:text-slate-400">Belum ada barang dipilih.</p>}
              </div>
              <div className="mt-2.5 flex justify-between text-sm font-medium text-emerald-700 lg:text-emerald-500">
                <span>Ongkir</span><span>Gratis</span>
              </div>
              <div className="mt-4 hidden border-t border-white/15 pt-4 lg:block">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-slate-300">Total bayar</span>
                  <span className="font-display text-[26px] font-extrabold tabular-nums">{formatIDR(total)}</span>
                </div>
                <button
                  onClick={handleOrderSubmit}
                  disabled={cart.length === 0}
                  className="mt-[18px] flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-base font-bold text-slate-900 transition-opacity disabled:opacity-40"
                >
                  Pesan sekarang <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </aside>
        </div>

        <p className="pt-8 text-center text-xs text-slate-500">Dibuat oleh Naimy - Enzi Studio</p>
      </main>

      {/* Bar total melayang (HP) */}
      <div className="fixed inset-x-0 bottom-3 z-30 px-4 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3 rounded-[22px] bg-slate-900 py-3 pl-5 pr-3 shadow-2xl">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-300">{itemCount} item · Total bayar</p>
            <p className="truncate font-display text-[21px] font-extrabold tabular-nums text-white">{formatIDR(total)}</p>
          </div>
          <button
            onClick={handleOrderSubmit}
            disabled={cart.length === 0}
            className="flex h-[52px] items-center gap-2 rounded-[14px] bg-white px-6 text-[15px] font-bold text-slate-900 transition-opacity active:scale-[0.98] disabled:opacity-40"
          >
            Pesan <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
