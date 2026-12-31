import { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Building2,
  Check,
  Copy,
  CreditCard,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';
import type {
  EWalletProvider,
  PaymentMethod,
  StoreSettings,
} from '../types';
import {
  buildQrisPayload,
  calculateChange,
  formatRupiah,
  getQuickCashSuggestions,
} from '../utils/posLogic';
import { QrCodeVisual } from './QrCodeVisual';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  grandTotal: number;
  itemCount: number;
  invoicePreview: string;
  settings: StoreSettings;
  onConfirmPayment: (payload: {
    method: PaymentMethod;
    provider?: string;
    reference?: string;
    amountPaid: number;
    change: number;
    autoPrint: boolean;
  }) => void;
}

const EWALLETS: EWalletProvider[] = ['GoPay', 'OVO', 'DANA', 'ShopeePay'];

const METHOD_TABS: Array<{ id: PaymentMethod; label: string; icon: typeof Banknote }> = [
  { id: 'TUNAI', label: 'Tunai', icon: Banknote },
  { id: 'QRIS', label: 'QRIS', icon: QrCode },
  { id: 'EWALLET', label: 'E-Wallet', icon: Smartphone },
  { id: 'TRANSFER', label: 'Transfer', icon: Building2 },
  { id: 'DEBIT', label: 'Debit', icon: CreditCard },
];

