import { LayoutDashboard, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import { AppView, StoreSettings } from '../types/store';

interface FooterProps {
  settings: StoreSettings;
  onNavigate: (view: AppView, anchor?: string) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer
      id="tentang"
      className="bg-[#0F2620] text-[#E9E2D4] mt-20 scroll-mt-16 border-t border-[#1D3E34]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5">
            <p className="font-serif text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              {settings.storeName}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#D4B47A] mt-1.5">
              Butik Kebaya Modern
            </p>
            <p className="mt-5 text-sm text-[#C4BCB0] leading-relaxed max-w-md">
              Rumah mode kebaya wanita modern berbasis di Jakarta Selatan. Mengutamakan
              detail jahitan tangan, kenyamanan bahan pilihan, dan pengiriman instan hari
              yang sama untuk setiap momen istimewa Anda.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 text-xs text-[#D4B47A]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pembayaran otomatis terenkripsi · QRIS · VA · E-Wallet</span>
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B47A]">
              Navigasi
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#C4BCB0]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'koleksi')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Koleksi Kebaya
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'keunggulan')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Pengiriman Instan
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Lacak Pesanan
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B47A]">
              Atelier &amp; Layanan
            </p>
            <div className="mt-4 space-y-3 text-sm text-[#C4BCB0]">
              <p className="flex items-start gap-2.5 leading-relaxed">
                <MapPin className="w-4 h-4 text-[#D4B47A] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{settings.pickupAddress}</span>
              </p>
              <p className="flex items-center gap-2.5 text-xs">
                <MessageCircle className="w-4 h-4 text-[#D4B47A] shrink-0" aria-hidden="true" />
                <span>
                  {settings.operatingHours} · WhatsApp {settings.whatsappSupport}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A8A095]">
          <span>© 2026 {settings.storeName}. Seluruh hak cipta dilindungi.</span>
          <a
            href="#/admin"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('admin');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FAF8F4] bg-white/[0.08] border border-white/15 hover:bg-white/[0.15] hover:border-[#D4B47A]/60 rounded-full transition-colors whitespace-nowrap"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#D4B47A]" aria-hidden="true" />
            <span>Portal Dashboard Admin</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
