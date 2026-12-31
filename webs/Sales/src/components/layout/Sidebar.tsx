import React from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  ShoppingBag,
  Users,
  Target,
  Sparkles,
  ShieldCheck,
  X,
  User,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { ActiveTab } from '../../types';
import { formatPercent, formatCompactRupiah } from '../../utils/formatters';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const {
    activeTab,
    setActiveTab,
    orders,
    monthlyTarget,
    setIsAskAIOpen,
  } = useSales();

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'processing' || o.status === 'pending'
  ).length;

  const targetPercentage = (monthlyTarget.totalAchieved / monthlyTarget.totalTarget) * 100;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'trends', label: 'Tren Penjualan', icon: TrendingUp },
    { id: 'orders', label: 'Order Terbaru', icon: ShoppingBag, badge: pendingOrdersCount },
    { id: 'customers', label: 'Detail Pelanggan', icon: Users },
    { id: 'targets', label: 'Target & Performa', icon: Target },
  ];

  const handleNavClick = (tabId: ActiveTab) => {
    setActiveTab(tabId);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Faivra-style Floating Left Glass Dock */}
      <aside
        className={`group/dock fixed top-3 bottom-3 left-3 z-50 glass-dock rounded-[22px] flex flex-col overflow-hidden transition-[width,transform] duration-300 ease-[cubic-bezier(0,0,0.2,1)] ${
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-[120%] w-64'
        } lg:translate-x-0 lg:w-16 lg:hover:w-60`}
      >
        {/* Brand Header */}
        <div className="h-14 px-3 flex items-center justify-between shrink-0 border-b border-[var(--glass-edge)]">
          <button
            onClick={() => handleNavClick('overview')}
            className="flex items-center gap-3 min-w-0 cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm tracking-tight shrink-0 shadow-sm transition-transform duration-200 group-hover/dock:scale-[1.03]"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              NS
            </div>
            <div className="min-w-0 text-left overflow-hidden opacity-100 lg:opacity-0 lg:group-hover/dock:opacity-100 transition-opacity duration-200">
              <span
                className="text-base font-bold tracking-tight block leading-none truncate"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink)' }}
              >
                Nusantara<span style={{ color: 'var(--color-ai)' }}>.</span>
              </span>
              <span
                className="text-[10px] font-medium truncate block mt-1"
                style={{ color: 'var(--color-ink-3)' }}
              >
                Sales AI Command
              </span>
            </div>
          </button>

          {/* Mobile Close */}
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg lg:hidden cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--color-ink-2)' }}
            aria-label="Tutup Menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 py-3 px-2 overflow-y-auto overflow-x-hidden space-y-1">
          <div
            className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap opacity-100 lg:opacity-0 lg:group-hover/dock:opacity-100 transition-opacity duration-200"
            style={{ color: 'var(--color-ink-3)' }}
          >
            Operasional
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                title={item.label}
                className={`w-full h-10 flex items-center gap-3 px-3 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer relative group/item ${
                  isActive
                    ? 'shadow-sm'
                    : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--color-primary)',
                        color: 'var(--color-on-primary)',
                      }
                    : { color: 'var(--color-ink-2)' }
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover/item:scale-110" />

                <span className="whitespace-nowrap flex-1 text-left opacity-100 lg:opacity-0 lg:group-hover/dock:opacity-100 transition-opacity duration-200 truncate">
                  {item.label}
                </span>

                {/* Expanded badge */}
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-full font-mono font-semibold opacity-100 lg:opacity-0 lg:group-hover/dock:opacity-100 transition-opacity duration-200 shrink-0"
                    style={
                      isActive
                        ? { backgroundColor: 'var(--color-ai-bright)', color: '#0e0f11' }
                        : { backgroundColor: 'var(--color-ai-soft)', color: 'var(--color-ai)' }
                    }
                  >
                    {item.badge}
                  </span>
                )}

                {/* Collapsed dot badge */}
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className="hidden lg:block group-hover/dock:hidden absolute top-2 right-2 w-2 h-2 rounded-full anim-live-dot"
                    style={{ backgroundColor: 'var(--color-ai-bright)' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Dock Section */}
        <div className="p-2 space-y-2 border-t border-[var(--glass-edge)] shrink-0">
          {/* Ask AI Gradient CTA */}
          <button
            onClick={() => {
              setIsAskAIOpen(true);
              setMobileOpen(false);
            }}
            className="w-full h-10 rounded-xl btn-ai-gradient flex items-center gap-3 px-3 text-xs font-semibold cursor-pointer transition-transform active:scale-[0.98]"
            title="Ask AI Assistant (Ctrl+J)"
          >
            <Sparkles className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap flex-1 text-left opacity-100 lg:opacity-0 lg:group-hover/dock:opacity-100 transition-opacity duration-200">
              Ask Sales AI
            </span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/20 opacity-100 lg:opacity-0 lg:group-hover/dock:opacity-100 transition-opacity duration-200">
              ^J
            </kbd>
          </button>

          {/* Compact Target Progress (visible when expanded) */}
          <div
            onClick={() => handleNavClick('targets')}
            className="p-2.5 rounded-xl cursor-pointer transition-all duration-200 hidden lg:group-hover/dock:block"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              border: '1px solid var(--color-line)',
            }}
          >
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-medium flex items-center gap-1.5" style={{ color: 'var(--color-ink-2)' }}>
                <span className="w-1.5 h-1.5 rounded-full anim-live-dot" style={{ backgroundColor: 'var(--color-ai-bright)' }} />
                Target {monthlyTarget.monthName}
              </span>
              <span className="font-mono font-bold tabular-nums" style={{ color: 'var(--color-ink)' }}>
                {formatPercent(targetPercentage)}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full overflow-hidden mb-1.5" style={{ backgroundColor: 'var(--color-line)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, targetPercentage)}%`,
                  backgroundColor: 'var(--color-ai-bright)',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums" style={{ color: 'var(--color-ink-3)' }}>
              <span>{formatCompactRupiah(monthlyTarget.totalAchieved)}</span>
              <span>{formatCompactRupiah(monthlyTarget.totalTarget)}</span>
            </div>
          </div>

          {/* Admin Profile */}
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--color-surface-2)',
                border: '1px solid var(--color-line)',
                color: 'var(--color-ink-2)',
              }}
            >
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 opacity-100 lg:opacity-0 lg:group-hover/dock:opacity-100 transition-opacity duration-200">
              <div className="text-xs font-semibold truncate flex items-center gap-1" style={{ color: 'var(--color-ink)' }}>
                Edi Gunawan
                <ShieldCheck className="w-3 h-3 shrink-0" style={{ color: 'var(--color-ai)' }} />
              </div>
              <div className="text-[10px] truncate" style={{ color: 'var(--color-ink-3)' }}>
                Kepala Operasional
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