export function PaymentModal({
  isOpen,
  onClose,
  grandTotal,
  itemCount,
  invoicePreview,
  settings,
  onConfirmPayment,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('TUNAI');
  const [cashInput, setCashInput] = useState<string>('');
  const [selectedWallet, setSelectedWallet] = useState<EWalletProvider>('GoPay');
  const [walletRef, setWalletRef] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [debitApproval, setDebitApproval] = useState('');
  const [autoPrint, setAutoPrint] = useState(settings.autoPrintReceipt);
  const [qrisSecondsLeft, setQrisSecondsLeft] = useState(300);
  const [copiedAccount, setCopiedAccount] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMethod('TUNAI');
      setCashInput(String(grandTotal));
      setWalletRef('');
      setTransferRef('');
      setDebitApproval('');
      setAutoPrint(settings.autoPrintReceipt);
      setQrisSecondsLeft(300);
      setCopiedAccount(false);
    }
  }, [isOpen, grandTotal, settings.autoPrintReceipt]);

  useEffect(() => {
    if (!isOpen || method !== 'QRIS') return;
    const timer = window.setInterval(() => {
      setQrisSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, method]);

  const cashValue = Number(cashInput.replace(/[^\d]/g, '')) || 0;
  const changeInfo = useMemo(
    () => calculateChange(grandTotal, cashValue),
    [grandTotal, cashValue]
  );
  const quickAmounts = useMemo(
    () => getQuickCashSuggestions(grandTotal),
    [grandTotal]
  );
  const qrisPayload = useMemo(
    () =>
      buildQrisPayload(
        settings.qrisMerchantName,
        settings.qrisNmid,
        grandTotal,
        invoicePreview
      ),
    [settings.qrisMerchantName, settings.qrisNmid, grandTotal, invoicePreview]
  );

  if (!isOpen) return null;

  const countdownLabel = `${String(Math.floor(qrisSecondsLeft / 60)).padStart(2, '0')}:${String(
    qrisSecondsLeft % 60
  ).padStart(2, '0')}`;

  const canConfirm = method === 'TUNAI' ? changeInfo.isSufficient : method === 'QRIS' ? qrisSecondsLeft > 0 : true;

  const handleCopyAccount = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(settings.bankAccount.replace(/[^\d]/g, ''));
    }
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 1800);
  };

  const handleSubmit = () => {
    if (!canConfirm) return;
    if (method === 'TUNAI') {
      onConfirmPayment({
        method: 'TUNAI',
        amountPaid: cashValue,
        change: changeInfo.change,
        autoPrint,
      });
      return;
    }
    if (method === 'QRIS') {
      onConfirmPayment({
        method: 'QRIS',
        provider: 'QRIS Dinamis',
        reference: `QR-${invoicePreview.slice(-4)}`,
        amountPaid: grandTotal,
        change: 0,
        autoPrint,
      });
      return;
    }
    if (method === 'EWALLET') {
      onConfirmPayment({
        method: 'EWALLET',
        provider: selectedWallet,
        reference: walletRef.trim() || undefined,
        amountPaid: grandTotal,
        change: 0,
        autoPrint,
      });
      return;
    }
    if (method === 'TRANSFER') {
      onConfirmPayment({
        method: 'TRANSFER',
        provider: `Transfer ${settings.bankName}`,
        reference: transferRef.trim() || undefined,
        amountPaid: grandTotal,
        change: 0,
        autoPrint,
      });
      return;
    }
    onConfirmPayment({
      method: 'DEBIT',
      provider: 'Mesin EDC Debit',
      reference: debitApproval.trim() || undefined,
      amountPaid: grandTotal,
      change: 0,
      autoPrint,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="payment-modal-title" className="text-lg font-semibold text-slate-900">
              Pembayaran Transaksi
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {invoicePreview} · {itemCount} item
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog pembayaran"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {/* Total Summary */}
          <div className="flex items-baseline justify-between border-b border-slate-200 pb-4">
            <span className="text-sm font-medium text-slate-600">Total Tagihan</span>
            <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatRupiah(grandTotal)}
            </span>
          </div>

          {/* Payment Method Segmented Selector */}
          <div className="grid grid-cols-5 gap-1.5 rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Metode pembayaran">
            {METHOD_TABS.map(({ id, label, icon: Icon }) => {
              const active = method === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMethod(id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-md px-2 py-2.5 text-xs font-medium transition-colors sm:flex-row sm:gap-1.5 ${
                    active
                      ? 'bg-white text-emerald-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Method Details */}
          {method === 'TUNAI' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="cash-paid-input" className="mb-1.5 block text-xs font-medium text-slate-600">
                  Uang Diterima (Rp)
                </label>
                <input
                  id="cash-paid-input"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 font-mono text-xl font-semibold text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {quickAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashInput(String(amt))}
                    className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      cashValue === amt
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {amt === grandTotal ? 'Uang Pas' : formatRupiah(amt)}
                  </button>
                ))}
              </div>

              <div
                className={`flex items-center justify-between rounded-lg px-4 py-3 ${
                  changeInfo.isSufficient
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'bg-red-50 text-red-900'
                }`}
              >
                <span className="text-sm font-medium">
                  {changeInfo.isSufficient ? 'Kembalian' : 'Kurang Bayar'}
                </span>
                <span className="font-mono text-xl font-bold tabular-nums">
                  {formatRupiah(
                    changeInfo.isSufficient ? changeInfo.change : changeInfo.shortfall
                  )}
                </span>
              </div>
            </div>
          )}

          {method === 'QRIS' && (
            <div className="flex flex-col items-center gap-4 py-1 text-center sm:flex-row sm:items-start sm:text-left">
              <div className="shrink-0">
                <QrCodeVisual payload={qrisPayload} size={184} />
              </div>
              <div className="flex-1 space-y-2.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{settings.qrisMerchantName}</p>
                  <p className="font-mono text-xs text-slate-500">NMID: {settings.qrisNmid}</p>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Minta pelanggan memindai kode QRIS menggunakan aplikasi mobile banking atau e-wallet (GoPay, OVO, DANA, ShopeePay, BCA Mobile, dll).
                </p>
                <div className="flex items-center justify-center gap-3 text-xs sm:justify-start">
                  <span className="text-slate-500">Berlaku selama</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {countdownLabel}
                  </span>
                  {qrisSecondsLeft === 0 && (
                    <button
                      type="button"
                      onClick={() => setQrisSecondsLeft(300)}
                      className="font-medium text-emerald-700 underline"
                    >
                      Buat Ulang
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-amber-700">
                  Catatan: Verifikasi pembayaran dilakukan secara manual setelah notifikasi masuk pada aplikasi merchant.
                </p>
              </div>
            </div>
          )}

          {method === 'EWALLET' && (
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-slate-600">Pilih Dompet Digital</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {EWALLETS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSelectedWallet(w)}
                      className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                        selectedWallet === w
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="ewallet-ref" className="mb-1.5 block text-xs font-medium text-slate-600">
                  No. HP Pelanggan / Referensi (Opsional)
                </label>
                <input
                  id="ewallet-ref"
                  type="text"
                  value={walletRef}
                  onChange={(e) => setWalletRef(e.target.value)}
                  placeholder="Contoh: 0812xxxx atau ID transaksi"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
            </div>
          )}

          {method === 'TRANSFER' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-4">
                <div>
                  <p className="text-xs text-slate-500">Rekening Toko · {settings.bankName}</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {settings.bankAccount}
                  </p>
                  <p className="text-xs text-slate-600">a.n. {settings.bankHolder}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedAccount ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedAccount ? 'Tersalin' : 'Salin'}
                </button>
              </div>
              <div>
                <label htmlFor="transfer-ref" className="mb-1.5 block text-xs font-medium text-slate-600">
                  Nama Pengirim / No. Referensi (Opsional)
                </label>
                <input
                  id="transfer-ref"
                  type="text"
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                  placeholder="Contoh: Transfer a.n. Budi"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
            </div>
          )}

          {method === 'DEBIT' && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-slate-600">
                Gesek atau tempel kartu debit/kredit pelanggan pada mesin EDC dengan nominal{' '}
                <strong className="font-mono text-slate-900">{formatRupiah(grandTotal)}</strong>, lalu catat kode persetujuan jika diperlukan.
              </p>
              <div>
                <label htmlFor="debit-ref" className="mb-1.5 block text-xs font-medium text-slate-600">
                  Kode Approval / 4 Digit Terakhir Kartu (Opsional)
                </label>
                <input
                  id="debit-ref"
                  type="text"
                  value={debitApproval}
                  onChange={(e) => setDebitApproval(e.target.value)}
                  placeholder="Contoh: APV-4821 / *9921"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
            </div>
          )}

          {/* Auto-print toggle */}
          <label className="flex cursor-pointer items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-700">
            <span>Cetak struk otomatis setelah pembayaran selesai</span>
            <input
              type="checkbox"
              checked={autoPrint}
              onChange={(e) => setAutoPrint(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
            />
          </label>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canConfirm}
            className="rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {method === 'TUNAI'
              ? 'Selesaikan Pembayaran'
              : `Konfirmasi ${METHOD_TABS.find((m) => m.id === method)?.label}`}
          </button>
        </div>
      </div>
    </div>
  );
}
