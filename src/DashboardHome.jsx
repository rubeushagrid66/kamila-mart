import React, { useMemo, useState } from 'react';
import { TrendingUp, ShoppingCart, Clock, ArrowUpRight, ArrowDownRight, Package, Users, Edit2, Trash2 } from 'lucide-react';
import { formatIDR } from './utils';

// ---------------------------------------------------------------------------
// Isi tab Dashboard. Sengaja ringan: tanpa library grafik (grafik = SVG biasa),
// semua angka dihitung sekali jalan di satu useMemo, dan komponen ini ikut
// ter-load hanya saat admin membuka /dashboard (lihat React.lazy di App.jsx).
// Aturan hitung disamakan dengan tab Keuangan: omzet dan laba hanya dari
// pesanan berstatus "Sudah Bayar".
// ---------------------------------------------------------------------------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const toDate = (d) => (d instanceof Date ? d : new Date(d));

const compactIDR = (n) => {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace('.', ',')} M`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '')} jt`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} rb`;
  return String(Math.round(n));
};

const niceMax = (v) => {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
};

const relTime = (date) => {
  const diff = Date.now() - date.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Baru saja';
  if (m < 60) return `${m} mnt lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0)).join('').toUpperCase() || '?';

const AVATAR_TONES = [
  'bg-blue-50 text-blue-600',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
];

