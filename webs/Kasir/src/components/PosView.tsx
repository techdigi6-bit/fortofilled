import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Minus,
  Package,
  Plus,
  ScanLine,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, Product, ProductCategory, StoreSettings } from '../types';
import { ALL_CATEGORIES, CATEGORY_IMAGES } from '../types';
import {
  calculateCartTotals,
  findProductByBarcode,
  formatRupiah,
  getStockStatus,
} from '../utils/posLogic';
import { playScanBeep } from '../utils/sound';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { ProductThumbnail } from './ProductThumbnail';

interface PosViewProps {
  products: Product[];
  cart: CartItem[];
  discount: number;
  settings: StoreSettings;
  onAddToCart: (product: Product) => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onChangeDiscount: (discount: number) => void;
  onOpenPayment: () => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function PosView({
  products,
  cart,
  discount,
  settings,
  onAddToCart,
  onUpdateQty,
  onRemoveFromCart,
  onClearCart,
  onChangeDiscount,
  onOpenPayment,
  onNotify,
}: PosViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [category, setCategory] = useState<'Semua' | ProductCategory>('Semua');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);

  const totals = useMemo(
    () => calculateCartTotals(cart, discount, settings.taxRate),
    [cart, discount, settings.taxRate]
  );

  const handleScanCode = (rawCode: string) => {
    const product = findProductByBarcode(products, rawCode);
    if (!product) {
      playScanBeep(false);
      onNotify(`Barcode "${rawCode}" tidak ditemukan di inventaris.`, 'error');
      return;
    }
    if (product.stock <= 0) {
      playScanBeep(false);
      onNotify(`Stok "${product.name}" sedang habis.`, 'error');
      return;
    }
    const existing = cart.find((c) => c.productId === product.id);
    if (existing && existing.quantity >= product.stock) {
      playScanBeep(false);
      onNotify(`Jumlah "${product.name}" mencapai batas stok (${product.stock}).`, 'error');
      return;
    }
    playScanBeep(true);
    onAddToCart(product);
    onNotify(`${product.name} ditambahkan ke keranjang.`, 'success');
  };

  // Global USB / Bluetooth HID barcode scanner listener
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingInInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Don't hijack normal typing inside form fields
      if (isTypingInInput) return;

      const now = Date.now();
      if (now - lastKeyTime > 80) {
        buffer = '';
      }
      lastKeyTime = now;

