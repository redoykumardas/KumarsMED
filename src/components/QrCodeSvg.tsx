import React, { useMemo } from 'react';
import QRCode from 'qrcode';

export function QrCodeSvg({
  value,
  size = 128,
  label = 'QR Code',
  fgColor = '#111827',
  bgColor = '#FFFFFF',
}: {
  value: string;
  size?: number;
  label?: string;
  fgColor?: string;
  bgColor?: string;
}) {
  const qr = useMemo(() => {
    try {
      return QRCode.create(value || 'https://kumarsmed.com', {
        errorCorrectionLevel: 'M',
      });
    } catch {
      return null;
    }
  }, [value]);

  if (!qr) {
    return (
      <div
        style={{ width: size, height: size }}
        className="border border-stone-200 bg-white rounded-lg flex items-center justify-center text-[10px] text-stone-400"
      >
        QR unavailable
      </div>
    );
  }

  const moduleCount = qr.modules.size;
  const margin = 2;
  const total = moduleCount + margin * 2;
  const paths: string[] = [];

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        paths.push(`M${col + margin},${row + margin}h1v1h-1z`);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className="block shrink-0 rounded-md border border-stone-200 bg-white"
    >
      <rect width={total} height={total} fill={bgColor} />
      <path d={paths.join('')} fill={fgColor} />
    </svg>
  );
}
