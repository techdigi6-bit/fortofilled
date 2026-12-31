import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Barcode,
  Edit3,
  History,
  ImagePlus,
  Package,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Product,
  ProductCategory,
  StockMovement,
  StockMovementType,
} from '../types';
import { ALL_CATEGORIES } from '../types';
import {
  formatRupiah,
  getStockStatus,
  validateProductInput,
} from '../utils/posLogic';
import { BarcodeVisual } from './BarcodeVisual';
import { ProductThumbnail } from './ProductThumbnail';

interface InventoryViewProps {
  products: Product[];
  stockMovements: StockMovement[];
  activeEmployeeName: string;
  onSaveProduct: (product: Product, isNew: boolean) => void;
  onDeleteProduct: (productId: string) => void;
  onAdjustStock: (payload: {
    productId: string;
    type: StockMovementType;
    qtyValue: number;
    note: string;
  }) => void;
}

const EMPTY_FORM = {
  barcode: '',
  name: '',
  category: 'Sembako' as ProductCategory,
  unit: 'pcs',
  costPrice: '',
  sellPrice: '',
  stock: '',
  minStock: '5',
  imageUrl: '',
};

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const maxSide = 400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#f4f5f6';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function InventoryView({
  products,
  stockMovements,
  onSaveProduct,
  onDeleteProduct,
  onAdjustStock,
}: InventoryViewProps) {
  const [activeTab, setActiveTab] = useState<'produk' | 'riwayat'>('produk');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ProductCategory>('Semua');
  const [stockFilter, setStockFilter] = useState<'SEMUA' | 'MENIPIS' | 'HABIS'>('SEMUA');

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Stock adjustment modal
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustType, setAdjustType] = useState<Exclude<StockMovementType, 'PENJUALAN'>>('MASUK');
  const [adjustQty, setAdjustQty] = useState('10');
  const [adjustNote, setAdjustNote] = useState('');

  // Barcode print modal
  const [labelTarget, setLabelTarget] = useState<Product | null>(null);
  const [labelCount, setLabelCount] = useState(8);

  const summary = useMemo(() => {
    const low = products.filter((p) => getStockStatus(p) === 'MENIPIS').length;
    const out = products.filter((p) => getStockStatus(p) === 'HABIS').length;
    const assetValue = products.reduce((sum, p) => sum + p.costPrice * p.stock, 0);
    return { total: products.length, low, out, assetValue };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'Semua' && p.category !== categoryFilter) return false;
      const status = getStockStatus(p);
      if (stockFilter === 'MENIPIS' && status !== 'MENIPIS') return false;
      if (stockFilter === 'HABIS' && status !== 'HABIS') return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      barcode: product.barcode,
      name: product.name,
      category: product.category,
      unit: product.unit,
      costPrice: String(product.costPrice),
      sellPrice: String(product.sellPrice),
      stock: String(product.stock),
      minStock: String(product.minStock),
      imageUrl: product.imageUrl ?? '',
    });
    setFormErrors({});
    setProductModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormErrors((prev) => ({ ...prev, imageUrl: 'Ukuran foto maksimal 5 MB.' }));
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      setForm((f) => ({ ...f, imageUrl: dataUrl }));
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next.imageUrl;
        return next;
      });
    } catch {
      setFormErrors((prev) => ({ ...prev, imageUrl: 'Format gambar tidak didukung.' }));
    }
  };

  const generateBarcodeNumber = () => {
    const base = '899' + String(Date.now()).slice(-9);
    const digits = base.split('').map(Number);
    const sum = digits.reduce((acc, d, idx) => acc + d * (idx % 2 === 0 ? 1 : 3), 0);
    const check = (10 - (sum % 10)) % 10;
    setForm((f) => ({ ...f, barcode: `${base}${check}` }));
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = {
      barcode: form.barcode,
      name: form.name,
      category: form.category,
      unit: form.unit,
      costPrice: Number(form.costPrice),
      sellPrice: Number(form.sellPrice),
      stock: Number(form.stock),
      minStock: Number(form.minStock),
    };
    const errors = validateProductInput(parsed, products, editingProduct?.id);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    const now = new Date().toISOString();
    const saved: Product = {
      id: editingProduct?.id ?? `prd-${Date.now()}`,
      barcode: parsed.barcode.trim(),
      name: parsed.name.trim(),
      category: parsed.category,
      unit: parsed.unit.trim(),
      costPrice: Math.round(parsed.costPrice),
      sellPrice: Math.round(parsed.sellPrice),
      stock: parsed.stock,
      minStock: parsed.minStock,
      imageUrl: form.imageUrl.trim() || undefined,
      updatedAt: now,
    };
    onSaveProduct(saved, !editingProduct);
    setProductModalOpen(false);
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const qty = Math.floor(Number(adjustQty));
    if (!Number.isFinite(qty) || qty < 0) return;
    if ((adjustType === 'MASUK' || adjustType === 'KELUAR') && qty === 0) return;
    onAdjustStock({
      productId: adjustTarget.id,
      type: adjustType,
      qtyValue: qty,
      note: adjustNote.trim() || `${adjustType === 'MASUK' ? 'Restok barang' : adjustType === 'KELUAR' ? 'Pengurangan stok' : 'Penyesuaian opname'}`,
    });
    setAdjustTarget(null);
    setAdjustNote('');
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Jenis Produk</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Nilai Modal Persediaan</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatRupiah(summary.assetValue)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-amber-700">Stok Menipis</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {summary.low}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-red-600">Stok Habis</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-red-600 tabular-nums">
            {summary.out}
          </p>
        </div>
      </div>

      {/* Main Panel */}
      <div className="rounded-xl border border-slate-200 bg-white">
        {/* Panel Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'produk'}
              onClick={() => setActiveTab('produk')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'produk' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Daftar Produk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'riwayat'}
              onClick={() => setActiveTab('riwayat')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'riwayat' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Mutasi Stok
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            Tambah Produk
          </button>
        </div>

        {activeTab === 'produk' ? (
          <>
            {/* Filters */}
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama produk atau barcode..."
                  aria-label="Cari inventaris"
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter kategori"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'Semua' | ProductCategory)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="Semua">Semua Kategori</option>
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter status stok"
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value as 'SEMUA' | 'MENIPIS' | 'HABIS')}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="SEMUA">Semua Status Stok</option>
                  <option value="MENIPIS">Stok Menipis</option>
                  <option value="HABIS">Stok Habis</option>
                </select>
              </div>
            </div>

            {/* Product Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Produk</th>
                    <th className="px-4 py-3">Barcode</th>
                    <th className="px-4 py-3 text-right">Harga Modal</th>
                    <th className="px-4 py-3 text-right">Harga Jual</th>
                    <th className="px-4 py-3 text-right">Stok</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                        Tidak ada produk yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const status = getStockStatus(p);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <ProductThumbnail
                                product={p}
                                className="h-11 w-11 shrink-0 rounded-lg border border-slate-200"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-slate-900">{p.name}</p>
                                <p className="text-xs text-slate-500">
                                  {p.category} · per {p.unit}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600">
                            {p.barcode}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                            {formatRupiah(p.costPrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {formatRupiah(p.sellPrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {p.stock} {p.unit}
                          </td>
                          <td className="px-4 py-3 text-xs font-medium">
                            <span
                              className={
                                status === 'HABIS'
                                  ? 'text-red-600'
                                  : status === 'MENIPIS'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }
                            >
                              {status === 'HABIS'
                                ? 'Habis'
                                : status === 'MENIPIS'
                                  ? 'Menipis'
                                  : 'Aman'}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setAdjustTarget(p);
                                  setAdjustType('MASUK');
                                  setAdjustQty('10');
                                  setAdjustNote('');
                                }}
                                aria-label={`Atur stok ${p.name}`}
                                title="Atur Stok"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                              >
                                <ArrowDownUp className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setLabelTarget(p);
                                  setLabelCount(8);
                                }}
                                aria-label={`Cetak label barcode ${p.name}`}
                                title="Cetak Label Barcode"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Barcode className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                aria-label={`Edit ${p.name}`}
                                title="Edit Produk"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteProduct(p.id)}
                                aria-label={`Hapus ${p.name}`}
                                title="Hapus Produk"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Waktu</th>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3 text-right">Perubahan</th>
                  <th className="px-4 py-3 text-right">Stok Akhir</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-5 py-3">Petugas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockMovements.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                      Belum ada riwayat mutasi stok.
                    </td>
                  </tr>
                ) : (
                  stockMovements.map((mv) => (
                    <tr key={mv.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-500 tabular-nums">
                        {new Date(mv.createdAt).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{mv.productName}</td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">{mv.type}</td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums ${
                          mv.qtyChange > 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {mv.qtyChange > 0 ? `+${mv.qtyChange}` : mv.qtyChange}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 tabular-nums">
                        {mv.newStock}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{mv.note}</td>
                      <td className="px-5 py-3 text-xs text-slate-600">{mv.actorName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-form-title"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="product-form-title" className="text-base font-semibold text-slate-900">
                {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Tutup form produk"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubmit} className="space-y-4 p-5">
              {/* Foto Produk Upload */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-600">
                  Foto Produk
                </span>
                <div className="flex items-center gap-3.5">
                  <ProductThumbnail
                    product={{
                      id: editingProduct?.id ?? 'preview',
                      name: form.name || 'Produk',
                      category: form.category,
                      imageUrl: form.imageUrl || undefined,
                    }}
                    className="h-16 w-16 shrink-0 rounded-lg border border-slate-200"
                  />
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>Pilih Foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            void handlePhotoUpload(e);
                          }}
                          className="sr-only"
                        />
                      </label>
                      {form.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, imageUrl: '' }))}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      JPG/PNG/WebP. Otomatis disesuaikan agar hemat ruang penyimpanan.
                    </p>
                    {formErrors.imageUrl && (
                      <p className="text-xs text-red-600">{formErrors.imageUrl}</p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="prod-barcode" className="mb-1 block text-xs font-medium text-slate-600">
                  Kode Barcode
                </label>
                <div className="flex gap-2">
                  <input
                    id="prod-barcode"
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                    placeholder="899xxxxxxxxxx"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={generateBarcodeNumber}
                    className="whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Acak EAN-13
                  </button>
                </div>
                {formErrors.barcode && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.barcode}</p>
                )}
              </div>

              <div>
                <label htmlFor="prod-name" className="mb-1 block text-xs font-medium text-slate-600">
                  Nama Produk
                </label>
                <input
                  id="prod-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Minyak Goreng 2L"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
                {formErrors.name && <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-category" className="mb-1 block text-xs font-medium text-slate-600">
                    Kategori
                  </label>
                  <select
                    id="prod-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value as ProductCategory }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  >
                    {ALL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prod-unit" className="mb-1 block text-xs font-medium text-slate-600">
                    Satuan
                  </label>
                  <input
                    id="prod-unit"
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="pcs / bks / kg / btl"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                  {formErrors.unit && <p className="mt-1 text-xs text-red-600">{formErrors.unit}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-cost" className="mb-1 block text-xs font-medium text-slate-600">
                    Harga Modal (Rp)
                  </label>
                  <input
                    id="prod-cost"
                    type="number"
                    min={0}
                    value={form.costPrice}
                    onChange={(e) => setForm((f) => ({ ...f, costPrice: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                  {formErrors.costPrice && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.costPrice}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="prod-sell" className="mb-1 block text-xs font-medium text-slate-600">
                    Harga Jual (Rp)
                  </label>
                  <input
                    id="prod-sell"
                    type="number"
                    min={0}
                    value={form.sellPrice}
                    onChange={(e) => setForm((f) => ({ ...f, sellPrice: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                  {formErrors.sellPrice && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.sellPrice}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-stock" className="mb-1 block text-xs font-medium text-slate-600">
                    Stok Saat Ini
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                  {formErrors.stock && <p className="mt-1 text-xs text-red-600">{formErrors.stock}</p>}
                </div>
                <div>
                  <label htmlFor="prod-min-stock" className="mb-1 block text-xs font-medium text-slate-600">
                    Batas Stok Minimum
                  </label>
                  <input
                    id="prod-min-stock"
                    type="number"
                    min={0}
                    value={form.minStock}
                    onChange={(e) => setForm((f) => ({ ...f, minStock: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                  {formErrors.minStock && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.minStock}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adjust-stock-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id="adjust-stock-title" className="text-base font-semibold text-slate-900">
                  Penyesuaian Stok
                </h2>
                <p className="text-xs text-slate-500">
                  {adjustTarget.name} · Saat ini {adjustTarget.stock} {adjustTarget.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                aria-label="Tutup dialog stok"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit} className="space-y-4 p-5">
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
                {(['MASUK', 'KELUAR', 'OPNAME'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setAdjustType(t)}
                    className={`rounded-md py-2 text-xs font-medium transition-colors ${
                      adjustType === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {t === 'MASUK' ? 'Stok Masuk' : t === 'KELUAR' ? 'Stok Keluar' : 'Opname'}
                  </button>
                ))}
              </div>
              <div>
                <label htmlFor="adjust-qty" className="mb-1 block text-xs font-medium text-slate-600">
                  {adjustType === 'OPNAME' ? 'Jumlah Stok Fisik Baru' : 'Jumlah Perubahan'} ({adjustTarget.unit})
                </label>
                <input
                  id="adjust-qty"
                  type="number"
                  min={adjustType === 'OPNAME' ? 0 : 1}
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-base font-semibold text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adjust-note" className="mb-1 block text-xs font-medium text-slate-600">
                  Catatan
                </label>
                <input
                  id="adjust-note"
                  type="text"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Contoh: Restok supplier atau barang rusak"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  Simpan Mutasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Barcode Labels Modal */}
      {labelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="barcode-label-title"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id="barcode-label-title" className="text-base font-semibold text-slate-900">
                  Cetak Label Barcode
                </h2>
                <p className="text-xs text-slate-500">{labelTarget.name}</p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  Jumlah
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={labelCount}
                    onChange={(e) =>
                      setLabelCount(Math.max(1, Math.min(40, Number(e.target.value) || 1)))
                    }
                    className="w-16 rounded-md border border-slate-300 px-2 py-1 font-mono text-xs text-slate-900"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setLabelTarget(null)}
                  aria-label="Tutup pratinjau label"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-100 p-5">
              <div
                id="printable-labels"
                className="grid grid-cols-2 gap-3 bg-white p-4 sm:grid-cols-3 md:grid-cols-4"
              >
                {Array.from({ length: labelCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center rounded border border-slate-300 p-2 text-center"
                  >
                    <p className="line-clamp-1 text-[10px] font-semibold text-slate-900">
                      {labelTarget.name}
                    </p>
                    <BarcodeVisual
                      value={labelTarget.barcode}
                      height={32}
                      width={1.15}
                      fontSize={9}
                    />
                    <p className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {formatRupiah(labelTarget.sellPrice)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button
                type="button"
                onClick={() => setLabelTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <Printer className="h-4 w-4" />
                Cetak Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
