/* ============================================================
   PpdbTutorialModal.jsx — Modal Pilihan Platform Video Tutorial
   Pendaftaran PPDB (YouTube, Instagram, TikTok) + Helper Aman.
   ============================================================ */

import { useEffect } from 'react';
import { buildCommitteeWhatsappUrl } from '../../utils/ppdbPacketPdf';

export function sanitizeExternalVideoUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export function getConfiguredTutorialLinks(tutorialVideos = {}) {
  const platforms = [
    {
      key: 'youtube',
      label: 'YouTube',
      subtitle: 'Tonton panduan lengkap via YouTube',
      accent: '#DC2626',
      bg: '#FEF2F2',
      border: '#FECACA',
    },
    {
      key: 'instagram',
      label: 'Instagram Reels',
      subtitle: 'Tonton panduan singkat di Instagram',
      accent: '#C026D3',
      bg: '#FDF4FF',
      border: '#F5D0FE',
    },
    {
      key: 'tiktok',
      label: 'TikTok',
      subtitle: 'Tonton panduan cepat di TikTok',
      accent: '#0F172A',
      bg: '#F1F5F9',
      border: '#CBD5E1',
    },
  ];

  return platforms
    .map((item) => ({
      ...item,
      url: sanitizeExternalVideoUrl(tutorialVideos?.[item.key]),
    }))
    .filter((item) => Boolean(item.url));
}

function PlatformIcon({ platformKey }) {
  if (platformKey === 'youtube') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
        <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (platformKey === 'instagram') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

export function PlayCircleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function PpdbTutorialModal({
  isOpen,
  onClose,
  tutorialVideos,
  contactWhatsapp,
  onStartForm,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const links = getConfiguredTutorialLinks(tutorialVideos);
  const waUrl = buildCommitteeWhatsappUrl(
    contactWhatsapp || '081225040404',
    'Halo Panitia PPDB SMK Muhammadiyah 04 Bangsri, saya ingin meminta panduan cara mendaftar online.'
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ppdb-tutorial-modal-title"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 650,
        background: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          background: '#FFFFFF',
          borderRadius: '18px',
          border: '1px solid #CBD5E1',
          boxShadow: '0 24px 54px -16px rgba(15, 23, 42, 0.35)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            background: '#EFF6FF',
            borderBottom: '1px solid #DBEAFE',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#1D4ED8',
                marginBottom: '4px',
              }}
            >
              Panduan Video SPMB / PPDB
            </div>
            <h3
              id="ppdb-tutorial-modal-title"
              style={{
                margin: 0,
                fontSize: '1.15rem',
                fontWeight: 800,
                color: '#0F254A',
                lineHeight: 1.3,
              }}
            >
              Tutorial Cara Pendaftaran Online
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela tutorial"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#475569',
              fontSize: '1.1rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 22px' }}>
          {links.length > 0 ? (
            <>
              <p style={{ margin: '0 0 14px', fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                Pilih aplikasi yang paling nyaman di HP kamu untuk menonton video panduan mengisi formulir pendaftaran (dibuka di tab baru agar pengisian tidak terganggu):
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {links.map((item) => (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onClose}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '13px 15px',
                      borderRadius: '12px',
                      border: `1.5px solid ${item.border}`,
                      background: item.bg,
                      color: '#0F172A',
                      textDecoration: 'none',
                      transition: 'transform 150ms ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: '#FFFFFF',
                          color: item.accent,
                          border: `1px solid ${item.border}`,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <PlatformIcon platformKey={item.key} />
                      </span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0F254A' }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1D4ED8', flexShrink: 0 }}>
                      Tonton &rarr;
                    </span>
                  </a>
                ))}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.88rem',
                  color: '#334155',
                  lineHeight: 1.6,
                }}
              >
                Link video tutorial pendaftaran (YouTube / Instagram / TikTok) sedang disiapkan oleh Panitia PPDB. Pengisian formulir tetap sangat mudah karena sudah dipandu 4 langkah singkat langsung di layar (± 2 menit).
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {onStartForm && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onStartForm();
                    }}
                    style={{
                      flex: '1 1 160px',
                      minHeight: '44px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      background: '#1D4ED8',
                      color: '#FFFFFF',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                    }}
                  >
                    Isi Formulir Sekarang &rarr;
                  </button>
                )}
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: '1 1 150px',
                      minHeight: '44px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      background: '#FFFFFF',
                      color: '#0F766E',
                      border: '1px solid #99F6E4',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textDecoration: 'none',
                    }}
                  >
                    Tanya Panitia via WA
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
