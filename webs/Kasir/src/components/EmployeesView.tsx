import { useMemo, useState } from 'react';
import { Edit3, Plus, UserCheck, X } from 'lucide-react';
import type { Employee, EmployeeRole, Transaction } from '../types';
import {
  formatRupiah,
  toLocalDateKey,
  validateEmployeeInput,
} from '../utils/posLogic';

interface EmployeesViewProps {
  employees: Employee[];
  transactions: Transaction[];
  activeEmployeeId: string;
  onSaveEmployee: (employee: Employee, isNew: boolean) => void;
  onToggleActive: (employeeId: string) => void;
  onRequestSwitch: () => void;
}

const EMPTY_EMP = {
  name: '',
  role: 'Kasir' as EmployeeRole,
  pin: '',
  phone: '',
  shift: 'Pagi (07:00-15:00)' as Employee['shift'],
};

const ROLE_NOTES: Record<EmployeeRole, string> = {
  Pemilik: 'Akses penuh kasir, inventaris, laporan, karyawan, dan pengaturan.',
  Kasir: 'Fokus transaksi kasir, cetak struk, dan melihat laporan harian.',
  Gudang: 'Mengelola stok masuk, stok opname, dan cetak label barcode.',
};

export function EmployeesView({
  employees,
  transactions,
  activeEmployeeId,
  onSaveEmployee,
  onToggleActive,
  onRequestSwitch,
}: EmployeesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState(EMPTY_EMP);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const todayKey = toLocalDateKey(new Date().toISOString());

  const statsByEmp = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const tx of transactions) {
      if (tx.status !== 'SELESAI') continue;
      if (toLocalDateKey(tx.createdAt) !== todayKey) continue;
      const prev = map.get(tx.cashierId) ?? { count: 0, total: 0 };
      prev.count += 1;
      prev.total += tx.total;
      map.set(tx.cashierId, prev);
    }
    return map;
  }, [transactions, todayKey]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_EMP);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({
      name: emp.name,
      role: emp.role,
      pin: emp.pin,
      phone: emp.phone,
      shift: emp.shift,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateEmployeeInput(form, employees, editing?.id);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const saved: Employee = {
      id: editing?.id ?? `emp-${Date.now()}`,
      name: form.name.trim(),
      role: form.role,
      pin: form.pin.trim(),
      phone: form.phone.trim(),
      shift: form.shift,
      active: editing?.active ?? true,
      joinedAt: editing?.joinedAt ?? todayKey,
    };
    onSaveEmployee(saved, !editing);
    setModalOpen(false);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Manajemen Karyawan & Shift</h2>
          <p className="text-xs text-slate-500">
            Kelola akun kasir, peran akses, jadwal shift, dan performa penjualan harian.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRequestSwitch}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <UserCheck className="h-4 w-4" />
            Ganti Kasir (PIN)
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            Tambah Karyawan
          </button>
        </div>
      </div>

      {/* Role Legend */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {(['Pemilik', 'Kasir', 'Gudang'] as EmployeeRole[]).map((role) => (
          <div key={role} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-semibold text-slate-900">{role}</p>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {employees.filter((e) => e.role === role && e.active).length} aktif
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{ROLE_NOTES[role]}</p>
          </div>
        ))}
      </div>

      {/* Employee Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Karyawan</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">No. Telepon</th>
                <th className="px-4 py-3 text-right">Penjualan Hari Ini</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => {
                const isCurrent = emp.id === activeEmployeeId;
                const stat = statsByEmp.get(emp.id) ?? { count: 0, total: 0 };
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">
                        {emp.name}
                        {isCurrent && (
                          <span className="ml-2 text-[11px] font-medium text-emerald-700">
                            {' · Sedang Bertugas'}
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        PIN: •••• · Gabung {emp.joinedAt}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{emp.role}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{emp.shift}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{emp.phone}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {formatRupiah(stat.total)}
                      </p>
                      <p className="text-[11px] text-slate-500">{stat.count} transaksi</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      <span className={emp.active ? 'text-emerald-700' : 'text-slate-400'}>
                        {emp.active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          aria-label={`Edit karyawan ${emp.name}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => onToggleActive(emp.id)}
                            className="whitespace-nowrap rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            {emp.active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="employee-form-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="employee-form-title" className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Karyawan' : 'Tambah Karyawan Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form karyawan"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <label htmlFor="emp-name" className="mb-1 block text-xs font-medium text-slate-600">
                  Nama Lengkap
                </label>
                <input
                  id="emp-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Adi Saputra"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="emp-role" className="mb-1 block text-xs font-medium text-slate-600">
                    Peran
                  </label>
                  <select
                    id="emp-role"
                    value={form.role}
                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as EmployeeRole }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  >
                    <option value="Pemilik">Pemilik</option>
                    <option value="Kasir">Kasir</option>
                    <option value="Gudang">Gudang</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="emp-pin" className="mb-1 block text-xs font-medium text-slate-600">
                    PIN (4 Digit)
                  </label>
                  <input
                    id="emp-pin"
                    type="text"
                    maxLength={4}
                    inputMode="numeric"
                    value={form.pin}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))
                    }
                    placeholder="5678"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                  {errors.pin && <p className="mt-1 text-xs text-red-600">{errors.pin}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="emp-shift" className="mb-1 block text-xs font-medium text-slate-600">
                  Jadwal Shift
                </label>
                <select
                  id="emp-shift"
                  value={form.shift}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, shift: e.target.value as Employee['shift'] }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="Pagi (07:00-15:00)">Pagi (07:00-15:00)</option>
                  <option value="Sore (15:00-23:00)">Sore (15:00-23:00)</option>
                  <option value="Fleksibel">Fleksibel</option>
                </select>
              </div>

              <div>
                <label htmlFor="emp-phone" className="mb-1 block text-xs font-medium text-slate-600">
                  No. Telepon
                </label>
                <input
                  id="emp-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="0812xxxxxxxx"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  Simpan Karyawan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
