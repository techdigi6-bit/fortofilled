import { useEffect, useState } from 'react';
import { ChevronDown, Minus, Plus, Ruler, ShieldCheck, Truck, X } from 'lucide-react';
import { Product, SizeOption } from '../types/store';
import { formatRupiah } from '../utils/commerce';
import { SafeImage } from './SafeImage';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: SizeOption, quantity: number) => void;
}

const SIZE_GUIDE = [
  { size: 'S', bust: '84–88 cm', waist: '66–70 cm', length: '62 cm' },
  { size: 'M', bust: '89–93 cm', waist: '71–75 cm', length: '64 cm' },
  { size: 'L', bust: '94–98 cm', waist: '76–80 cm', length: '65 cm' },
  { size: 'XL', bust: '99–104 cm', waist: '81–86 cm', length: '67 cm' },
];

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [selectedSize, setSelectedSize] = useState<SizeOption>('M');
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes.includes('M') ? 'M' : product.sizes[0] ?? 'M');
      setQuantity(1);
      setShowSizeGuide(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F2620]/60 backdrop-blur-sm anim-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#FAF8F4] border border-[#E5DED2] rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-2 anim-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="absolute top-3.5 right-3.5 z-10 w-10 h-10 inline-flex items-center justify-center bg-[#FAF8F4]/92 backdrop-blur-sm border border-[#E5DED2] text-[#1A1715] hover:bg-white hover:border-[#143D32]/40 rounded-full shadow-sm cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Product Photography */}
        <div className="relative bg-[#F2EDE4] aspect-[3/4] md:aspect-auto md:min-h-[540px] overflow-hidden">
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover object-top"
            fallbackLabel={product.name}
          />
          {product.badge && !outOfStock && (
            <span className="absolute top-4 left-4 text-[11px] font-semibold text-[#143D32] bg-[#FAF8F4]/94 backdrop-blur-sm px-3 py-1 rounded-full border border-white/70 shadow-sm">
              {product.badge}
            </span>
          )}
        </div>

        {/* Right: Purchase & Spec Column */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#6B645C]">
              <span className="uppercase tracking-[0.14em] text-[#9E7B47] font-semibold">
                {product.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[10px]">SKU {product.sku}</span>
            </div>

            <h2
              id="pdp-modal-title"
              className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#1A1715] tracking-tight leading-tight"
            >
              {product.name}
            </h2>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-xl sm:text-2xl font-semibold text-[#143D32] tabular-nums">
                {formatRupiah(product.price)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-[#9A9288] line-through tabular-nums">
                  {formatRupiah(product.compareAtPrice!)}
                </span>
              )}
            </div>

            <p className="mt-4 text-sm text-[#6B645C] leading-relaxed">
              {product.description}
            </p>

            {/* Garment Details Card */}
            <div className="mt-5 p-4 rounded-2xl bg-[#F2EDE4]/70 border border-[#E5DED2] space-y-2.5 text-xs sm:text-[13px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#6B645C]">Warna</span>
                <span className="flex items-center gap-2 text-[#1A1715] font-medium">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block"
                    style={{ backgroundColor: product.colorHex }}
                    aria-hidden="true"
                  />
                  {product.colorName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#6B645C]">Bahan</span>
                <span className="text-[#1A1715] font-medium text-right">{product.fabric}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#6B645C]">Ketersediaan</span>
                <span
                  className={`font-semibold tabular-nums ${
                    outOfStock ? 'text-red-700' : 'text-[#143D32]'
                  }`}
                >
                  {outOfStock ? 'Stok habis' : `Tersedia ${product.stock} potong`}
                </span>
              </div>
            </div>

            {/* Size Selector + Expandable Size Guide */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1A1715]">
                  Pilih Ukuran
                </span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#143D32] hover:text-[#9E7B47] cursor-pointer transition-colors"
                >
                  <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Panduan Ukuran</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${showSizeGuide ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      aria-pressed={active}
                      className={`min-w-[54px] h-11 px-3.5 text-sm font-semibold border rounded-full transition-all cursor-pointer ${
                        active
                          ? 'bg-[#143D32] text-[#FAF8F4] border-[#143D32] shadow-sm'
                          : 'bg-white text-[#1A1715] border-[#E5DED2] hover:border-[#143D32]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              {showSizeGuide && (
                <div className="mt-3 p-3 rounded-xl bg-white border border-[#E5DED2] overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="text-[#6B645C] border-b border-[#E5DED2]">
                        <th className="py-1.5 font-semibold">Ukuran</th>
                        <th className="py-1.5 font-semibold">Lingkar Dada</th>
                        <th className="py-1.5 font-semibold">Pinggang</th>
                        <th className="py-1.5 font-semibold">Panjang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2EDE4] text-[#1A1715] tabular-nums">
                      {SIZE_GUIDE.map((row) => (
                        <tr key={row.size}>
                          <td className="py-1.5 font-semibold">{row.size}</td>
                          <td className="py-1.5">{row.bust}</td>
                          <td className="py-1.5">{row.waist}</td>
                          <td className="py-1.5">{row.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quantity Stepper */}
            <div className="mt-5 flex items-center justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1A1715]">
                Jumlah
              </span>
              <div className="inline-flex items-center border border-[#E5DED2] bg-white rounded-full overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={outOfStock || quantity <= 1}
                  aria-label="Kurangi jumlah"
                  className="w-10 h-10 inline-flex items-center justify-center text-[#1A1715] hover:bg-[#F2EDE4] disabled:text-[#B5B0A8] cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={outOfStock || quantity >= maxQty}
                  aria-label="Tambah jumlah"
                  className="w-10 h-10 inline-flex items-center justify-center text-[#1A1715] hover:bg-[#F2EDE4] disabled:text-[#B5B0A8] cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, selectedSize, quantity);
                onClose();
              }}
              className="w-full py-3.5 px-6 text-sm font-semibold text-[#FAF8F4] bg-[#143D32] hover:bg-[#0E2B23] disabled:bg-[#B5B0A8] transition-all rounded-full shadow-sm hover:shadow-md cursor-pointer disabled:cursor-not-allowed"
            >
              {outOfStock
                ? 'Stok Habis'
                : `Tambah ke Tas · ${formatRupiah(product.price * quantity)}`}
            </button>

            <div className="pt-3 border-t border-[#E5DED2] space-y-2 text-xs text-[#6B645C]">
              <p className="flex items-start gap-2">
                <Truck className="w-3.5 h-3.5 text-[#143D32] mt-0.5 shrink-0" aria-hidden="true" />
                <span>Mendukung GoSend Instant, GrabExpress &amp; Lalamove Mobil.</span>
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#143D32] mt-0.5 shrink-0" aria-hidden="true" />
                <span>Perawatan: {product.careNote}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
