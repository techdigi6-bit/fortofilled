import { ArrowRight, Clock, PackageCheck, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seed';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onExplore: () => void;
  onTrackOrder: () => void;
}

export function HeroSection({ onExplore, onTrackOrder }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b border-[#E5DED2] bg-[#FAF8F4]">
      {/* Subtle warm editorial backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 w-[520px] h-[520px] rounded-full bg-[#EFE6D5]/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 -left-28 w-[380px] h-[380px] rounded-full bg-[#143D32]/[0.05] blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-6 anim-fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F2EDE4] border border-[#E5DED2] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#143D32]">
              <Sparkles className="w-3.5 h-3.5 text-[#9E7B47]" aria-hidden="true" />
              <span>Koleksi Atelier 2026</span>
            </div>

            <h1 className="mt-6 font-serif text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold leading-[1.08] tracking-[-0.02em] text-[#1A1715] [text-wrap:balance]">
              Keanggunan kebaya modern untuk{' '}
              <span className="italic font-medium text-[#143D32]">setiap perayaan</span>.
            </h1>

            <p className="mt-6 text-[15px] sm:text-base text-[#6B645C] leading-[1.75] max-w-lg">
              Rancangan renda Prancis, sutra organza, dan brokat pilihan yang dijahit halus
              di studio kami. Nikmati pembayaran otomatis serta pengiriman instan langsung ke
              pintu Anda hari ini.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onExplore}
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium text-[#FAF8F4] bg-[#143D32] hover:bg-[#0E2B23] transition-all duration-200 rounded-full shadow-sm hover:shadow-lg cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D32] focus-visible:ring-offset-2"
              >
                <span>Jelajahi Koleksi</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={onTrackOrder}
                className="px-6 py-3.5 text-sm font-medium text-[#1A1715] border border-[#D8CFC0] bg-white/80 hover:bg-[#F2EDE4] hover:border-[#143D32]/40 transition-colors rounded-full cursor-pointer whitespace-nowrap shrink-0"
              >
                Lacak Pesanan
              </button>
            </div>

            {/* Quiet Trust Metrics */}
            <div className="mt-10 pt-7 border-t border-[#E5DED2] grid grid-cols-3 gap-4 max-w-md">
              <div>
                <div className="flex items-center gap-1 font-serif text-xl sm:text-2xl font-semibold text-[#1A1715] tabular-nums">
                  <span>4.9</span>
                  <Star className="w-4 h-4 fill-[#9E7B47] text-[#9E7B47]" aria-hidden="true" />
                </div>
                <p className="text-[11px] sm:text-xs text-[#6B645C] mt-0.5">Ulasan Pelanggan</p>
              </div>
              <div className="border-l border-[#E5DED2] pl-4">
                <div className="font-serif text-xl sm:text-2xl font-semibold text-[#1A1715] tabular-nums">
                  1.200+
                </div>
                <p className="text-[11px] sm:text-xs text-[#6B645C] mt-0.5">Kebaya Terkirim</p>
              </div>
              <div className="border-l border-[#E5DED2] pl-4">
                <div className="font-serif text-xl sm:text-2xl font-semibold text-[#1A1715] tabular-nums">
                  1–2 Jam
                </div>
                <p className="text-[11px] sm:text-xs text-[#6B645C] mt-0.5">Kurir Instan</p>
              </div>
            </div>
          </div>

          {/* Layered Editorial Portrait Visual */}
          <div className="lg:col-span-6 relative">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Subtle antique gold offset accent frame */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -top-3.5 -right-3.5 bottom-5 left-5 rounded-[2rem] border border-[#9E7B47]/35 pointer-events-none"
              />

              <div className="relative aspect-[4/5] sm:aspect-[5/6] lg:h-[560px] lg:w-full rounded-[2rem] overflow-hidden bg-[#F2EDE4] border border-[#E5DED2] shadow-[0_24px_60px_-20px_rgba(26,23,21,0.22)]">
                <SafeImage
                  src={HERO_IMAGE_URL}
                  alt="Model mengenakan Kebaya Larasati Renda gading dengan kain batik tulis sogan"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Kebaya Larasati Renda · Edisi Atelier"
                />
                {/* Top pill badge */}
                <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF8F4]/92 backdrop-blur-sm border border-white/60 text-[11px] font-medium text-[#1A1715] shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#143D32]" aria-hidden="true" />
                  <span>Edisi Terbatas · Jahitan Tangan</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Refined 4-column craft & logistics strip */}
        <div
          id="keunggulan"
          className="mt-14 pt-10 border-t border-[#E5DED2] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 scroll-mt-24"
        >
          {[
            {
              icon: Truck,
              title: 'Pengiriman Instan 1–2 Jam',
              desc: 'Terintegrasi dengan GoSend, GrabExpress, dan Lalamove Mobil untuk area Jabodetabek.',
            },
            {
              icon: ShieldCheck,
              title: 'Pembayaran Otomatis',
              desc: 'QRIS, BCA/Mandiri Virtual Account, GoPay, dan OVO terverifikasi instan tanpa unggah bukti.',
            },
            {
              icon: Clock,
              title: 'Siap Kirim Hari Ini',
              desc: 'Pemesanan sebelum pukul 17.00 WIB langsung dikemas rapi dan dijemput kurir.',
            },
            {
              icon: PackageCheck,
              title: 'Kotak Pelindung Atelier',
              desc: 'Setiap kebaya dikirim dalam hardbox berlapis tisu bebas asam agar payet tetap sempurna.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="group p-5 rounded-2xl bg-[#F7F3EC]/80 border border-[#E5DED2]/90 hover:bg-white hover:border-[#9E7B47]/40 transition-all duration-200"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FAF8F4] border border-[#E5DED2] flex items-center justify-center text-[#143D32] group-hover:bg-[#143D32] group-hover:text-[#FAF8F4] group-hover:border-[#143D32] transition-colors">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-sans text-sm font-semibold text-[#1A1715]">
                {title}
              </h2>
              <p className="mt-1.5 text-xs text-[#6B645C] leading-relaxed">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
