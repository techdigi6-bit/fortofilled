import React, { useMemo, useState } from 'react';
import {
  Search,
  LayoutDashboard,
  TrendingUp,
  ShoppingBag,
  Users,
  Target,
  Plus,
  Moon,
  Sun,
  Palette,
  Sparkles,
  ArrowRight,
  X,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { formatRupiah } from '../../utils/formatters';

export const CommandBar: React.FC = () => {
  const {
    isCommandOpen,
    setIsCommandOpen,
    setActiveTab,
    orders,
    customers,
    setSelectedOrder,
    setSelectedCustomer,
    setIsCreateOrderOpen,
    theme,
    toggleTheme,
    cyclePalette,
    setIsAskAIOpen,
  } = useSales();

  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const navActions = useMemo(
    () => [
      { id: 'overview', label: 'Buka Dashboard', icon: LayoutDashboard, run: () => setActiveTab('overview') },
      { id: 'trends', label: 'Buka Tren Penjualan', icon: TrendingUp, run: () => setActiveTab('trends') },
      { id: 'orders', label: 'Buka Order Terbaru', icon: ShoppingBag, run: () => setActiveTab('orders') },
      { id: 'customers', label: 'Buka Detail Pelanggan', icon: Users, run: () => setActiveTab('customers') },
      { id: 'targets', label: 'Buka Target & Performa', icon: Target, run: () => setActiveTab('targets') },
      { id: 'new-order', label: 'Buat Pesanan Baru', icon: Plus, run: () => setIsCreateOrderOpen(true) },
      { id: 'ask-ai', label: 'Tanya Sales AI (Pip)', icon: Sparkles, run: () => setIsAskAIOpen(true) },
      {
        id: 'theme',
        label: theme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap',
        icon: theme === 'dark' ? Sun : Moon,
        run: () => toggleTheme(),
      },
      { id: 'palette', label: 'Ganti Palet Warna Faivra', icon: Palette, run: () => cyclePalette() },
    ],
    [setActiveTab, setIsCreateOrderOpen, setIsAskAIOpen, theme, toggleTheme, cyclePalette]
  );

  const filteredActions = navActions.filter((a) => !q || a.label.toLowerCase().includes(q));
  const filteredOrders = q
    ? orders
        .filter(
          (o) =>
            o.id.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.channel.toLowerCase().includes(q)
        )
        .slice(0, 4)
    : [];
  const filteredCustomers = q
    ? customers
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q)
        )
        .slice(0, 3)
    : [];

  if (!isCommandOpen) return null;

  const closeAndReset = () => {
    setIsCommandOpen(false);
    setQuery('');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[14vh] px-4 bg-black/40 backdrop-blur-sm"
      onClick={closeAndReset}
    >
      <div
        className="w-full max-w-xl glass-pop rounded-2xl overflow-hidden anim-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div
          className="flex items-center gap-3 px-4 py-3.5 border-b"
          style={{ borderColor: 'var(--color-line)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--color-ink-3)' }} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari halaman, pesanan, pelanggan, atau perintah…"
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--color-ink)' }}
          />
          <button
            onClick={closeAndReset}
            className="p-1 rounded-lg cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--color-ink-3)' }}
            aria-label="Tutup Command Bar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-3">
          {filteredActions.length > 0 && (
            <div>
              <div
                className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: 'var(--color-ink-3)' }}
              >
                Perintah Cepat
              </div>
              <div className="space-y-0.5">
                {filteredActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.id}
                      onClick={() => {
                        action.run();
                        closeAndReset();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                      style={{ color: 'var(--color-ink)' }}
                    >
                      <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--color-ink-2)' }} />
                      <span className="flex-1 text-left">{action.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredOrders.length > 0 && (
            <div>
              <div
                className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: 'var(--color-ink-3)' }}
              >
                Pesanan Cocok
              </div>
              <div className="space-y-0.5">
                {filteredOrders.map((ord) => (
                  <button
                    key={ord.id}
                    onClick={() => {
                      setSelectedOrder(ord);
                      closeAndReset();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  >
                    <div className="text-left min-w-0">
                      <span className="font-mono font-semibold block" style={{ color: 'var(--color-ink)' }}>
                        {ord.id}
                      </span>
                      <span className="text-[11px] truncate block" style={{ color: 'var(--color-ink-3)' }}>
                        {ord.customerName} · {ord.channel}
                      </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums shrink-0" style={{ color: 'var(--color-ink)' }}>
                      {formatRupiah(ord.totalAmount)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredCustomers.length > 0 && (
            <div>
              <div
                className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: 'var(--color-ink-3)' }}
              >
                Pelanggan Cocok
              </div>
              <div className="space-y-0.5">
                {filteredCustomers.map((cust) => (
                  <button
                    key={cust.id}
                    onClick={() => {
                      setSelectedCustomer(cust);
                      closeAndReset();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  >
                    <div className="text-left min-w-0">
                      <span className="font-semibold block" style={{ color: 'var(--color-ink)' }}>
                        {cust.name}
                      </span>
                      <span className="text-[11px] block" style={{ color: 'var(--color-ink-3)' }}>
                        {cust.city} · {cust.tier}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono" style={{ color: 'var(--color-ai)' }}>
                      {cust.ordersCount}x order
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredActions.length === 0 && filteredOrders.length === 0 && filteredCustomers.length === 0 && (
            <div className="py-8 text-center text-xs" style={{ color: 'var(--color-ink-3)' }}>
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[10px] font-mono"
          style={{
            borderColor: 'var(--color-line)',
            color: 'var(--color-ink-3)',
          }}
        >
          <span>Tekan ESC untuk tutup</span>
          <span>Ctrl+J untuk Tanya AI</span>
        </div>
      </div>
    </div>
  );
};
