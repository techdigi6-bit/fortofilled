import { useState } from 'react';
import type { Product } from '../types';

export const PRODUCT_PHOTO_BY_ID: Record<string, string> = {
  'prd-1': './images/prod_beras_ramos_1798411541957.jpg',
  'prd-2': './images/prod_minyak_goreng_1798411542421.jpg',
  'prd-3': './images/prod_gula_pasir_1798411541257.jpg',
  'prd-4': './images/prod_telur_ayam_1798411542796.jpg',
  'prd-5': './images/prod_tepung_terigu_1798413834860.jpg',
  'prd-6': './images/prod_air_mineral_1798413835577.jpg',
  'prd-7': './images/prod_teh_melati_1798413836371.jpg',
  'prd-8': './images/prod_susu_uht_1798411544666.jpg',
  'prd-9': './images/prod_kopi_susu_1798413836122.jpg',
  'prd-10': './images/prod_mie_goreng_pack_1798415316484.jpg',
  'prd-11': './images/prod_mie_soto_1798413836081.jpg',
  'prd-12': './images/prod_kecap_manis_1798413836828.jpg',
  'prd-13': './images/prod_saus_sambal_1798414400507.jpg',
  'prd-14': './images/prod_keripik_kentang_1798414400575.jpg',
  'prd-15': './images/prod_biskuit_mentega_1798414401040.jpg',
  'prd-16': './images/prod_cokelat_kacang_1798414400662.jpg',
  'prd-17': './images/prod_sabun_piring_1798414612695.jpg',
  'prd-18': './images/prod_deterjen_bubuk_1798414613987.jpg',
  'prd-19': './images/prod_sabun_mandi_1798414614310.jpg',
  'prd-20': './images/prod_tisu_wajah_1798414613219.jpg',
};

/**
 * Matches a product name (lowercase) to a crisp bespoke vector illustration
 * so every grocery SKU has a distinct, recognizable visual even without a photo.
 */
