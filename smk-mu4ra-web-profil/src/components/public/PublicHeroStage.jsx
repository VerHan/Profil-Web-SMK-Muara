/* ============================================================
   PublicHeroStage.jsx — Hero Landing Page Beranda & Profil
   Animasi 2 tahap (compositor-only, zero layout shift):
   1. Pertama muncul HANYA Logo Resmi SMK di tengah layar.
   2. Logo meluncur naik halus, lalu slogan, deskripsi, dan CTA
      muncul berurutan dengan tipografi institusional yang bersih.
   ============================================================ */

import { useEffect, useState } from 'react';
import SmkLogoEmblem from '../shared/SmkLogoEmblem';

export default function PublicHeroStage({
  kicker = 'SMK Muhammadiyah 04 Bangsri · Jepara',
  sloganPrefix = 'Berakhlak Mulia,',
  sloganAccent = 'Unggul Vokasi,',
  sloganSuffix = 'Siap Masa Depan.',
  description = 'Pendidikan kejuruan terakreditasi A dengan empat program keahlian standar industri dan kemitraan 35+ perusahaan nasional.',
  primaryCtaLabel = 'Jelajahi Profil Sekolah',
  onPrimaryCta,
  secondaryCtaLabel = 'Daftar PPDB Online',
  onSecondaryCta,
  facts = [
    'Akreditasi A BAN-SM',
    '4 Program Keahlian',
    '35+ Mitra Industri',
    'Berdiri 1997',
  ],
  onScrollHintClick,
}) {
  const [phase, setPhase] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'revealed';
    }
    return 'entering';
  });

  useEffect(() => {
    if (phase === 'revealed') return undefined;

    // Frame 1: Munculkan hanya Logo SMK terlebih dahulu
    const logoTimer = window.setTimeout(() => {
      setPhase((prev) => (prev === 'entering' ? 'logo' : prev));
    }, 60);

    // Frame 2: Setelah Logo tampil penuh sendiri, geser naik & hadirkan Slogan
    const revealTimer = window.setTimeout(() => {
      setPhase('revealed');
    }, 1250);

    const handleEarlyReveal = () => {
      setPhase('revealed');
    };

    window.addEventListener('scroll', handleEarlyReveal, { passive: true, once: true });

    return () => {
      window.clearTimeout(logoTimer);
      window.clearTimeout(revealTimer);
      window.removeEventListener('scroll', handleEarlyReveal);
    };
  }, [phase]);

  const isLogoVisible = phase === 'logo' || phase === 'revealed';
  const isRevealed = phase === 'revealed';

  return (
    <section
      className="public-hero-stage"
      onClick={() => {
        if (!isRevealed) setPhase('revealed');
      }}
      style={{
        minHeight: 'calc(100svh - var(--navbar-height))',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        padding: 'clamp(2rem, 5.5vw, 4.5rem) clamp(1rem, 4vw, 1.5rem) clamp(3.25rem, 6.5vw, 5rem)',
        textAlign: 'center',
        background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 48%, #F8FAFC 100%)',
        borderBottom: '1px solid #DBEAFE',
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural grid lines in soft blue tint — zero neon glow */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(29, 78, 216, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(29, 78, 216, 0.045) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, #000 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, #000 35%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: '880px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* TAHAP 1: Hanya Logo Resmi SMK Muncul di Tengah Layar, lalu Meluncur Halus ke Atas */}
        <div
          className={`hero-stage-logo ${isLogoVisible ? 'is-visible' : ''} ${isRevealed ? 'is-settled' : ''}`}
          style={{
            marginBottom: 'clamp(1.25rem, 3vw, 1.75rem)',
          }}
        >
          <SmkLogoEmblem size="hero" surface="light" className="hero-stage-emblem" />
        </div>

        {/* TAHAP 2: Garis Aksen Tipis + Kicker + Slogan Sekolah */}
        <div
          className={`hero-stage-slogan ${isRevealed ? 'is-revealed' : ''}`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
          }}
        >
          {/* Garis aksen tipis warna biru institusional */}
          <div
            aria-hidden="true"
            className={`hero-stage-rule ${isRevealed ? 'is-revealed' : ''}`}
            style={{
              width: '48px',
              height: '3px',
              borderRadius: '2px',
              background: '#1D4ED8',
              marginBottom: '1.1rem',
            }}
          />

          <p
            style={{
              margin: '0 0 0.85rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: '#1E40AF',
              letterSpacing: '0.01em',
            }}
          >
            {kicker}
          </p>

          <h1
            style={{
              margin: '0 0 1.1rem',
              fontSize: 'clamp(1.75rem, 5.2vw, 3.85rem)',
              fontWeight: 800,
              lineHeight: 1.14,
              letterSpacing: '-0.03em',
              color: '#0F172A',
              maxWidth: '780px',
              textWrap: 'balance',
            }}
          >
            {sloganPrefix}{' '}
            <span style={{ color: '#1D4ED8' }}>{sloganAccent}</span>{' '}
            {sloganSuffix}
          </h1>
        </div>

        {/* TAHAP 3: Deskripsi Singkat */}
        <div
          className={`hero-stage-desc ${isRevealed ? 'is-revealed' : ''}`}
          style={{ width: '100%' }}
        >
          <p
            style={{
              margin: '0 auto clamp(1.75rem, 3.5vw, 2.25rem)',
              maxWidth: '600px',
              fontSize: 'clamp(0.98rem, 1.8vw, 1.125rem)',
              lineHeight: 1.65,
              color: '#475569',
              fontWeight: 400,
            }}
          >
            {description}
          </p>
        </div>

        {/* TAHAP 4: CTA & Fakta Institusional (Unboxed Text) */}
        <div
          className={`hero-stage-actions ${isRevealed ? 'is-revealed' : ''}`}
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            className="pub-hero-cta-row"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: 'clamp(1.75rem, 4.5vw, 3rem)',
            }}
          >
            {primaryCtaLabel && onPrimaryCta && (
              <button
                type="button"
                onClick={onPrimaryCta}
                className="hero-cta-primary"
              >
                {primaryCtaLabel}
              </button>
            )}
            {secondaryCtaLabel && onSecondaryCta && (
              <button
                type="button"
                onClick={onSecondaryCta}
                className="hero-cta-secondary"
              >
                <span>{secondaryCtaLabel}</span>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </button>
            )}
          </div>

          {facts && facts.length > 0 && (
            <div
              style={{
                width: '100%',
                maxWidth: '720px',
                paddingTop: '1.25rem',
                borderTop: '1px solid #E2E8F0',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px 14px',
                fontSize: '0.8125rem',
                fontWeight: 500,
                color: '#64748B',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {facts.map((fact, index) => (
                <span
                  key={fact}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '14px' }}
                >
                  <span>{fact}</span>
                  {index < facts.length - 1 && (
                    <span aria-hidden="true" style={{ color: '#CBD5E1' }}>
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Scroll Cue — muncul setelah slogan selesai tampil */}
      {onScrollHintClick && (
        <button
          type="button"
          onClick={onScrollHintClick}
          aria-label="Gulir ke bagian profil sekolah"
          className={`hero-stage-scroll ${isRevealed ? 'is-revealed' : ''}`}
          style={{
            position: 'absolute',
            bottom: '1.25rem',
            left: '50%',
            width: '40px',
            height: '40px',
            borderRadius: '999px',
            border: '1px solid #E2E8F0',
            background: '#FFFFFF',
            color: '#64748B',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}
    </section>
  );
}
