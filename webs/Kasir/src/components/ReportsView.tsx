import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Ban, Download, Receipt } from 'lucide-react';
import type { PaymentMethod, Transaction } from '../types';
import { PAYMENT_METHOD_LABELS } from '../types';
import {
  buildDailyReport,
  exportTransactionsToCsv,
  formatCompactNumber,
  formatRupiah,
  toLocalDateKey,
} from '../utils/posLogic';

interface ReportsViewProps {
  transactions: Transaction[];
  onViewReceipt: (tx: Transaction) => void;
  onVoidTransaction: (txId: string) => void;
}

const PAYMENT_COLORS: Record<PaymentMethod, string> = {
  TUNAI: '#047857',
  QRIS: '#0f766e',
  EWALLET: '#0284c7',
  TRANSFER: '#475569',
  DEBIT: '#d97706',
};

const PAYMENT_SHORT_LABELS: Record<PaymentMethod, string> = {
  TUNAI: 'Tunai',
  QRIS: 'QRIS',
  EWALLET: 'E-Wallet',
  TRANSFER: 'Transfer',
  DEBIT: 'Debit',
};

function shortenLabel(text: string, maxLen = 18): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function ReportsView({
  transactions,
  onViewReceipt,
  onVoidTransaction,
}: ReportsViewProps) {
  const todayKey = toLocalDateKey(new Date().toISOString());
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const report = useMemo(
    () => buildDailyReport(transactions, selectedDate),
    [transactions, selectedDate]
  );

  const paymentChartData = useMemo(
    () =>
      report.byPaymentMethod.map((entry) => ({
        method: entry.method,
        label: PAYMENT_SHORT_LABELS[entry.method],
        fullLabel: PAYMENT_METHOD_LABELS[entry.method],
        total: entry.total,
        count: entry.count,
        share: entry.share,
        fill: PAYMENT_COLORS[entry.method],
      })),
    [report.byPaymentMethod]
  );

  const topProductsChartData = useMemo(
    () =>
      report.topProducts.slice(0, 6).map((item) => ({
        ...item,
        shortName: shortenLabel(item.name, 17),
      })),
    [report.topProducts]
  );

  const cashierChartData = useMemo(
    () =>
      report.byCashier.map((c) => ({
        ...c,
        shortName: shortenLabel(c.cashierName, 14),
      })),
    [report.byCashier]
  );

  const handleExportCsv = () => {
    const csv = exportTransactionsToCsv(report.filteredTransactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-penjualan-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Laporan Penjualan Harian Real-Time
          </h2>
          <p className="text-xs text-slate-500">
            Diperbarui otomatis setiap transaksi selesai di kasir maupun tab lain.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Pilih tanggal laporan"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || todayKey)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={report.filteredTransactions.length === 0}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Omzet</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatRupiah(report.revenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {report.itemsSold} item terjual
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Estimasi Laba Kotor</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatRupiah(report.profit)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Margin {report.revenue > 0 ? Math.round((report.profit / report.revenue) * 100) : 0}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Transaksi Selesai</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.transactionCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {report.cancelledCount} dibatalkan
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Rata-rata Keranjang</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatRupiah(report.averageBasket)}
          </p>
          <p className="mt-1 text-xs text-slate-500">per transaksi</p>
        </div>
      </div>

      {/* Row 1: Hourly Sales Bar Chart + Payment Method Bar Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Arus Penjualan Per Jam</h3>
              <p className="text-xs text-slate-500">
                Perbandingan omzet dan estimasi laba kotor tiap jam
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-700" aria-hidden="true" />
                Omzet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" aria-hidden="true" />
                Laba Kotor
              </span>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.hourlySeries}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                barGap={2}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  interval={1}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatRupiah(Number(value)),
                    name === 'revenue' ? 'Omzet' : 'Laba Kotor',
                  ]}
                  labelFormatter={(label) => `Pukul ${label}`}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="profit" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Metode Pembayaran</h3>
            <p className="text-xs text-slate-500">Perbandingan omzet tiap kanal bayar</p>
          </div>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, item: { payload?: { count?: number; share?: number } }) => [
                    `${formatRupiah(Number(value))} (${item.payload?.count ?? 0}x · ${item.payload?.share ?? 0}%)`,
                    'Omzet',
                  ]}
                  labelFormatter={(_label, payload) =>
                    payload?.[0]?.payload?.fullLabel ?? String(_label)
                  }
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={36}>
                  {paymentChartData.map((entry) => (
                    <Cell key={entry.method} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
            {report.byPaymentMethod.map((entry) => (
              <div
                key={entry.method}
                className="flex items-center justify-between py-1.5 text-xs"
              >
                <span className="flex items-center gap-2 text-slate-700">
                  <span
                    className="h-2 w-2 rounded-sm"
                    style={{ backgroundColor: PAYMENT_COLORS[entry.method] }}
                    aria-hidden="true"
                  />
                  {PAYMENT_METHOD_LABELS[entry.method]}
                  <span className="text-slate-400">({entry.count}x)</span>
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatRupiah(entry.total)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Top Products Bar Chart + Cashier Performance Bar Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Produk Terlaris</h3>
              <p className="text-xs text-slate-500">Top 6 produk berdasarkan omzet & laba kotor</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-700" aria-hidden="true" />
                Omzet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" aria-hidden="true" />
                Laba
              </span>
            </div>
          </div>
          {report.topProducts.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Belum ada penjualan pada tanggal ini.
            </p>
          ) : (
            <>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topProductsChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                    barGap={2}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => formatCompactNumber(Number(v))}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: '#334155' }}
                      axisLine={false}
                      tickLine={false}
                      width={138}
                    />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        formatRupiah(Number(value)),
                        name === 'revenue' ? 'Omzet' : 'Laba Kotor',
                      ]}
                      labelFormatter={(_label, payload) => {
                        const p = payload?.[0]?.payload;
                        return p ? `${p.name} (${p.qty} ${p.unit})` : String(_label);
                      }}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#047857" radius={[0, 4, 4, 0]} maxBarSize={16} />
                    <Bar dataKey="profit" fill="#d97706" radius={[0, 4, 4, 0]} maxBarSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 overflow-x-auto border-t border-slate-100 pt-2">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="py-1.5 font-medium">Produk</th>
                      <th className="px-3 py-1.5 text-right font-medium">Qty</th>
                      <th className="py-1.5 text-right font-medium">Omzet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.topProducts.map((item) => (
                      <tr key={item.productId}>
                        <td className="py-2 font-medium text-slate-900">{item.name}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600 tabular-nums">
                          {item.qty} {item.unit}
                        </td>
                        <td className="py-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatRupiah(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Ringkasan Per Kasir</h3>
              <p className="text-xs text-slate-500">
                Perbandingan penjualan dan laba berdasarkan kasir bertugas
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-700" aria-hidden="true" />
                Penjualan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" aria-hidden="true" />
                Laba
              </span>
            </div>
          </div>
          {report.byCashier.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Belum ada aktivitas kasir pada tanggal ini.
            </p>
          ) : (
            <>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={cashierChartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    barGap={6}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: '#334155' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                      interval={0}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactNumber(Number(v))}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={54}
                    />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        formatRupiah(Number(value)),
                        name === 'revenue' ? 'Penjualan' : 'Laba Kotor',
                      ]}
                      labelFormatter={(_label, payload) => {
                        const c = payload?.[0]?.payload;
                        return c
                          ? `${c.cashierName} (${c.transactions} transaksi · ${c.items} item)`
                          : String(_label);
                      }}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="profit" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 overflow-x-auto border-t border-slate-100 pt-2">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="py-1.5 font-medium">Nama Kasir</th>
                      <th className="px-3 py-1.5 text-right font-medium">Transaksi</th>
                      <th className="px-3 py-1.5 text-right font-medium">Item</th>
                      <th className="py-1.5 text-right font-medium">Penjualan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.byCashier.map((c) => (
                      <tr key={c.cashierId}>
                        <td className="py-2 font-medium text-slate-900">{c.cashierName}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600 tabular-nums">
                          {c.transactions}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600 tabular-nums">
                          {c.items}
                        </td>
                        <td className="py-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatRupiah(c.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Transaction History Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Riwayat Transaksi ({report.filteredTransactions.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">No. Struk</th>
                <th className="px-4 py-3">Jam</th>
                <th className="px-4 py-3">Kasir</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                    Belum ada transaksi tercatat pada tanggal {selectedDate}.
                  </td>
                </tr>
              ) : (
                report.filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                      {tx.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                      {new Date(tx.createdAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{tx.cashierName}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                      {tx.paymentProvider && tx.paymentMethod !== 'QRIS'
                        ? ` · ${tx.paymentProvider}`
                        : ''}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(tx.total)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      <span
                        className={
                          tx.status === 'SELESAI' ? 'text-emerald-700' : 'text-red-600'
                        }
                      >
                        {tx.status === 'SELESAI' ? 'Selesai' : 'Dibatalkan'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(tx)}
                          aria-label={`Lihat struk ${tx.invoiceNumber}`}
                          title="Cetak Ulang Struk"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                        >
                          <Receipt className="h-4 w-4" />
                        </button>
                        {tx.status === 'SELESAI' && (
                          <button
                            type="button"
                            onClick={() => onVoidTransaction(tx.id)}
                            aria-label={`Batalkan transaksi ${tx.invoiceNumber}`}
                            title="Batalkan & Kembalikan Stok"
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Ban className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
