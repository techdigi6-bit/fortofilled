import { useMemo, useState } from 'react';
import { ArrowUpRight, Eye, Plus, Search, X } from 'lucide-react';
import { Product, ProductCategory } from '../types/store';
import { formatRupiah } from '../utils/commerce';
import { SafeImage } from './SafeImage';

interface ProductCatalogProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const CATEGORIES: ProductCategory[] = [
  ProductCategory.ALL,
  ProductCategory.MODERN,
  ProductCategory.KUTUBARU,
  ProductCategory.BRIDAL,
  ProductCategory.BROKAT,
  ProductCategory.ENCIM,
];

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export function ProductCatalog({ products, onSelectProduct, onQuickAdd }: ProductCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>(ProductCategory.ALL);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('featured');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { [ProductCategory.ALL]: products.length };
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchCategory =
        selectedCategory === ProductCategory.ALL || product.category === selectedCategory;
      const matchQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.fabric.toLowerCase().includes(query) ||
        product.colorName.toLowerCase().includes(query);
      return matchCategory && matchQuery;
    });

    const sorted = [...list];
    if (sortMode === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortMode === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortMode === 'newest') {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else {
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return sorted;
  }, [products, selectedCategory, searchQuery, sortMode]);

  const resetFilters = () => {
    setSelectedCategory(ProductCategory.ALL);
    setSearchQuery('');
    setSortMode('featured');
  };

  const spotlightCollections = useMemo(() => {
    const picks = [
      { category: ProductCategory.MODERN, label: 'Siluet Modern', caption: 'Potongan ramping kontemporer' },
      { category: ProductCategory.KUTUBARU, label: 'Klasik Kutubaru', caption: 'Anggun sejak akad hingga resepsi' },
      { category: ProductCategory.BRIDAL, label: 'Edisi Pengantin', caption: 'Detail payet & bordir tangan' },
    ];
    return picks
      .map((pick) => ({
        ...pick,
        sample: products.find((p) => p.category === pick.category),
      }))
      .filter((item): item is typeof item & { sample: Product } => Boolean(item.sample));
  }, [products]);

  return (
    <>
      <section
        id="koleksi"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 scroll-mt-24"
      >
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5DED2]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7B47]">
              Katalog Atelier
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-[#1A1715] tracking-tight leading-tight">
              Koleksi Pilihan
            </h2>
            <p className="mt-2 text-sm text-[#6B645C]">
              Menampilkan{' '}
              <span className="tabular-nums font-semibold text-[#1A1715]">
                {filteredProducts.length}
              </span>{' '}
              rancangan kebaya siap kirim hari ini.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72">
              <label htmlFor="catalog-search" className="sr-only">
                Cari kebaya
              </label>
              <Search
                className="w-4 h-4 text-[#6B645C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kebaya, bahan, warna..."
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#E5DED2] rounded-full text-[#1A1715] placeholder:text-[#9A9288] focus:outline-none focus:ring-2 focus:ring-[#143D32]/25 focus:border-[#143D32] transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B645C] hover:text-[#1A1715] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div>
              <label htmlFor="catalog-sort" className="sr-only">
                Urutkan produk
              </label>
              <select
                id="catalog-sort"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="select-atelier w-full sm:w-auto pl-4 py-2.5 text-sm bg-white border border-[#E5DED2] rounded-full text-[#1A1715] focus:outline-none focus:ring-2 focus:ring-[#143D32]/25 focus:border-[#143D32] cursor-pointer transition-all"
              >
                <option value="featured">Urutkan: Unggulan</option>
                <option value="newest">Terbaru</option>
                <option value="price-asc">Harga Terendah</option>
                <option value="price-desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Interactive Category Tabs with Counts */}
        <div
          className="flex items-center gap-2 overflow-x-auto py-6 no-scrollbar"
          role="tablist"
          aria-label="Filter kategori kebaya"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-[13px] font-medium rounded-full border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D32] ${
                  active
                    ? 'bg-[#143D32] text-[#FAF8F4] border-[#143D32] shadow-sm'
                    : 'bg-white text-[#6B645C] border-[#E5DED2] hover:text-[#1A1715] hover:border-[#9E7B47]/60'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-[#D4B47A]' : 'text-[#9A9288]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 px-6 text-center rounded-3xl border border-dashed border-[#D8CFC0] bg-[#F7F3EC]/70 mt-2">
            <p className="font-serif text-2xl text-[#1A1715]">
              Tidak ada kebaya yang sesuai filter
            </p>
            <p className="mt-2 text-sm text-[#6B645C] max-w-md mx-auto">
              Coba ubah kata kunci pencarian atau pilih kategori lain untuk melihat koleksi lengkap kami.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 px-6 py-2.5 text-sm font-medium text-[#FAF8F4] bg-[#143D32] hover:bg-[#0E2B23] rounded-full cursor-pointer transition-colors"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-11 mt-2">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const hasDiscount =
                product.compareAtPrice && product.compareAtPrice > product.price;
              const discountPct = hasDiscount
                ? Math.round(
                    ((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100
                  )
                : 0;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col h-full"
                >
                  {/* Editorial Framed Image */}
                  <div className="relative aspect-[3/4] w-full rounded-2xl bg-[#F2EDE4] overflow-hidden border border-[#E5DED2] shadow-[0_8px_24px_-16px_rgba(26,23,21,0.22)] transition-all duration-300 group-hover:shadow-[0_20px_44px_-20px_rgba(20,61,50,0.28)] group-hover:border-[#D2C5AE]">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full h-full block text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#143D32]"
                      aria-label={`Lihat detail ${product.name}`}
                    >
                      <SafeImage
                        src={product.imageUrl}
                        alt={`${product.name} warna ${product.colorName}`}
                        className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                        fallbackLabel={product.name}
                      />
                    </button>

                    {/* Top Left Status / Promo Badge */}
                    <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5 pointer-events-none">
                      {outOfStock ? (
                        <span className="text-[11px] font-medium text-white bg-[#1A1715]/88 backdrop-blur-sm px-3 py-1 rounded-full">
                          Stok Habis
                        </span>
                      ) : (
                        product.badge && (
                          <span className="text-[11px] font-semibold tracking-[0.02em] text-[#143D32] bg-[#FAF8F4]/94 backdrop-blur-sm px-3 py-1 rounded-full border border-white/70 shadow-sm">
                            {product.badge}
                          </span>
                        )
                      )}
                      {!outOfStock && discountPct > 0 && (
                        <span className="text-[10px] font-semibold tabular-nums text-[#FAF8F4] bg-[#9E7B47] px-2.5 py-0.5 rounded-full shadow-sm">
                          -{discountPct}%
                        </span>
                      )}
                    </div>

                    {/* Floating Quick-View Pill on Hover */}
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-3.5 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-[#FAF8F4]/95 backdrop-blur-md border border-white/80 text-xs font-semibold text-[#1A1715] shadow-md opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 cursor-pointer hover:bg-white whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#143D32]" aria-hidden="true" />
                      <span>Lihat Detail</span>
                    </button>
                  </div>

                  {/* Clean Metadata */}
                  <div className="pt-4 px-0.5 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6B645C]">
                        <span className="uppercase tracking-[0.08em] text-[10px] font-semibold text-[#9E7B47]">
                          {product.category}
                        </span>
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: product.colorHex }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{product.colorName}</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="mt-1.5 text-left font-serif text-xl font-semibold text-[#1A1715] hover:text-[#143D32] transition-colors cursor-pointer block leading-snug"
                      >
                        {product.name}
                      </button>

                      <p className="mt-1 text-xs text-[#6B645C] line-clamp-1">
                        {product.fabric}
                      </p>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-[#E5DED2] flex items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="text-[15px] font-semibold text-[#1A1715] tabular-nums whitespace-nowrap">
                          {formatRupiah(product.price)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-[#9A9288] line-through tabular-nums whitespace-nowrap">
                            {formatRupiah(product.compareAtPrice!)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onQuickAdd(product)}
                        aria-label={`Tambah ${product.name} ke tas`}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full transition-all duration-200 whitespace-nowrap shrink-0 ${
                          outOfStock
                            ? 'bg-[#F2EDE4] text-[#9A9288] cursor-not-allowed'
                            : 'bg-[#143D32]/[0.07] border border-[#143D32]/20 text-[#143D32] hover:bg-[#143D32] hover:text-[#FAF8F4] hover:border-[#143D32] cursor-pointer'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{outOfStock ? 'Habis' : 'Tas'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Editorial Silhouette Spotlight Band */}
      {spotlightCollections.length > 0 && (
        <section className="border-y border-[#E5DED2] bg-[#F2EDE4]/65 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7B47]">
                  Kurasi Siluet
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#1A1715] tracking-tight">
                  Temukan gaya untuk momen Anda
                </h2>
              </div>
              <p className="text-sm text-[#6B645C] max-w-sm">
                Pilih karakter kebaya yang sesuai dengan acara lamaran, akad, maupun jamuan formal.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {spotlightCollections.map(({ category, label, caption, sample }) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(category);
                    document.getElementById('koleksi')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="group relative aspect-[4/3] md:aspect-[4/5] rounded-2xl overflow-hidden text-left border border-[#E5DED2] bg-[#1A1715] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D32]"
                >
                  <SafeImage
                    src={sample.imageUrl}
                    alt={label}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105 opacity-95"
                    fallbackLabel={label}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0F2620]/88 via-[#0F2620]/25 to-transparent"
                  />
                  <div className="absolute bottom-5 inset-x-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="font-serif text-2xl font-semibold text-white">{label}</p>
                      <p className="mt-1 text-xs text-[#E5DED2]">{caption}</p>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#9E7B47] group-hover:border-[#9E7B47]">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
