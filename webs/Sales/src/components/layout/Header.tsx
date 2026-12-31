import React, { useState } from 'react';
import {
  Menu,
  Plus,
  Download,
  Bell,
  Search,
  Sun,
  Moon,
  Palette,
  Sparkles,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { ActiveTab, PaletteId, TimeRangeFilter } from '../../types';
import { downloadOrdersCSV, formatRupiah, formatDateTimeIndo } from '../../utils/formatters';

interface HeaderProps {
  onOpenMobileSidebar: () => void;
}

const PALETTE_META: Record<PaletteId, { label: string; dot: string }> = {
  graphite: { label: 'Graphite', dot: '#c6f432' },
  ink: { label: 'Ink', dot: '#e04e1f' },
  forest: { label: 'Forest', dot: '#1f4d3a' },
  terracotta: { label: 'Terracotta', dot: '#c2562f' },
};

export const Header: React.FC<HeaderProps> = ({ onOpenMobileSidebar }) => {
  const {
    activeTab,
    timeRange,
    setTimeRange,
    setIsCreateOrderOpen,
    orders,
    setSelectedOrder,
    theme,
    toggleTheme,
    palette,
    cyclePalette,
    setIsCommandOpen,
    setIsAskAIOpen,
  } = useSales();

  const [showNotifications, setShowNotifications] = useState(false);

  const getBreadcrumbTitle = (tab: ActiveTab): string => {
    switch (tab) {
      case 'overview':
        return 'Dashboard';
      case 'trends':
        return 'Tren Penjualan';
      case 'orders':
        return 'Order Terbaru';
      case 'customers':
        return 'Detail Pelanggan';
      case 'targets':
        return 'Target & Performa';
      default:
        return 'Command Center';
    }
  };

  const pendingOrders = orders.filter(
    (o) => o.status === 'processing' || o.status === 'pending'
  );

  const ranges: Array<{ id: TimeRangeFilter; label: string }> = [
    { id: '7d', label: '7H' },
    { id: '14d', label: '14H' },
    { id: '30d', label: '30H' },
    { id: 'this_month', label: 'Okt' },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 glass-bar px-4 sm:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile toggle + Workspace + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onOpenMobileSidebar}
          className="p-2 -ml-2 rounded-xl lg:hidden cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          style={{ color: 'var(--color-ink-2)' }}
          aria-label="Buka Menu Navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span
            className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-1 rounded-lg"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              border: '1px solid var(--color-line)',
              color: 'var(--color-ink-2)',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: 'var(--color-ai-bright)' }}
            />
            NS
          </span>
          <h1
            className="text-sm sm:text-[15px] font-semibold tracking-tight truncate"
            style={{ color: 'var(--color-ink)' }}
          >
            {getBreadcrumbTitle(activeTab)}
          </h1>
        </div>
      </div>

      {/* Center: Command Search Trigger (Ctrl K) */}
      <button
        onClick={() => setIsCommandOpen(true)}
        className="hidden md:flex items-center gap-2.5 px-3 py-1.5 w-64 lg:w-72 rounded-xl text-xs transition-all cursor-pointer hover:scale-[1.01]"
        style={{
          backgroundColor: 'var(--color-surface-2)',
          border: '1px solid var(--color-line)',
          color: 'var(--color-ink-3)',
        }}
      >
        <Search className="w-3.5 h-3.5 shrink-0" />
        <span className="flex-1 text-left truncate">Cari pesanan, pelanggan…</span>
        <kbd
          className="font-mono text-[10px] px-1.5 py-0.5 rounded-md"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-line)',
            color: 'var(--color-ink-2)',
          }}
        >
          Ctrl K
        </kbd>
      </button>

      {/* Right: Period, Palette, Theme, Ask AI, Export, Bell, New Order */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Compact Time Range Pills */}
        <div
          className="hidden xl:flex items-center p-0.5 rounded-xl"
          style={{
            backgroundColor: 'var(--color-surface-2)',
            border: '1px solid var(--color-line)',
          }}
        >
          {ranges.map((r) => {
            const active = timeRange === r.id;
            return (
              <button
                key={r.id}
                onClick={() => setTimeRange(r.id)}
                className="px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--color-primary)',
                        color: 'var(--color-on-primary)',
                      }
                    : { color: 'var(--color-ink-2)' }
                }
              >
                {r.label}
              </button>
            );
          })}
        </div>

        {/* Palette Switcher Pill */}
        <button
          onClick={cyclePalette}
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            backgroundColor: 'var(--color-surface-2)',
            border: '1px solid var(--color-line)',
            color: 'var(--color-ink-2)',
          }}
          title="Ganti Palet Warna Faivra"
        >
          <span
            className="w-2.5 h-2.5 rounded-full ring-1 ring-black/10"
            style={{ backgroundColor: PALETTE_META[palette].dot }}
          />
          <Palette className="w-3.5 h-3.5 hidden md:inline" />
          <span className="hidden lg:inline">{PALETTE_META[palette].label}</span>
        </button>

        {/* Light / Dark Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl cursor-pointer transition-all hover:scale-105"
          style={{
            backgroundColor: 'var(--color-surface-2)',
            border: '1px solid var(--color-line)',
            color: 'var(--color-ink-2)',
          }}
          title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          aria-label="Toggle Light/Dark Mode"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Ask AI Mobile/Compact Trigger */}
        <button
          onClick={() => setIsAskAIOpen(true)}
          className="p-2 rounded-xl cursor-pointer transition-all hover:scale-105 md:hidden"
          style={{
            backgroundColor: 'var(--color-ai-soft)',
            border: '1px solid var(--color-ai-line)',
            color: 'var(--color-ai)',
          }}
          aria-label="Ask AI"
        >
          <Sparkles className="w-4 h-4" />
        </button>

        {/* Export CSV */}
        <button
          onClick={() => downloadOrdersCSV(orders)}
          className="hidden sm:inline-flex p-2 rounded-xl cursor-pointer transition-all hover:scale-105"
          style={{
            backgroundColor: 'var(--color-surface-2)',
            border: '1px solid var(--color-line)',
            color: 'var(--color-ink-2)',
          }}
          title="Ekspor Pesanan ke CSV"
          aria-label="Ekspor CSV"
        >
          <Download className="w-4 h-4" />
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl relative cursor-pointer transition-all hover:scale-105"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              border: '1px solid var(--color-line)',
              color: 'var(--color-ink-2)',
            }}
            aria-label="Pemberitahuan Pesanan"
          >
            <Bell className="w-4 h-4" />
            {pendingOrders.length > 0 && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full anim-live-dot"
                style={{ backgroundColor: 'var(--color-ai-bright)' }}
              />
            )}
          </button>

          {showNotifications && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
              <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-pop rounded-2xl z-50 p-4 anim-pop-in">
                <div
                  className="flex items-center justify-between pb-3 border-b"
                  style={{ borderColor: 'var(--color-line)' }}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-ink)' }}>
                      Menunggu Tindakan
                    </span>
                    <span
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold"
                      style={{
                        backgroundColor: 'var(--color-ai-soft)',
                        color: 'var(--color-ai)',
                      }}
                    >
                      {pendingOrders.length} order
                    </span>
                  </div>
                  <span className="text-[10px]" style={{ color: 'var(--color-ink-3)' }}>
                    Terbaru
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y py-1" style={{ borderColor: 'var(--color-line)' }}>
                  {pendingOrders.length === 0 ? (
                    <div className="py-6 text-center text-xs" style={{ color: 'var(--color-ink-3)' }}>
                      Semua pesanan telah diproses.
                    </div>
                  ) : (
                    pendingOrders.slice(0, 4).map((order) => (
                      <div
                        key={order.id}
                        onClick={() => {
                          setSelectedOrder(order);
                          setShowNotifications(false);
                        }}
                        className="py-2.5 px-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] rounded-xl cursor-pointer transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-xs font-semibold block truncate" style={{ color: 'var(--color-ink)' }}>
                              {order.customerName}
                            </span>
                            <span className="text-[11px] block truncate" style={{ color: 'var(--color-ink-3)' }}>
                              {order.id} · {order.items[0]?.name}
                            </span>
                          </div>
                          <span className="text-xs font-mono font-semibold tabular-nums shrink-0" style={{ color: 'var(--color-ink)' }}>
                            {formatRupiah(order.totalAmount)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px]" style={{ color: 'var(--color-ink-3)' }}>
                          <span>{formatDateTimeIndo(order.date)}</span>
                          <span className="font-semibold" style={{ color: 'var(--color-ai)' }}>
                            {order.status === 'processing' ? 'Perlu Dikirim' : 'Menunggu Bayar'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* New Order CTA */}
        <button
          onClick={() => setIsCreateOrderOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl shadow-sm transition-all active:scale-[0.97] hover:opacity-90 cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-on-primary)',
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Pesanan Baru</span>
        </button>
      </div>
    </header>
  );
};
