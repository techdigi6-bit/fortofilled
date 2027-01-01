import { useState } from 'react';
import { LayoutDashboard, Menu, ShoppingBag, Sparkles, X } from 'lucide-react';
import { AppView } from '../types/store';

interface NavbarProps {
  currentView: AppView;
  cartCount: number;
  onNavigate: (view: AppView, anchor?: string) => void;
  onOpenCart: () => void;
}

export function Navbar({ currentView, cartCount, onNavigate, onOpenCart }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: AppView, anchor?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, anchor);
  };

  const linkClass = (active: boolean) =>
    `relative text-[13px] font-medium tracking-[0.04em] uppercase whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer group ${
      active ? 'text-[#143D32]' : 'text-[#6B645C] hover:text-[#1A1715]'
    }`;

  const underlineClass = (active: boolean) =>
    `absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#9E7B47] transition-transform duration-300 origin-left ${
      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
    }`;

  return (
    <div className="sticky top-0 z-40">
      {/* Subtle luxury announcement bar */}
      <div className="bg-[#0F2620] text-[#F2EDE4] text-[11px] sm:text-xs tracking-[0.02em] px-4 py-2 text-center">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#D4B47A] shrink-0" aria-hidden="true" />
          <p className="truncate">
            <span className="sm:hidden">
              Gratis Ongkir Instan min. <span className="font-semibold text-white">Rp 1,5 jt</span>
            </span>
            <span className="hidden sm:inline">
              Gratis Ongkir Instan Jabodetabek untuk pesanan min.{' '}
              <span className="font-semibold text-white">Rp 1.500.000</span>
              <span className="text-[#C9C1B3]"> · Kirim hari ini sebelum 17.00 WIB</span>
            </span>
          </p>
        </div>
      </div>

      {/* Main translucent navigation header */}
      <header className="bg-[#FAF8F4]/92 backdrop-blur-md border-b border-[#E5DED2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-3 md:gap-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex flex-col items-start leading-none text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D32] rounded-lg px-1 -ml-1"
          >
            <span className="font-serif text-xl sm:text-[23px] font-semibold tracking-[0.01em] text-[#1A1715]">
              Sari &amp; Sutera
            </span>
            <span className="text-[9px] font-medium uppercase tracking-[0.28em] text-[#9E7B47] mt-1">
              Kebaya Atelier
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8" aria-label="Navigasi utama">
            <button
              type="button"
              onClick={() => handleNav('home', 'koleksi')}
              className={linkClass(currentView === 'home')}
            >
              <span>Koleksi</span>
              <span className={underlineClass(currentView === 'home')} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'keunggulan')}
              className={linkClass(false)}
            >
              <span>Pengiriman</span>
              <span className={underlineClass(false)} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleNav('tracking')}
              className={linkClass(currentView === 'tracking')}
            >
              <span>Lacak Pesanan</span>
              <span className={underlineClass(currentView === 'tracking')} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'tentang')}
              className={linkClass(false)}
            >
              <span>Atelier</span>
              <span className={underlineClass(false)} aria-hidden="true" />
            </button>
          </nav>

          {/* Action Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <a
              href="#/admin"
              onClick={(e) => {
                e.preventDefault();
                handleNav('admin');
              }}
              aria-label="Buka Dashboard Admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium tracking-[0.02em] text-[#1A1715] bg-transparent border border-[#D8CFC0] hover:border-[#143D32] hover:bg-[#F2EDE4] transition-colors rounded-full whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D32]"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#9E7B47] shrink-0" aria-hidden="true" />
              <span>Admin</span>
            </a>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Buka tas belanja (${cartCount} item)`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-medium text-[#FAF8F4] bg-[#143D32] hover:bg-[#0E2B23] transition-all duration-200 rounded-full shadow-sm hover:shadow-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D32] focus-visible:ring-offset-2"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tas</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-semibold tabular-nums rounded-full bg-[#FAF8F4]/18 text-white">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#1A1715] border border-[#E5DED2] bg-white hover:bg-[#F2EDE4] rounded-full cursor-pointer transition-colors"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Panel */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-[#E5DED2] bg-[#FAF8F4] px-4 py-4 flex flex-col gap-1 shadow-lg"
            aria-label="Navigasi seluler"
          >
            <button
              type="button"
              onClick={() => handleNav('home', 'koleksi')}
              className="text-left py-3 px-3 text-sm font-medium text-[#1A1715] hover:bg-[#F2EDE4] rounded-xl cursor-pointer transition-colors"
            >
              Koleksi Kebaya
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'keunggulan')}
              className="text-left py-3 px-3 text-sm font-medium text-[#1A1715] hover:bg-[#F2EDE4] rounded-xl cursor-pointer transition-colors"
            >
              Pengiriman Instan
            </button>
            <button
              type="button"
              onClick={() => handleNav('tracking')}
              className="text-left py-3 px-3 text-sm font-medium text-[#1A1715] hover:bg-[#F2EDE4] rounded-xl cursor-pointer transition-colors"
            >
              Lacak Pesanan
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'tentang')}
              className="text-left py-3 px-3 text-sm font-medium text-[#1A1715] hover:bg-[#F2EDE4] rounded-xl cursor-pointer transition-colors"
            >
              Atelier &amp; Kontak
            </button>
            <div className="pt-2 mt-2 border-t border-[#E5DED2]">
              <a
                href="#/admin"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('admin');
                }}
                className="flex items-center gap-2 py-3 px-3 text-sm font-medium text-[#143D32] hover:bg-[#F2EDE4] rounded-xl cursor-pointer transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-[#9E7B47]" aria-hidden="true" />
                <span>Portal Dashboard Admin</span>
              </a>
            </div>
          </nav>
        )}
      </header>
    </div>
  );
}
