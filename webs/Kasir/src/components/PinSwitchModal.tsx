import { useEffect, useState } from 'react';
import { Delete, ShieldCheck, X } from 'lucide-react';
import type { Employee } from '../types';

interface PinSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  activeEmployeeId: string;
  onSelectEmployee: (employee: Employee) => void;
}

export function PinSwitchModal({
  isOpen,
  onClose,
  employees,
  activeEmployeeId,
  onSelectEmployee,
}: PinSwitchModalProps) {
  const activeList = employees.filter((e) => e.active);
  const [selectedId, setSelectedId] = useState<string>(activeEmployeeId);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedId(activeEmployeeId);
      setPin('');
      setError('');
    }
  }, [isOpen, activeEmployeeId]);

  if (!isOpen) return null;

  const selected = activeList.find((e) => e.id === selectedId) ?? activeList[0];

  const handleDigit = (d: string) => {
    if (pin.length >= 4) return;
    setError('');
    const next = pin + d;
    setPin(next);
    if (next.length === 4 && selected) {
      if (next === selected.pin) {
        onSelectEmployee(selected);
        onClose();
      } else {
        setError('PIN salah. Silakan periksa kembali.');
        setTimeout(() => setPin(''), 250);
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin((p) => p.slice(0, -1));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-switch-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            <h2 id="pin-switch-title" className="text-base font-semibold text-slate-900">
              Ganti Karyawan Aktif
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog ganti karyawan"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <label htmlFor="select-employee" className="mb-1.5 block text-xs font-medium text-slate-600">
              Pilih nama karyawan
            </label>
            <select
              id="select-employee"
              value={selected?.id ?? ''}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setPin('');
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            >
              {activeList.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} — {emp.role} ({emp.shift})
                </option>
              ))}
            </select>
          </div>

          <div className="text-center">
            <p className="text-xs text-slate-500">Masukkan 4 digit PIN untuk masuk sebagai {selected?.name}</p>
            <div className="mt-3 flex justify-center gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`flex h-12 w-12 items-center justify-center rounded-lg border font-mono text-xl font-bold transition-colors ${
                    pin.length > idx
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  {pin.length > idx ? '•' : ''}
                </div>
              ))}
            </div>
            {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
            {selected && (
              <p className="mt-2 text-[11px] text-slate-400">
                Petunjuk demo: PIN {selected.name} adalah <span className="font-mono font-semibold text-slate-600">{selected.pin}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-12 rounded-lg border border-slate-200 bg-white font-mono text-lg font-semibold text-slate-900 transition-colors hover:bg-slate-50 active:bg-slate-100"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError('');
              }}
              className="h-12 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Ulang
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-12 rounded-lg border border-slate-200 bg-white font-mono text-lg font-semibold text-slate-900 transition-colors hover:bg-slate-50 active:bg-slate-100"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Hapus digit PIN"
              className="flex h-12 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
