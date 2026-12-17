/* ============================================================
   SmkLogoEmblem.jsx — Emblem Resmi SMK Muhammadiyah 04 Bangsri
   Menggunakan logo resmi sekolah dengan dukungan permukaan terang
   (multiply blend) maupun permukaan gelap (medalion putih bersih).
   ============================================================ */

import { useState } from 'react';

export const SMK_OFFICIAL_LOGO_URL = '/assets/aistudio/logo_smk.jpg_5686cd19.jpeg';

export default function SmkLogoEmblem({
  size = 'md',
  surface = 'light',
  className = '',
  style = {},
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeMap = {
    sm: 38,
    md: 48,
    lg: 84,
    intro: 136,
    hero: 152,
  };

  const dimension = typeof size === 'number' ? size : (sizeMap[size] || sizeMap.md);
  const isDarkSurface = surface === 'dark';

  if (imgFailed) {
    return (
      <div
        className={className}
        aria-label="Logo SMK Muhammadiyah 04 Bangsri"
        style={{
          width: `${dimension}px`,
          height: `${dimension}px`,
          borderRadius: '14px',
          background: '#1D4ED8',
          color: '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 800,
          fontSize: `${Math.max(13, Math.round(dimension * 0.34))}px`,
          letterSpacing: '-0.03em',
          flexShrink: 0,
          ...style,
        }}
      >
        M4
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{
        width: `${dimension}px`,
        height: `${dimension}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        borderRadius: isDarkSurface ? '50%' : '0',
        background: isDarkSurface ? '#FFFFFF' : 'transparent',
        padding: isDarkSurface ? `${Math.max(4, Math.round(dimension * 0.09))}px` : 0,
        border: isDarkSurface ? '1px solid rgba(255, 255, 255, 0.25)' : 'none',
        boxShadow: isDarkSurface ? '0 8px 24px rgba(15, 23, 42, 0.24)' : 'none',
        ...style,
      }}
    >
      <img
        src={SMK_OFFICIAL_LOGO_URL}
        alt="Logo Resmi SMK Muhammadiyah 04 Bangsri - Jepara"
        referrerPolicy="no-referrer"
        decoding="async"
        onError={() => setImgFailed(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
          mixBlendMode: isDarkSurface ? 'normal' : 'multiply',
          userSelect: 'none',
        }}
      />
    </div>
  );
}
