import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeVisualProps {
  payload: string;
  size?: number;
  alt?: string;
}

export function QrCodeVisual({
  payload,
  size = 200,
  alt = 'Kode QRIS Pembayaran',
}: QrCodeVisualProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      width: size,
      margin: 2,
      color: { dark: '#111827', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [payload, size]);

  if (error) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600"
      >
        Kode QR gagal dibuat. Silakan gunakan konfirmasi manual.
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="animate-pulse rounded-lg bg-slate-100"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      referrerPolicy="no-referrer"
      className="block rounded-md border border-slate-200 bg-white"
    />
  );
}
