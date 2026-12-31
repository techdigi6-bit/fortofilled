import React, { useState } from 'react';
import {
  ArrowRight,
  ShoppingBag,
  Users,
  Sparkles,
  Check,
  Pause,
  Play,
  Activity,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { KpiOverview } from './KpiOverview';
import { SalesTrendChart } from '../charts/SalesTrendChart';
import { MonthlyTargetCard } from '../charts/MonthlyTargetCard';
import { ChannelShareCard } from '../charts/ChannelShareCard';
import {
  formatRupiah,
  formatCompactRupiah,
  formatDateTimeIndo,
  getStatusBadge,
} from '../../utils/formatters';

export const OverviewView: React.FC = () => {
  const {
    orders,
    customers,
    setActiveTab,
    setSelectedOrder,
    setSelectedCustomer,
    updateOrderStatus,
    setIsAskAIOpen,
  } = useSales();

  const [feedLive, setFeedLive] = useState(true);

  const recentOrders = orders.slice(0, 5);
  const pendingOrders = orders.filter(
    (o) => o.status === 'processing' || o.status === 'pending'
  );
  const topVipCustomers = customers.filter((c) => c.tier === 'VIP').slice(0, 4);

  const handleCardPointer = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div className="space-y-6">
      {/* Faivra-inspired Hero Greeting */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pt-1">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-medium mb-3"
            style={{
              backgroundColor: 'var(--color-ai-soft)',
              border: '1px solid var(--color-ai-line)',
              color: 'var(--color-ai)',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full anim-live-dot"
              style={{ backgroundColor: 'var(--color-ai-bright)' }}
            />
            <span>Live Command Center · {pendingOrders.length} pesanan menunggu tindakan</span>
          </div>
          <h2
            className="display-xl text-[28px] sm:text-[36px] tracking-tight"
            style={{ color: 'var(--color-ink)' }}
          >
            Selamat pagi, Edi.{' '}
            <span style={{ color: 'var(--color-ink-3)' }}>
              Performa penjualan siap dipantau.
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('orders')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-line-strong)',
              color: 'var(--color-ink)',
            }}
          >
            Tinjau Antrean ({pendingOrders.length})
          </button>
          <button
            onClick={() => setIsAskAIOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold btn-ai-gradient cursor-pointer transition-transform active:scale-[0.98]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Ask Sales AI
          </button>
        </div>
      </div>

      {/* 1. Liquid Glass KPI Cards with Pointer Light */}
      <KpiOverview />

      {/* 2. Interactive Sales Trend Chart */}
      <SalesTrendChart />

      {/* 3. Monthly Target & Channel Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <MonthlyTargetCard />
        </div>
        <div className="lg:col-span-5">
          <ChannelShareCard />
        </div>
      </div>

      {/* 4. Faivra-inspired Quick Review Queue & VIP Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Order Terbaru Ringkas + Quick Action */}
        <div
          onMouseMove={handleCardPointer}
          className="lg:col-span-7 glass-card pointer-card rounded-2xl p-5 flex flex-col justify-between"
        >
          <div>
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: 'var(--color-line)' }}
            >
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4" style={{ color: 'var(--color-ai)' }} />
                <h3 className="text-sm font-semibold tracking-tight" style={{ color: 'var(--color-ink)' }}>
                  Live Activity & Order Terbaru
                </h3>
                <button
                  onClick={() => setFeedLive((v) => !v)}
                  className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: feedLive ? 'var(--color-ai-soft)' : 'var(--color-surface-2)',
                    color: feedLive ? 'var(--color-ai)' : 'var(--color-ink-3)',
                  }}
                >
                  {feedLive ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                  {feedLive ? 'Live' : 'Paused'}
                </button>
              </div>
              <button
                onClick={() => setActiveTab('orders')}
                className="text-xs font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                style={{ color: 'var(--color-ink-2)' }}
              >
                Semua Order
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-2 divide-y" style={{ borderColor: 'var(--color-line)' }} aria-live="polite">
              {recentOrders.map((ord, idx) => {
                const badge = getStatusBadge(ord.status);
                const canQuickComplete = ord.status === 'pending' || ord.status === 'processing';
                return (
                  <div
                    key={ord.id}
                    onClick={() => setSelectedOrder(ord)}
                    className="py-3 px-2 -mx-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] rounded-xl cursor-pointer transition-colors flex items-center justify-between gap-3 anim-feed-in"
                    style={{ animationDelay: `${idx * 45}ms` }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-xs" style={{ color: 'var(--color-ink)' }}>
                          {ord.id}
                        </span>
                        <span
                          className={`inline-flex items-center justify-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge.bgClass} ${badge.textClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${badge.dotClass}`} />
                          <span>{badge.label}</span>
                        </span>
                      </div>
                      <span className="text-xs block truncate mt-0.5" style={{ color: 'var(--color-ink-2)' }}>
                        {ord.customerName} ·{' '}
                        <span style={{ color: 'var(--color-ink-3)' }}>{ord.channel}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {canQuickComplete && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            updateOrderStatus(ord.id, 'shipped');
                          }}
                          className="p-1.5 rounded-lg cursor-pointer transition-all hover:scale-110"
                          style={{
                            backgroundColor: 'var(--color-ai-soft)',
                            color: 'var(--color-ai)',
                            border: '1px solid var(--color-ai-line)',
                          }}
                          title="Tandai Dikirim"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <div className="text-right">
                        <span className="font-mono font-bold text-xs tabular-nums block" style={{ color: 'var(--color-ink)' }}>
                          {formatRupiah(ord.totalAmount)}
                        </span>
                        <span className="text-[10px] block" style={{ color: 'var(--color-ink-3)' }}>
                          {formatDateTimeIndo(ord.date).split(' ')[0]}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="pt-3 mt-2 border-t text-center"
            style={{ borderColor: 'var(--color-line)' }}
          >
            <button
              onClick={() => setActiveTab('orders')}
              className="text-xs font-semibold cursor-pointer hover:underline inline-flex items-center gap-1"
              style={{ color: 'var(--color-ink-2)' }}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Lihat seluruh daftar {orders.length} pesanan &rarr;
            </button>
          </div>
        </div>

        {/* Pelanggan Unggulan (VIP Cohort) */}
        <div
          onMouseMove={handleCardPointer}
          className="lg:col-span-5 glass-card pointer-card rounded-2xl p-5 flex flex-col justify-between"
        >
          <div>
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: 'var(--color-line)' }}
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" style={{ color: 'var(--color-ink-2)' }} />
                <h3 className="text-sm font-semibold tracking-tight" style={{ color: 'var(--color-ink)' }}>
                  Pelanggan VIP Unggulan
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('customers')}
                className="text-xs font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                style={{ color: 'var(--color-ink-2)' }}
              >
                Semua
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-2 divide-y" style={{ borderColor: 'var(--color-line)' }}>
              {topVipCustomers.map((cust) => (
                <div
                  key={cust.id}
                  onClick={() => setSelectedCustomer(cust)}
                  className="py-2.5 px-2 -mx-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] rounded-xl cursor-pointer transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center overflow-hidden shrink-0"
                      style={{
                        backgroundColor: 'var(--color-surface-2)',
                        border: '1px solid var(--color-line)',
                      }}
                    >
                      {cust.avatar ? (
                        <img
                          src={cust.avatar}
                          alt={cust.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold font-mono" style={{ color: 'var(--color-ink-2)' }}>
                          {cust.name.substring(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold block truncate" style={{ color: 'var(--color-ink)' }}>
                        {cust.name}
                      </span>
                      <span className="text-[11px] block truncate" style={{ color: 'var(--color-ink-3)' }}>
                        {cust.city} · {cust.ordersCount}x Order
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-xs tabular-nums block" style={{ color: 'var(--color-ink)' }}>
                      {formatCompactRupiah(cust.totalSpent)}
                    </span>
                    <span
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: 'var(--color-ai-soft)',
                        color: 'var(--color-ai)',
                      }}
                    >
                      VIP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="pt-3 mt-2 border-t text-center"
            style={{ borderColor: 'var(--color-line)' }}
          >
            <button
              onClick={() => setActiveTab('customers')}
              className="text-xs font-semibold cursor-pointer hover:underline"
              style={{ color: 'var(--color-ink-2)' }}
            >
              Buka direktori detail pelanggan &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
