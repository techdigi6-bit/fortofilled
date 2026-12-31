import { useEffect, useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import type { StoreSettings, Transaction } from '../types';
import { PAYMENT_METHOD_LABELS } from '../types';
import { formatRupiah } from '../utils/posLogic';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  shouldAutoPrint: boolean;
  onClose: () => void;
}

export function ReceiptModal({
  transaction,
  settings,
  shouldAutoPrint,
  onClose,
}: ReceiptModalProps) {
  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>(settings.paperWidth);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPaperWidth(settings.paperWidth);
  }, [settings.paperWidth]);

  useEffect(() => {
    if (!transaction || !shouldAutoPrint) return;
    const timer = window.setTimeout(() => {
      try {
        window.print();
      } catch {
        // Print blocked in headless/sandbox environments
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [transaction, shouldAutoPrint]);

  if (!transaction) return null;

  const dateLabel = new Date(transaction.createdAt).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = () => {
    const lines = [
      settings.storeName.toUpperCase(),
      settings.address,
      `Telp: ${settings.phone}`,
      '--------------------------------',
      `No. Struk: ${transaction.invoiceNumber}`,
      `Waktu: ${dateLabel}`,
      `Kasir: ${transaction.cashierName}`,
      '--------------------------------',
      ...transaction.items.map(
        (i) => `${i.name}\n  ${i.quantity} ${i.unit} x ${formatRupiah(i.sellPrice)} = ${formatRupiah(i.subtotal)}`
      ),
      '--------------------------------',
      `Subtotal: ${formatRupiah(transaction.subtotal)}`,
      ...(transaction.discount > 0 ? [`Diskon: -${formatRupiah(transaction.discount)}`] : []),
      ...(transaction.taxAmount > 0 ? [`PPN (${transaction.taxRate}%): ${formatRupiah(transaction.taxAmount)}`] : []),
      `TOTAL: ${formatRupiah(transaction.total)}`,
      `Bayar (${PAYMENT_METHOD_LABELS[transaction.paymentMethod]}): ${formatRupiah(transaction.amountPaid)}`,
      ...(transaction.paymentMethod === 'TUNAI' ? [`Kembalian: ${formatRupiah(transaction.change)}`] : []),
      '--------------------------------',
      settings.receiptFooter,
    ].join('\n');
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(lines);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="receipt-modal-title" className="text-base font-semibold text-slate-900">
              Struk Transaksi
            </h2>
            <p className="text-xs text-slate-500">
              {transaction.status === 'DIBATALKAN' ? 'Transaksi dibatalkan' : 'Siap dicetak untuk printer thermal'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-md bg-slate-100 p-0.5 text-xs">
              {(['58mm', '80mm'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setPaperWidth(w)}
                  className={`rounded px-2.5 py-1 font-mono font-medium transition-colors ${
                    paperWidth === w ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau struk"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Receipt Paper Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-6 flex justify-center">
          <div
            id="printable-receipt"
            className={`w-full bg-white p-5 font-mono text-[12px] leading-relaxed text-slate-900 shadow-sm ${
              paperWidth === '58mm' ? 'max-w-[270px]' : 'max-w-[360px]'
            }`}
          >
            <div className="text-center">
              <p className="text-sm font-bold tracking-tight uppercase">{settings.storeName}</p>
              <p className="mt-0.5 text-[11px] text-slate-700">{settings.address}</p>
              <p className="text-[11px] text-slate-700">Telp: {settings.phone}</p>
            </div>

            <div className="my-3 border-t border-dashed border-slate-400" />

            <div className="space-y-0.5 text-[11px]">
              <div className="flex justify-between gap-2">
                <span>No. Struk</span>
                <span className="font-semibold">{transaction.invoiceNumber}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Waktu</span>
                <span>{dateLabel}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Kasir</span>
                <span>{transaction.cashierName}</span>
              </div>
            </div>

            <div className="my-3 border-t border-dashed border-slate-400" />

            <div className="space-y-2">
              {transaction.items.map((item) => (
                <div key={`${item.productId}-${item.barcode}`}>
                  <p className="font-medium leading-tight">{item.name}</p>
                  <div className="flex justify-between text-[11px] text-slate-700 tabular-nums">
                    <span>
                      {item.quantity} {item.unit} x {formatRupiah(item.sellPrice)}
                    </span>
                    <span className="font-medium text-slate-900">{formatRupiah(item.subtotal)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="my-3 border-t border-dashed border-slate-400" />

            <div className="space-y-1 text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatRupiah(transaction.subtotal)}</span>
              </div>
              {transaction.discount > 0 && (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span>-{formatRupiah(transaction.discount)}</span>
                </div>
              )}
              {transaction.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span>PPN ({transaction.taxRate}%)</span>
                  <span>{formatRupiah(transaction.taxAmount)}</span>
                </div>
              )}
              <div className="mt-1 flex justify-between border-t border-slate-900 pt-1 text-sm font-bold">
                <span>TOTAL</span>
                <span>{formatRupiah(transaction.total)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span>
                  {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
                  {transaction.paymentProvider ? ` (${transaction.paymentProvider})` : ''}
                </span>
                <span>{formatRupiah(transaction.amountPaid)}</span>
              </div>
              {transaction.paymentMethod === 'TUNAI' && (
                <div className="flex justify-between font-semibold">
                  <span>Kembalian</span>
                  <span>{formatRupiah(transaction.change)}</span>
                </div>
              )}
              {transaction.paymentRef && (
                <div className="flex justify-between text-[10px] text-slate-600">
                  <span>Ref</span>
                  <span>{transaction.paymentRef}</span>
                </div>
              )}
            </div>

            {transaction.status === 'DIBATALKAN' && (
              <div className="mt-3 border border-red-600 py-1 text-center text-xs font-bold text-red-700">
                TRANSAKSI DIBATALKAN
              </div>
            )}

            <div className="my-3 border-t border-dashed border-slate-400" />

            <p className="text-center text-[10px] leading-snug text-slate-600">
              {settings.receiptFooter}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-4">
          <button
            type="button"
            onClick={handleCopyText}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Tersalin' : 'Salin Teks'}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Selesai
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Printer className="h-4 w-4" />
              Cetak Struk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