const pctChange = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-3xl bg-slate-100 ${className}`} />;
}

function Delta({ pct, light = false }) {
  if (pct === null) {
    return <span className={`text-xs ${light ? 'text-blue-100' : 'text-slate-500'}`}>Belum ada pembanding</span>;
  }
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const tone = light ? 'bg-white/15 text-white' : up ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600';
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      <Icon size={13} aria-hidden="true" />
      {up ? '+' : ''}{pct}% vs bulan lalu
    </span>
  );
}

function RevenueChart({ data }) {
  // viewBox tetap, SVG melebar otomatis mengikuti lebar kartu
  const W = 560, H = 240, L = 44, R = 10, T = 18, B = 34;
  const plotW = W - L - R, plotH = H - T - B;
  const max = niceMax(Math.max(...data.map(d => d.revenue), ...data.map(d => d.profit), 1));
  const slot = plotW / data.length;
  const barW = Math.min(44, slot * 0.58);
  const y = (v) => T + plotH - (v / max) * plotH;
  const cx = (i) => L + slot * i + slot / 2;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => f * max);
  const last = data.length - 1;
  const dense = data.length > 8;
  const line = data.map((d, i) => `${cx(i).toFixed(1)},${y(d.profit).toFixed(1)}`).join(' ');
  const summary = `Grafik omzet dan laba ${data.length} bulan terakhir. Bulan ini omzet ${formatIDR(data[last].revenue)}, laba ${formatIDR(data[last].profit)}.`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={summary}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#E4E7ED" />
          <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#626B79">{t === 0 ? '0' : compactIDR(t)}</text>
        </g>
      ))}
      {data.map((d, i) => (
        <g key={d.key}>
          <rect
            x={cx(i) - barW / 2} y={y(d.revenue)} width={barW} height={Math.max(0, T + plotH - y(d.revenue))}
            rx={Math.min(8, barW / 4)} fill={i === last ? '#2A4B8D' : '#DDE5F3'}
          >
            <title>{`${d.label}: omzet ${formatIDR(d.revenue)}, laba ${formatIDR(d.profit)}`}</title>
          </rect>
          {(!dense || i === last || i % 2 === 0) && (
            <text x={cx(i)} y={H - 12} textAnchor="middle" fontSize="12" fill={i === last ? '#1C2331' : '#626B79'} fontWeight={i === last ? 700 : 400}>{d.label}</text>
          )}
        </g>
      ))}
      <polyline points={line} fill="none" stroke="#1F7A54" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((d, i) => (
        <circle key={d.key} cx={cx(i)} cy={y(d.profit)} r="4" fill="#fff" stroke="#1F7A54" strokeWidth="2.2" />
      ))}
    </svg>
  );
}

function CountChart({ data }) {
  const W = 560, H = 240, L = 36, R = 10, T = 18, B = 34;
  const plotW = W - L - R, plotH = H - T - B;
  const max = niceMax(Math.max(...data.map(d => Math.max(d.paidCount, d.unpaidCount)), 1));
  const slot = plotW / data.length;
  const bw = Math.min(20, slot * 0.28);
  const y = (v) => T + plotH - (v / max) * plotH;
  const ticks = [0, 0.5, 1].map(f => Math.round(f * max));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Jumlah pesanan sudah dan belum bayar per bulan">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#E4E7ED" />
          <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#626B79">{t}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const c = L + slot * i + slot / 2;
        return (
          <g key={d.key}>
            <rect x={c - bw - 1} y={y(d.paidCount)} width={bw} height={Math.max(0, T + plotH - y(d.paidCount))} rx="4" fill="#1F7A54"><title>{`${d.label}: ${d.paidCount} sudah bayar`}</title></rect>
            <rect x={c + 1} y={y(d.unpaidCount)} width={bw} height={Math.max(0, T + plotH - y(d.unpaidCount))} rx="4" fill="#C98A2B"><title>{`${d.label}: ${d.unpaidCount} belum bayar`}</title></rect>
            <text x={c} y={H - 12} textAnchor="middle" fontSize="12" fill="#626B79">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function DashboardHome({ transactions, products, isLoading, onOpenTx, onGoTab, userCount = 0, onEdit, onDelete, onToggleStatus }) {
  const [range, setRange] = useState(6);
  const [chartMode, setChartMode] = useState('money');

  const d = useMemo(() => {
    const txs = transactions || [];
    const prods = products || [];
    const costById = new Map(prods.map(p => [p.id, p.cost]));
    const now = new Date();
    const curKey = now.getFullYear() * 12 + now.getMonth();
    const todayStr = now.toDateString();

    // 12 bulan terakhir, bulan ini di ujung
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: m.getFullYear() * 12 + m.getMonth(), label: MONTHS[m.getMonth()], revenue: 0, profit: 0, paidCount: 0, unpaidCount: 0 });
    }
    const monthIdx = new Map(months.map((m, i) => [m.key, i]));

    let today = 0, monthCount = 0, unpaidTotal = 0, unpaidCount = 0;
    const sold = new Map();

    for (const tx of txs) {
      const date = toDate(tx.date);
      if (isNaN(date.getTime())) continue;
      const key = date.getFullYear() * 12 + date.getMonth();
      const paid = tx.paymentStatus === 'Sudah Bayar';

      if (tx.paymentStatus === 'Belum Bayar') {
        unpaidTotal += tx.total || 0;
        unpaidCount++;
      }
      if (date.toDateString() === todayStr) today++;
      if (key === curKey) {
        monthCount++;
        for (const it of tx.items || []) {
          const k = it.id ?? it.name;
          const prev = sold.get(k) || { name: it.name, qty: 0 };
          prev.qty += it.qty || 0;
          sold.set(k, prev);
        }
      }

      const mi = monthIdx.get(key);
      // Hitungan grafik jumlah pesanan: sama seperti grafik lama (selain 'Sudah Bayar' dihitung belum bayar)
      if (mi !== undefined) { if (paid) months[mi].paidCount++; else months[mi].unpaidCount++; }
      if (paid && mi !== undefined) {
        const m = months[mi];
        m.revenue += tx.total || 0;
        for (const it of tx.items || []) {
          const cost = it.cost !== undefined ? it.cost : (costById.has(it.id) ? costById.get(it.id) : (it.price || 0) * 0.8);
          m.profit += ((it.price || 0) - cost) * (it.qty || 0);
        }
      }
    }

    const cur = months[11], prev = months[10];
    const top = [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 4);
    const lowStock = prods
      .filter(p => (p.status === 'aktif' || (!p.status && !p.isArchived)) && p.stock < 10)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 4);
    const recent = [...txs]
      .map(t => ({ t, date: toDate(t.date) }))
      .filter(x => !isNaN(x.date.getTime()))
      .sort((a, b) => b.date - a.date)
      .slice(0, 5);

    return {
      months, cur, prev, today, monthCount, unpaidTotal, unpaidCount, top, lowStock, recent,
      profitPct: pctChange(cur.profit, prev.profit),
      revenuePct: pctChange(cur.revenue, prev.revenue),
    };
  }, [transactions, products]);

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-36" />)}
        </div>
        <Skeleton className="h-80" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  const chartData = d.months.slice(12 - range);
  const topMax = d.top[0]?.qty || 1;
  const sparkMax = Math.max(...d.months.slice(6).map(m => m.profit), 1);
  const spark = d.months.slice(6).map((m, i) => `${(i / 5) * 120},${40 - (Math.max(0, m.profit) / sparkMax) * 34}`).join(' ');
  const barTones = ['bg-blue-600', 'bg-blue-500', 'bg-blue-500/60', 'bg-blue-500/30'];
  const monthName = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][new Date().getMonth()];

  return (
    <div className="space-y-6">
      {/* KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-[22px] bg-blue-600 p-5 text-white sm:col-span-2 xl:col-span-1">
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" />
          <p className="relative text-sm text-blue-100">Laba bersih · {monthName}</p>
          <p className="relative mt-1.5 font-display text-[28px] font-extrabold leading-tight tracking-tight tabular-nums">{formatIDR(d.cur.profit)}</p>
          <div className="relative mt-3.5 flex items-end justify-between gap-2">
            <Delta pct={d.profitPct} light />
            <svg width="96" height="36" viewBox="0 0 120 44" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points={spark} />
            </svg>
          </div>
        </div>

        <div className="rounded-[22px] border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Omzet bulan ini</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-blue-50 text-blue-600"><TrendingUp size={18} aria-hidden="true" /></span>
          </div>
          <p className="mt-2 font-display text-[26px] font-extrabold leading-tight tracking-tight tabular-nums text-slate-900">{formatIDR(d.cur.revenue)}</p>
          <div className="mt-2.5"><Delta pct={d.revenuePct} /></div>
        </div>

        <div className="rounded-[22px] border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Pesanan hari ini</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-emerald-50 text-emerald-700"><ShoppingCart size={18} aria-hidden="true" /></span>
          </div>
          <p className="mt-2 font-display text-[26px] font-extrabold leading-tight tracking-tight text-slate-900">{d.today} pesanan</p>
          <p className="mt-2.5 text-xs text-slate-500">{d.monthCount} pesanan sepanjang bulan ini</p>
        </div>

        <div className="rounded-[22px] border border-amber-100 bg-amber-50 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-amber-700">Belum dibayar</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-amber-100 text-amber-700"><Clock size={18} aria-hidden="true" /></span>
          </div>
          <p className="mt-2 font-display text-[26px] font-extrabold leading-tight tracking-tight tabular-nums text-slate-900">{formatIDR(d.unpaidTotal)}</p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-amber-700">{d.unpaidCount} pesanan menunggu</p>
            {d.unpaidCount > 0 && (
              <button
                onClick={() => onGoTab('transactions', 'Belum Bayar')}
                className="h-11 rounded-xl bg-slate-900 px-4 text-[13px] font-semibold text-white active:scale-[0.98]"
              >
                Tagih
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Total keseluruhan */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'Total Transaksi', val: (transactions || []).length, Icon: ShoppingCart, tone: 'bg-blue-50 text-blue-600' },
          { label: 'Total Produk', val: (products || []).length, Icon: Package, tone: 'bg-emerald-50 text-emerald-700' },
          { label: 'Total User', val: userCount, Icon: Users, tone: 'bg-amber-50 text-amber-700' },
        ].map(({ label, val, Icon, tone }) => (
          <div key={label} className="flex items-center gap-3 rounded-[18px] border border-slate-200 bg-white p-3.5 sm:p-4">
            <span className={`hidden h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl sm:flex ${tone}`}><Icon size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="truncate text-xs text-slate-500">{label}</p>
              <p className="font-display text-xl font-extrabold tabular-nums text-slate-900">{val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Grafik + terlaris */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-[22px] border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Omzet dan laba</h3>
              <p className="mt-0.5 text-[13px] text-slate-500">{chartMode === 'money' ? 'Hanya pesanan yang sudah dibayar' : 'Per bulan, berdasarkan tanggal pesanan'}</p>
            </div>
            <div className="flex flex-wrap gap-2">
            <div className="flex rounded-xl bg-slate-50 p-1" role="group" aria-label="Jenis grafik">
              {[['money', 'Omzet & laba'], ['count', 'Jumlah pesanan']].map(([k, l]) => (
                <button key={k} onClick={() => setChartMode(k)} aria-pressed={chartMode === k}
                  className={`h-9 rounded-[9px] px-3 text-[13px] ${chartMode === k ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'font-medium text-slate-500'}`}>{l}</button>
              ))}
            </div>
            <div className="flex rounded-xl bg-slate-50 p-1" role="group" aria-label="Rentang waktu">
              {[6, 12].map(n => (
                <button
                  key={n}
                  onClick={() => setRange(n)}
                  aria-pressed={range === n}
                  className={`h-9 rounded-[9px] px-3.5 text-[13px] ${range === n ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'font-medium text-slate-500'}`}
                >
                  {n} bulan
                </button>
              ))}
            </div>
            </div>
          </div>
          <div className="mt-3.5 flex gap-4 text-[13px] text-slate-700">
            {chartMode === 'money' ? (
              <>
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-blue-600" />Omzet</span>
                <span className="flex items-center gap-2"><span className="h-[3px] w-3.5 rounded bg-emerald-600" />Laba bersih</span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-600" />Sudah bayar</span>
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded" style={{ background: '#C98A2B' }} />Belum bayar</span>
              </>
            )}
          </div>
          <div className="mt-1">{chartMode === 'money' ? <RevenueChart data={chartData} /> : <CountChart data={chartData} />}</div>
        </section>

        <section className="rounded-[22px] border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-slate-900">Produk terlaris</h3>
          <p className="mt-0.5 text-[13px] text-slate-500">Terjual bulan ini</p>
          {d.top.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">Belum ada penjualan bulan ini.</p>
          ) : (
            <div className="mt-5 space-y-[18px]">
              {d.top.map((p, i) => (
                <div key={p.name + i}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold text-slate-900">{p.name}</span>
                    <span className="flex-shrink-0 tabular-nums text-slate-500">{p.qty} terjual</span>
                  </div>
                  <div className="mt-2 h-2.5 rounded-full bg-slate-100">
                    <div className={`h-2.5 rounded-full ${barTones[i]}`} style={{ width: `${Math.max(6, (p.qty / topMax) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Pesanan terbaru + stok */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white lg:col-span-2">
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
            <h3 className="font-display text-lg font-bold text-slate-900">Pesanan terbaru</h3>
            <button onClick={() => onGoTab('transactions')} className="h-10 rounded-[10px] bg-blue-50 px-3.5 text-[13px] font-semibold text-blue-600">Lihat semua</button>
          </div>
          {d.recent.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-slate-500">Belum ada pesanan.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {d.recent.map(({ t, date }, i) => {
                const items = t.items || [];
                const summary = items.slice(0, 2).map(it => `${it.qty} × ${it.name}`).join(', ') + (items.length > 2 ? ` +${items.length - 2} lainnya` : '');
                const paid = t.paymentStatus === 'Sudah Bayar';
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-1 px-2 sm:px-3">
                    <button
                      onClick={() => onOpenTx(t)}
                      className="flex min-h-[64px] min-w-0 flex-1 basis-[240px] items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${AVATAR_TONES[i % 3]}`}>{initials(t.customer)}</span>
                      <span className="min-w-[110px] flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">{t.customer || 'Pelanggan'}</span>
                        <span className="block truncate text-[13px] text-slate-500">{summary || '-'}</span>
                        <span className="mt-0.5 block text-xs text-slate-500 2xl:hidden">{String(t.method || '').toUpperCase() || '-'} · {relTime(date)}</span>
                      </span>
                      <span className="hidden flex-shrink-0 text-xs text-slate-500 2xl:block 2xl:w-20">{relTime(date)}</span>
                      <span className="hidden flex-shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold uppercase text-slate-700 2xl:block">{t.method || '-'}</span>
                      <span className="flex-shrink-0 text-right">
                        <span className="block text-sm font-bold tabular-nums text-slate-900">{formatIDR(t.total || 0)}</span>
                      </span>
                    </button>
                    <div className="flex flex-shrink-0 items-center gap-1 pb-2 pl-3 sm:pb-0 sm:pl-0">
                      <button
                        onClick={() => onToggleStatus && onToggleStatus(t)}
                        aria-label={`Ubah status pembayaran ${t.customer || ''}`}
                        className={`h-11 rounded-full px-3 text-xs font-semibold ${paid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
                      >{paid ? 'Sudah bayar' : 'Belum bayar'}</button>
                      {onEdit && <button onClick={() => onEdit(t)} aria-label={`Edit transaksi ${t.customer || ''}`} className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-50 hover:text-amber-700"><Edit2 size={16} aria-hidden="true" /></button>}
                      {onDelete && <button onClick={() => onDelete(t.id)} aria-label={`Hapus transaksi ${t.customer || ''}`} className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-50 hover:text-rose-600"><Trash2 size={16} aria-hidden="true" /></button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-[22px] border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-slate-900">Stok menipis</h3>
          {d.lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Semua stok masih aman.</p>
          ) : (
            <ul className="mt-4 space-y-3.5">
              {d.lowStock.map(p => (
                <li key={p.id} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
                    <p className={`mt-0.5 text-xs ${p.stock <= 0 ? 'text-rose-600' : 'text-amber-700'}`}>{p.stock <= 0 ? 'Habis' : `Sisa ${p.stock}`}</p>
                  </div>
                  <button onClick={() => onGoTab('products')} className="h-11 flex-shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 text-[13px] font-semibold text-blue-600">Tambah stok</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
