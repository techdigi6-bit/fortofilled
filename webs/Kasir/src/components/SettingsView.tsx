import { useEffect, useState } from 'react';
import { Download, RotateCcw, Save } from 'lucide-react';
import type { PosDatabase, StoreSettings } from '../types';

interface SettingsViewProps {
  settings: StoreSettings;
  database: PosDatabase;
  onSaveSettings: (next: StoreSettings) => void;
  onResetDemo: () => void;
}

export function SettingsView({
  settings,
  database,
  onSaveSettings,
  onResetDemo,
}: SettingsViewProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...form,
      taxRate: Math.max(0, Math.min(100, Number(form.taxRate) || 0)),
    });
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(database, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `warungkita-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Pengaturan Toko & Struk</h2>
          <p className="text-xs text-slate-500">
            Atur identitas toko, format cetak struk otomatis, QRIS merchant, dan cadangan data lokal.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="space-y-4">
            <h3 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
              Identitas Toko
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-store-name" className="mb-1 block text-xs font-medium text-slate-600">
                  Nama Toko
                </label>
                <input
                  id="set-store-name"
                  type="text"
                  required
                  value={form.storeName}
                  onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-phone" className="mb-1 block text-xs font-medium text-slate-600">
                  Nomor Telepon / WhatsApp
                </label>
                <input
                  id="set-phone"
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="set-address" className="mb-1 block text-xs font-medium text-slate-600">
                Alamat Toko
              </label>
              <input
                id="set-address"
                type="text"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
              Cetak Struk & Pajak
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-paper" className="mb-1 block text-xs font-medium text-slate-600">
                  Lebar Kertas Printer Thermal
                </label>
                <select
                  id="set-paper"
                  value={form.paperWidth}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, paperWidth: e.target.value as '58mm' | '80mm' }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="58mm">58mm (Thermal Standar Mini)</option>
                  <option value="80mm">80mm (Thermal Lebar)</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-tax" className="mb-1 block text-xs font-medium text-slate-600">
                  PPN / Pajak Penjualan (%)
                </label>
                <input
                  id="set-tax"
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={form.taxRate}
                  onChange={(e) => setForm((f) => ({ ...f, taxRate: Number(e.target.value) || 0 }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="set-footer" className="mb-1 block text-xs font-medium text-slate-600">
                Pesan Bawah Struk
              </label>
              <textarea
                id="set-footer"
                rows={2}
                value={form.receiptFooter}
                onChange={(e) => setForm((f) => ({ ...f, receiptFooter: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.autoPrintReceipt}
                onChange={(e) => setForm((f) => ({ ...f, autoPrintReceipt: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
              />
              Aktifkan cetak struk otomatis secara bawaan saat pembayaran selesai
            </label>
          </div>

          <div className="space-y-4">
            <h3 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
              Pembayaran Digital (QRIS & Transfer)
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-qris-name" className="mb-1 block text-xs font-medium text-slate-600">
                  Nama Merchant QRIS
                </label>
                <input
                  id="set-qris-name"
                  type="text"
                  value={form.qrisMerchantName}
                  onChange={(e) => setForm((f) => ({ ...f, qrisMerchantName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-qris-nmid" className="mb-1 block text-xs font-medium text-slate-600">
                  NMID QRIS
                </label>
                <input
                  id="set-qris-nmid"
                  type="text"
                  value={form.qrisNmid}
                  onChange={(e) => setForm((f) => ({ ...f, qrisNmid: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-bank" className="mb-1 block text-xs font-medium text-slate-600">
                  Nama Bank Transfer
                </label>
                <input
                  id="set-bank"
                  type="text"
                  value={form.bankName}
                  onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-acc" className="mb-1 block text-xs font-medium text-slate-600">
                  Nomor Rekening
                </label>
                <input
                  id="set-acc"
                  type="text"
                  value={form.bankAccount}
                  onChange={(e) => setForm((f) => ({ ...f, bankAccount: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Save className="h-4 w-4" />
              Simpan Pengaturan
            </button>
          </div>
        </form>

        {/* Backup & Reset */}
        <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Cadangan Data Lokal</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Semua data tersimpan otomatis di perangkat ini dan sinkron antar tab browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Backup JSON
            </button>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Data Demo
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
