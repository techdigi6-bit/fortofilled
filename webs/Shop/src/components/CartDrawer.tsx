import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { CartItem } from '../types/store';
import {
  calculateCartTotals,
  formatRupiah,
  FREE_INSTANT_SHIPPING_THRESHOLD,
} from '../utils/commerce';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  freeShippingThreshold?: number;
  onClose: () => void;
  onUpdateQty: (productId: string, size: CartItem['size'], delta: number) => void;
  onRemoveItem: (productId: string, size: CartItem['size']) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  freeShippingThreshold = FREE_INSTANT_SHIPPING_THRESHOLD,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  if (!isOpen) return null;

  const { itemCount, subtotal } = calculateCartTotals(items);
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);
  const progressPct =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))
      : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F2620]/50 backdrop-blur-[2px] anim-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label="Tas Belanja"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF8F4] h-full border-l border-[#E5DED2] shadow-2xl flex flex-col anim-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5DED2] flex items-center justify-between bg-white">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1A1715] leading-none">
              Tas Belanja
            </h2>
            <p className="text-xs text-[#6B645C] tabular-nums mt-1.5">
              {itemCount} potong kebaya dipilih
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tas belanja"
            className="w-10 h-10 inline-flex items-center justify-center text-[#1A1715] border border-[#E5DED2] hover:bg-[#F2EDE4] rounded-full cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Instant Shipping Progress */}
        {items.length > 0 && (
          <div className="px-6 py-4 bg-[#F2EDE4]/85 border-b border-[#E5DED2]">
            <div className="flex items-center gap-2 text-xs text-[#1A1715]">
              <Truck className="w-4 h-4 text-[#143D32] shrink-0" aria-hidden="true" />
              {remainingForFree === 0 ? (
                <span className="font-semibold text-[#143D32]">
                  Gratis ongkir instan Jabodetabek aktif!
                </span>
              ) : (
                <span>
                  Tambah{' '}
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(remainingForFree)}
                  </span>{' '}
                  lagi untuk gratis ongkir instan.
                </span>
              )}
            </div>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#E5DED2] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#143D32] to-[#9E7B47] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#F2EDE4] border border-[#E5DED2] flex items-center justify-center text-[#9E7B47] mb-4">
                <ShoppingBag className="w-7 h-7" aria-hidden="true" />
              </div>
              <p className="font-serif text-xl font-semibold text-[#1A1715]">
                Tas belanja masih kosong
              </p>
              <p className="mt-2 text-sm text-[#6B645C] max-w-xs leading-relaxed">
                Pilih kebaya modern favorit Anda dari koleksi atelier kami untuk langsung dipesan.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-6 py-3 text-sm font-medium text-[#FAF8F4] bg-[#143D32] hover:bg-[#0E2B23] rounded-full cursor-pointer transition-colors"
              >
                Jelajahi Koleksi
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={`${item.productId}-${item.size}`}
                  className="p-3.5 rounded-2xl bg-white border border-[#E5DED2] flex gap-3.5"
                >
                  <div className="w-20 h-[104px] rounded-xl bg-[#F2EDE4] border border-[#E5DED2] shrink-0 overflow-hidden">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover object-top"
                      fallbackLabel={item.name}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-base font-semibold text-[#1A1715] truncate">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.size)}
                          aria-label={`Hapus ${item.name} ukuran ${item.size}`}
                          className="p-1 text-[#9A9288] hover:text-red-700 cursor-pointer shrink-0 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#6B645C] mt-0.5">
                        Ukuran {item.size} · {item.colorName}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#E5DED2] bg-[#FAF8F4] rounded-full overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.size, -1)}
                          aria-label={`Kurangi jumlah ${item.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#1A1715] hover:bg-[#F2EDE4] cursor-pointer transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() => onUpdateQty(item.productId, item.size, 1)}
                          aria-label={`Tambah jumlah ${item.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#1A1715] hover:bg-[#F2EDE4] disabled:text-[#B5B0A8] cursor-pointer disabled:cursor-not-allowed transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#143D32] tabular-nums">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Summary */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E5DED2] bg-white space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#6B645C]">
                <span>Subtotal</span>
                <span className="text-base font-semibold text-[#1A1715] tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#6B645C]">
                <span>Pengiriman Instan</span>
                <span>{remainingForFree === 0 ? 'Gratis (Jabodetabek)' : 'Dihitung saat checkout'}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 text-sm font-semibold text-[#FAF8F4] bg-[#143D32] hover:bg-[#0E2B23] transition-all rounded-full shadow-sm hover:shadow-md cursor-pointer"
            >
              <span>Lanjut ke Pembayaran</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
