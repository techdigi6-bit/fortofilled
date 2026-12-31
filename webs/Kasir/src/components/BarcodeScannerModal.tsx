import { useEffect, useRef, useState } from 'react';
import { Camera, Keyboard, ScanLine, X } from 'lucide-react';
import type { Product } from '../types';
import { playScanBeep } from '../utils/sound';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanCode: (code: string) => void;
  products: Product[];
}

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
};

export function BarcodeScannerModal({
  isOpen,
  onClose,
  onScanCode,
  products,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'unsupported' | 'denied'>('idle');
  const [manualCode, setManualCode] = useState('');
  const [lastScanned, setLastScanned] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    let rafId = 0;

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('unsupported');
        return;
      }
      setCameraState('starting');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState('active');

        const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
        if (Detector) {
          const detector = new Detector({
            formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code', 'upc_a'],
          });
          let cooldown = false;
          const tick = async () => {
            if (cancelled || !videoRef.current) return;
            if (!cooldown && videoRef.current.readyState >= 2) {
              try {
                const results = await detector.detect(videoRef.current);
                if (results.length > 0 && results[0].rawValue) {
                  const code = results[0].rawValue.trim();
                  cooldown = true;
                  setLastScanned(code);
                  playScanBeep(true);
                  onScanCode(code);
                  setTimeout(() => {
                    cooldown = false;
                  }, 1400);
                }
              } catch {
                // Keep scanning
              }
            }
            rafId = requestAnimationFrame(() => {
              void tick();
            });
          };
          void tick();
        }
      } catch {
        if (!cancelled) {
          setCameraState('denied');
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraState('idle');
      setLastScanned('');
    };
  }, [isOpen, onScanCode]);

  if (!isOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualCode.trim();
    if (!trimmed) return;
    setLastScanned(trimmed);
    onScanCode(trimmed);
    setManualCode('');
  };

  const quickSamples = products.filter((p) => p.stock > 0).slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ScanLine className="h-5 w-5 text-emerald-700" />
            <h2 id="scanner-modal-title" className="text-base font-semibold text-slate-900">
              Pemindai Barcode
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai barcode"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Camera viewport */}
          <div className="relative overflow-hidden rounded-lg bg-slate-900 aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${cameraState === 'active' ? 'block' : 'hidden'}`}
            />
            {cameraState === 'active' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-28 w-64 rounded-lg border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]">
                  <div className="mt-14 h-0.5 w-full bg-emerald-400" />
                </div>
              </div>
            )}
            {cameraState !== 'active' && (
              <div className="flex flex-col items-center gap-2 px-6 text-center text-slate-200">
                <Camera className="h-8 w-8 text-slate-400" />
                <p className="text-sm font-medium">
                  {cameraState === 'starting' && 'Membuka kamera perangkat...'}
                  {cameraState === 'denied' && 'Izin kamera tidak tersedia atau ditolak.'}
                  {cameraState === 'unsupported' && 'Browser tidak mendukung kamera di perangkat ini.'}
                  {cameraState === 'idle' && 'Kamera siap digunakan.'}
                </p>
                <p className="text-xs text-slate-400">
                  Anda tetap bisa memakai scanner USB/Bluetooth (otomatis terdeteksi) atau ketik barcode di bawah.
                </p>
              </div>
            )}
          </div>

          {lastScanned && (
            <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
              <span>Terpindai terakhir:</span>
              <span className="font-mono font-semibold">{lastScanned}</span>
            </div>
          )}

          {/* Manual barcode input */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label htmlFor="modal-barcode-input" className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Keyboard className="h-3.5 w-3.5" />
              Input barcode manual / scanner USB
            </label>
            <div className="flex gap-2">
              <input
                id="modal-barcode-input"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Contoh: 8992761111014"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
              <button
                type="submit"
                className="whitespace-nowrap shrink-0 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
              >
                Tambahkan
              </button>
            </div>
          </form>

          {/* Quick test scan */}
          {quickSamples.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <p className="mb-2 text-xs font-medium text-slate-500">Simulasi scan cepat produk tersedia</p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {quickSamples.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setLastScanned(p.barcode);
                      onScanCode(p.barcode);
                    }}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs transition-colors hover:border-emerald-600 hover:bg-emerald-50/50"
                  >
                    <span className="truncate pr-2 font-medium text-slate-800">{p.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">{p.barcode.slice(-5)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