function renderProductIllustration(nameLower: string) {
  // Tepung Terigu
  if (nameLower.includes('tepung') || nameLower.includes('terigu')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f4f3ef" />
        <ellipse cx="60" cy="96" rx="28" ry="5" fill="#d6d3cd" />
        <path d="M35 30 L85 30 L89 92 Q89 96 84 96 L36 96 Q31 96 31 92 Z" fill="#fefcf6" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M35 30 Q47 22 60 28 Q73 22 85 30 Z" fill="#e7e1d3" stroke="#cbd5e1" strokeWidth="1.2" />
        <rect x="33" y="48" width="54" height="30" fill="#1d4ed8" opacity="0.1" />
        <path d="M60 76 V50 M60 56 L53 51 M60 56 L67 51 M60 63 L52 58 M60 63 L68 58 M60 70 L53 66 M60 70 L67 66" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <rect x="44" y="83" width="32" height="5" rx="2" fill="#1d4ed8" opacity="0.65" />
      </svg>
    );
  }

  // Air Mineral
  if (nameLower.includes('air') || nameLower.includes('mineral')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f1f5f9" />
        <ellipse cx="60" cy="100" rx="19" ry="4" fill="#cbd5e1" />
        <rect x="52" y="18" width="16" height="9" rx="2" fill="#0284c7" />
        <path d="M53 27 H67 L74 42 Q76 46 76 52 V92 Q76 99 68 99 H52 Q44 99 44 92 V52 Q44 46 46 42 Z" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1.8" />
        <path d="M48 54 V90" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
        <rect x="44" y="56" width="32" height="22" fill="#0284c7" opacity="0.85" />
        <path d="M44 68 Q52 63 60 68 T76 68" stroke="#bae6fd" strokeWidth="2" fill="none" />
      </svg>
    );
  }

  // Teh Kotak / Teh Botol
  if (nameLower.includes('teh')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f5f3ee" />
        <ellipse cx="60" cy="99" rx="24" ry="4.5" fill="#d6d3cd" />
        <rect x="66" y="15" width="4" height="24" rx="1.5" transform="rotate(14 66 15)" fill="#047857" />
        <rect x="38" y="34" width="44" height="63" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
        <path d="M38 56 H82 V84 H38 Z" fill="#b45309" opacity="0.88" />
        <path d="M52 72 Q60 59 68 65 Q64 78 52 72 Z" fill="#fef3c7" />
        <path d="M54 71 Q60 67 65 66" stroke="#b45309" strokeWidth="1.4" fill="none" />
        <rect x="46" y="42" width="28" height="6" rx="2" fill="#047857" opacity="0.7" />
      </svg>
    );
  }

  // Kopi Susu Kaleng
  if (nameLower.includes('kopi')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f4f2ef" />
        <ellipse cx="60" cy="98" rx="21" ry="4.5" fill="#d6d3cd" />
        <rect x="40" y="28" width="40" height="68" rx="6" fill="#78350f" />
        <rect x="40" y="50" width="40" height="26" fill="#f5e6d3" />
        <ellipse cx="60" cy="29" rx="19" ry="4" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
        <ellipse cx="60" cy="63" rx="9" ry="6" transform="rotate(-25 60 63)" fill="#451a03" />
        <path d="M54 67 Q60 63 66 59" stroke="#f5e6d3" strokeWidth="1.5" fill="none" />
        <rect x="46" y="34" width="4" height="54" rx="2" fill="#ffffff" opacity="0.22" />
      </svg>
    );
  }

  // Mie Kuah / Soto
  if (nameLower.includes('mie kuah') || nameLower.includes('soto') || nameLower.includes('kuah')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f5f4ef" />
        <ellipse cx="60" cy="96" rx="31" ry="5" fill="#d6d3cd" />
        <path d="M22 52 H98 Q94 92 60 92 Q26 92 22 52 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.8" />
        <ellipse cx="60" cy="52" rx="38" ry="12" fill="#f59e0b" stroke="#d97706" strokeWidth="1.4" />
        <path d="M35 50 Q42 44 49 50 T63 50 T77 50 T87 50" stroke="#fef3c7" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <path d="M38 56 Q46 51 54 56 T70 56 T82 55" stroke="#fde68a" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <circle cx="48" cy="49" r="5" fill="#fef08a" stroke="#eab308" strokeWidth="1.2" />
        <circle cx="71" cy="48" r="3" fill="#16a34a" />
        <circle cx="64" cy="46" r="2.2" fill="#dc2626" />
        <path d="M47 34 Q44 27 48 21 M60 32 Q57 25 61 19 M73 34 Q70 27 74 21" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // Kecap Manis
  if (nameLower.includes('kecap')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f4f3f2" />
        <ellipse cx="60" cy="100" rx="19" ry="4" fill="#d4d4d8" />
        <rect x="53" y="16" width="14" height="10" rx="2" fill="#dc2626" />
        <path d="M54 26 H66 L69 44 L74 52 V93 Q74 99 67 99 H53 Q46 99 46 93 V52 L51 44 Z" fill="#1c1917" />
        <rect x="47" y="57" width="26" height="26" rx="2" fill="#fef3c7" />
        <circle cx="60" cy="70" r="7" fill="#dc2626" />
        <path d="M50 53 V90" stroke="#ffffff" strokeWidth="2" opacity="0.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Saus Sambal
  if (nameLower.includes('sambal') || nameLower.includes('saus')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f7f2f2" />
        <ellipse cx="60" cy="100" rx="18" ry="4" fill="#e5d5d5" />
        <rect x="53" y="16" width="14" height="11" rx="2" fill="#991b1b" />
        <path d="M54 27 H66 L70 46 Q74 52 74 58 V93 Q74 99 67 99 H53 Q46 99 46 93 V58 Q46 52 50 46 Z" fill="#dc2626" />
        <rect x="47" y="59" width="26" height="24" rx="2" fill="#fef9c3" />
        <path d="M54 75 Q60 63 66 71 Q62 79 54 75 Z" fill="#b91c1c" />
        <path d="M51 54 V88" stroke="#fca5a5" strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
      </svg>
    );
  }

  // Keripik Kentang
  if (nameLower.includes('keripik') || nameLower.includes('chip')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f6f4ef" />
        <ellipse cx="60" cy="99" rx="27" ry="4.5" fill="#dcd7cc" />
        <path d="M32 22 L88 22 L84 95 L36 95 Z" fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />
        <path d="M32 22 L38 28 L44 22 L50 28 L56 22 L62 28 L68 22 L74 28 L80 22 L88 22" fill="#d97706" />
        <ellipse cx="60" cy="60" rx="18" ry="14" fill="#fde68a" stroke="#ca8a04" strokeWidth="1.4" />
        <circle cx="54" cy="57" r="2" fill="#ca8a04" />
        <circle cx="65" cy="63" r="1.6" fill="#ca8a04" />
        <rect x="41" y="34" width="38" height="8" rx="3" fill="#dc2626" />
      </svg>
    );
  }

  // Biskuit Mentega
  if (nameLower.includes('biskuit') || nameLower.includes('cookie')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f3f4f7" />
        <ellipse cx="60" cy="97" rx="32" ry="5" fill="#d1d5db" />
        <rect x="28" y="38" width="64" height="54" rx="8" fill="#1e3a8a" />
        <rect x="26" y="32" width="68" height="12" rx="4" fill="#2563eb" />
        <circle cx="60" cy="68" r="17" fill="#fbbf24" stroke="#d97706" strokeWidth="2" />
        <circle cx="54" cy="63" r="1.8" fill="#92400e" />
        <circle cx="65" cy="63" r="1.8" fill="#92400e" />
        <circle cx="54" cy="73" r="1.8" fill="#92400e" />
        <circle cx="65" cy="73" r="1.8" fill="#92400e" />
        <circle cx="60" cy="68" r="1.6" fill="#92400e" />
      </svg>
    );
  }

  // Cokelat Batang
  if (nameLower.includes('cokelat') || nameLower.includes('coklat')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f4f1f0" />
        <ellipse cx="60" cy="98" rx="28" ry="4.5" fill="#d6d0ce" />
        <g transform="rotate(-12 60 60)">
          <rect x="38" y="18" width="44" height="78" rx="4" fill="#5c2d16" />
          <rect x="43" y="23" width="15" height="14" rx="2" fill="#7c3f20" />
          <rect x="62" y="23" width="15" height="14" rx="2" fill="#7c3f20" />
          <rect x="43" y="40" width="15" height="14" rx="2" fill="#7c3f20" />
          <rect x="62" y="40" width="15" height="14" rx="2" fill="#7c3f20" />
          <rect x="36" y="48" width="48" height="48" rx="3" fill="#b45309" />
          <rect x="36" y="48" width="48" height="9" fill="#f59e0b" />
          <circle cx="60" cy="74" r="11" fill="#451a03" />
        </g>
      </svg>
    );
  }

  // Sabun Cuci Piring
  if (nameLower.includes('cuci piring') || nameLower.includes('piring')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f0f6f2" />
        <ellipse cx="60" cy="99" rx="26" ry="4.5" fill="#cde0d5" />
        <rect x="70" y="18" width="10" height="12" rx="2" transform="rotate(30 75 24)" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
        <path d="M35 28 H68 L84 42 L88 92 Q88 98 81 98 H39 Q32 98 32 92 Z" fill="#16a34a" />
        <ellipse cx="60" cy="64" rx="18" ry="18" fill="#fef08a" />
        <circle cx="60" cy="64" r="12" fill="#a3e635" stroke="#65a30d" strokeWidth="1.4" />
        <circle cx="48" cy="40" r="4" fill="#bbf7d0" opacity="0.8" />
        <circle cx="41" cy="48" r="2.5" fill="#bbf7d0" opacity="0.7" />
      </svg>
    );
  }

  // Deterjen Bubuk
  if (nameLower.includes('deterjen') || nameLower.includes('detergen')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f0f4f8" />
        <ellipse cx="60" cy="99" rx="28" ry="4.5" fill="#cbd5e1" />
        <rect x="30" y="24" width="60" height="72" rx="6" fill="#1d4ed8" />
        <rect x="30" y="24" width="60" height="16" rx="4" fill="#2563eb" />
        <circle cx="60" cy="64" r="19" fill="#eff6ff" />
        <circle cx="53" cy="59" r="5" fill="#93c5fd" opacity="0.8" />
        <circle cx="66" cy="67" r="7" fill="#60a5fa" opacity="0.85" />
        <circle cx="63" cy="55" r="3" fill="#ffffff" />
      </svg>
    );
  }

  // Sabun Mandi Batang
  if (nameLower.includes('sabun')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f3f5f4" />
        <ellipse cx="60" cy="92" rx="33" ry="6" fill="#d1dbd6" />
        <rect x="26" y="42" width="68" height="44" rx="18" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
        <rect x="32" y="47" width="56" height="34" rx="13" fill="#d1fae5" opacity="0.7" />
        <circle cx="42" cy="30" r="6" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1.2" />
        <circle cx="76" cy="28" r="4" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1.2" />
        <circle cx="86" cy="38" r="3" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1" />
      </svg>
    );
  }

  // Tisu Wajah
  if (nameLower.includes('tisu') || nameLower.includes('tissue')) {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="120" fill="#f4f5f7" />
        <ellipse cx="60" cy="96" rx="34" ry="5" fill="#d1d5db" />
        <path d="M44 50 Q48 22 60 32 Q74 18 76 50 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.4" />
        <rect x="24" y="48" width="72" height="44" rx="6" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="24" y="48" width="72" height="14" rx="4" fill="#0f766e" opacity="0.85" />
        <ellipse cx="60" cy="54" rx="18" ry="3.5" fill="#0f172a" opacity="0.2" />
        <rect x="34" y="72" width="52" height="6" rx="3" fill="#cbd5e1" />
      </svg>
    );
  }

  // Default clean generic retail box
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
      <rect width="120" height="120" fill="#f3f4f6" />
      <ellipse cx="60" cy="96" rx="28" ry="5" fill="#d1d5db" />
      <rect x="32" y="34" width="56" height="58" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
      <path d="M32 50 H88" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="52" y="34" width="16" height="16" fill="#047857" opacity="0.18" />
    </svg>
  );
}

interface ProductThumbnailProps {
  product: Pick<Product, 'id' | 'name' | 'category' | 'imageUrl'>;
  className?: string;
}

export function ProductThumbnail({ product, className = '' }: ProductThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedUrl = product.imageUrl || PRODUCT_PHOTO_BY_ID[product.id];

  if (resolvedUrl && !imgFailed) {
    return (
      <div className={`overflow-hidden bg-[#f4f5f6] ${className}`}>
        <img
          src={resolvedUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#f4f5f6] ${className}`}>
      {renderProductIllustration(product.name.toLowerCase())}
    </div>
  );
}