      if (e.key === 'Enter' && buffer.length >= 4) {
        e.preventDefault();
        const code = buffer;
        buffer = '';
        handleScanCode(code);
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === 'Semua' || p.category === category;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, category, searchQuery]);

  const handleBarcodeFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeQuery.trim();
    if (!code) return;
    handleScanCode(code);
    setBarcodeQuery('');
  };

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) map.set(item.productId, item.quantity);
    return map;
  }, [cart]);

  const renderCartContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Keranjang Belanja</h2>
          <p className="text-xs text-slate-500 tabular-nums">
            {totals.totalItems} barang · {cart.length} jenis produk
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs font-medium text-red-600 transition-colors hover:text-red-700"
          >
            Kosongkan
          </button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto px-5 py-3">
        {cart.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
            <ShoppingBag className="h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">Keranjang masih kosong</p>
            <p className="mt-1 max-w-[240px] text-xs text-slate-500">
              Pindai barcode produk atau pilih barang dari katalog di samping untuk memulai transaksi.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {cart.map((item) => (
              <li key={item.productId} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      {formatRupiah(item.sellPrice)} / {item.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveFromCart(item.productId)}
                    aria-label={`Hapus ${item.name} dari keranjang`}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center rounded-md border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                      aria-label={`Kurangi jumlah ${item.name}`}
                      className="flex h-7 w-7 items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-l-md"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= item.maxStock}
                      aria-label={`Tambah jumlah ${item.name}`}
                      className="flex h-7 w-7 items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-r-md disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatRupiah(item.sellPrice * item.quantity)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Cart Summary Footer */}
      <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4 space-y-3">
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600 tabular-nums">
            <span>Subtotal</span>
            <span className="font-mono font-medium text-slate-900">{formatRupiah(totals.subtotal)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-slate-600">
            <label htmlFor="cart-discount-input">Diskon (Rp)</label>
            <input
              id="cart-discount-input"
              type="number"
              min={0}
              max={totals.subtotal}
              value={discount || ''}
              onChange={(e) => onChangeDiscount(Math.max(0, Number(e.target.value) || 0))}
              placeholder="0"
              className="w-28 rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>
          {settings.taxRate > 0 && (
            <div className="flex justify-between text-slate-600 tabular-nums">
              <span>PPN ({settings.taxRate}%)</span>
              <span className="font-mono font-medium text-slate-900">{formatRupiah(totals.taxAmount)}</span>
            </div>
          )}
        </div>

        <div className="flex items-baseline justify-between border-t border-slate-200 pt-2.5">
          <span className="text-sm font-semibold text-slate-900">Total Bayar</span>
          <span className="font-mono text-xl font-bold text-emerald-800 tabular-nums">
            {formatRupiah(totals.grandTotal)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileCartOpen(false);
            onOpenPayment();
          }}
          disabled={cart.length === 0}
          className="w-full rounded-lg bg-emerald-700 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Bayar Sekarang
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col lg:flex-row">
      {/* Left: Catalog & Scanner Toolbar */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Scanner & Search Row */}
        <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <form onSubmit={handleBarcodeFormSubmit} className="flex flex-1 gap-2">
              <div className="relative flex-1">
                <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700" />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  value={barcodeQuery}
                  onChange={(e) => setBarcodeQuery(e.target.value)}
                  placeholder="Scan atau ketik barcode lalu Enter..."
                  aria-label="Input barcode scanner"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50/70 py-2 pl-9 pr-3 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
              <button
                type="submit"
                className="whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Scan
              </button>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                aria-label="Buka pemindai kamera barcode"
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
              >
                <Camera className="h-4 w-4" />
                <span className="hidden sm:inline">Kamera</span>
              </button>
            </form>

            <div className="relative sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama produk..."
                aria-label="Cari produk"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>
          </div>

          {/* Visual Category Strip (each photo shown once) */}
          <div className="mt-3 flex flex-wrap items-stretch gap-1.5" role="tablist" aria-label="Filter kategori produk">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'Semua'}
              onClick={() => setCategory('Semua')}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                category === 'Semua'
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>Semua ({products.length})</span>
            </button>
            {ALL_CATEGORIES.map((cat) => {
              const active = category === cat;
              const count = products.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg border p-1 pr-2.5 text-left transition-colors whitespace-nowrap ${
                    active
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={CATEGORY_IMAGES[cat]}
                    alt={cat}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 shrink-0 rounded object-cover bg-slate-100"
                  />
                  <span className="leading-tight">
                    <span className="block text-[11px] font-semibold">{cat}</span>
                    <span className="block text-[10px] font-normal text-slate-500 tabular-nums">
                      {count} item
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-4 pb-24 sm:p-6 lg:pb-6">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
              <Package className="h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">Produk tidak ditemukan</p>
              <p className="mt-1 text-xs text-slate-500">
                Ubah kata kunci pencarian atau pilih kategori lain.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategory('Semua');
                }}
                className="mt-4 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const stockStatus = getStockStatus(product);
                const inCartQty = cartQtyById.get(product.id) ?? 0;
                const isOut = stockStatus === 'HABIS';
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={isOut}
                    onClick={() => onAddToCart(product)}
                    className={`group relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-white text-left transition-colors ${
                      inCartQty > 0
                        ? 'border-emerald-700 bg-emerald-50/20 ring-1 ring-emerald-700/15'
                        : 'border-slate-200 hover:border-emerald-600/50'
                    } ${isOut ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-slate-100 bg-[#f4f5f6]">
                      <ProductThumbnail
                        product={product}
                        className="h-full w-full transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                      {inCartQty > 0 && (
                        <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-md bg-emerald-700 px-1.5 font-mono text-xs font-bold text-white tabular-nums shadow-sm">
                          {inCartQty}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-medium text-slate-500">
                          {product.category} · {product.unit}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-slate-400">
                          {product.barcode.slice(-4)}
                        </span>
                      </div>

                      <h3 className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900 sm:text-[14px]">
                        {product.name}
                      </h3>

                      <div className="mt-auto flex items-baseline justify-between gap-2 pt-2.5">
                        <span className="whitespace-nowrap font-mono text-[13px] font-bold text-emerald-800 tabular-nums sm:text-[14px]">
                          {formatRupiah(product.sellPrice)}
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap text-[11px] font-medium tabular-nums ${
                            stockStatus === 'HABIS'
                              ? 'text-red-600'
                              : stockStatus === 'MENIPIS'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {stockStatus === 'HABIS'
                            ? 'Habis'
                            : `Stok ${product.stock}`}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Desktop Cart Panel */}
      <aside
        aria-label="Keranjang belanja"
        className="hidden w-[360px] shrink-0 border-l border-slate-200 bg-white lg:block xl:w-[390px]"
      >
        {renderCartContent()}
      </aside>

      {/* Mobile Compact Sticky Cart Bar */}
      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-14 z-30 border-t border-slate-200 bg-white px-4 py-2.5 shadow-lg lg:hidden">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="flex w-full items-center justify-between rounded-lg bg-emerald-700 px-4 py-2.5 text-white"
          >
            <span className="text-xs font-medium tabular-nums">
              {totals.totalItems} item di keranjang
            </span>
            <span className="font-mono text-sm font-bold tabular-nums">
              {formatRupiah(totals.grandTotal)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Cart Sheet */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-900/60 lg:hidden">
          <div className="flex max-h-[85vh] flex-col overflow-hidden rounded-t-2xl bg-white">
            <div className="flex items-center justify-end border-b border-slate-100 px-4 py-2">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                aria-label="Tutup keranjang"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{renderCartContent()}</div>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanCode={handleScanCode}
        products={products}
      />
    </div>
  );
}
