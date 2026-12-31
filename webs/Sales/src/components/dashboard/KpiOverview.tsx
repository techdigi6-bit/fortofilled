import React from 'react';
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Target,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import {
  formatRupiah,
  formatCompactRupiah,
  formatNumber,
  formatPercent,
} from '../../utils/formatters';

const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
};

export const KpiOverview: React.FC = () => {
  const { monthlyTarget, orders } = useSales();

  const totalRevenue = monthlyTarget.totalAchieved;
  const totalOrdersCount = orders.length + 328;
  const avgOrderValue = Math.round(totalRevenue / (totalOrdersCount || 1));
  const targetPct = (monthlyTarget.totalAchieved / monthlyTarget.totalTarget) * 100;

  const kpis = [
    {
      title: 'Total Omzet Penjualan',
      value: formatRupiah(totalRevenue),
      subtitle: `Target ${formatCompactRupiah(monthlyTarget.totalTarget)}`,
      change: '+14,8%',
      isPositive: true,
      icon: DollarSign,
      gradient: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 55%, #0284c7 100%)',
      shadow: '0 14px 28px -12px rgba(37, 99, 235, 0.45)',
    },
    {
      title: 'Volume Pesanan',
      value: `${formatNumber(totalOrdersCount)} Order`,
      subtitle: 'Rata-rata 26 pesanan/hari',
      change: '+11,2%',
      isPositive: true,
      icon: ShoppingCart,
      gradient: 'linear-gradient(135deg, #4f46e5 0%, #6d28d9 55%, #9333ea 100%)',
      shadow: '0 14px 28px -12px rgba(109, 40, 217, 0.45)',
    },
    {
      title: 'Rata-rata Order (AOV)',
      value: formatRupiah(avgOrderValue),
      subtitle: 'Nilai keranjang rata-rata',
      change: '+4,5%',
      isPositive: true,
      icon: TrendingUp,
      gradient: 'linear-gradient(135deg, #059669 0%, #0d9488 60%, #0891b2 100%)',
      shadow: '0 14px 28px -12px rgba(5, 150, 105, 0.45)',
    },
    {
      title: 'Pencapaian Target',
      value: formatPercent(targetPct, 1),
      subtitle: `${monthlyTarget.daysRemaining} hari menuju tutup buku`,
      change: targetPct >= 70 ? 'On Track' : 'Butuh Dorongan',
      isPositive: targetPct >= 70,
      icon: Target,
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 60%, #e11d48 100%)',
      shadow: '0 14px 28px -12px rgba(234, 88, 12, 0.45)',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, idx) => {
        const Icon = kpi.icon;
        return (
          <div
            key={idx}
            onMouseMove={handlePointerMove}
            className="pointer-card rounded-2xl p-4 text-white border border-white/20 transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 anim-fade-in"
            style={{
              animationDelay: `${idx * 60}ms`,
              background: kpi.gradient,
              boxShadow: `${kpi.shadow}, inset 0 1px 0 rgba(255, 255, 255, 0.28)`,
              ['--pointer-glow' as string]: 'rgba(255, 255, 255, 0.22)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium tracking-tight truncate text-white/90">
                {kpi.title}
              </span>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-white/20 border border-white/25 backdrop-blur-xs">
                <Icon className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="mt-3">
              <div className="text-xl sm:text-[22px] font-bold font-mono tracking-tight tabular-nums leading-tight text-white drop-shadow-xs">
                {kpi.value}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-[11px] truncate font-medium text-white/80">
                  {kpi.subtitle}
                </span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-full shrink-0 bg-white/20 border border-white/25 text-white backdrop-blur-xs">
                  {kpi.isPositive ? (
                    <ArrowUpRight className="w-3 h-3 text-white" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3 text-white" />
                  )}
                  {kpi.change}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
