import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeVisualProps {
  value: string;
  height?: number;
  width?: number;
  fontSize?: number;
  displayValue?: boolean;
  className?: string;
}

export function BarcodeVisual({
  value,
  height = 44,
  width = 1.4,
  fontSize = 11,
  displayValue = true,
  className = '',
}: BarcodeVisualProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value.trim()) return;
    try {
      const isEan13 = /^\d{13}$/.test(value.trim());
      JsBarcode(svgRef.current, value.trim(), {
        format: isEan13 ? 'EAN13' : 'CODE128',
        height,
        width,
        fontSize,
        displayValue,
        margin: 4,
        background: '#ffffff',
        lineColor: '#111827',
        font: 'JetBrains Mono, monospace',
      });
    } catch {
      try {
        JsBarcode(svgRef.current, value.trim(), {
          format: 'CODE128',
          height,
          width,
          fontSize,
          displayValue,
          margin: 4,
          background: '#ffffff',
          lineColor: '#111827',
        });
      } catch {
        // Ignore unrenderable strings gracefully
      }
    }
  }, [value, height, width, fontSize, displayValue]);

  return (
    <svg
      ref={svgRef}
      aria-label={`Barcode ${value}`}
      className={`max-w-full ${className}`}
    />
  );
}
