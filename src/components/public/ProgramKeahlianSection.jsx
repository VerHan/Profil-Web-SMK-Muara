/* ============================================================
   ProgramKeahlianSection.jsx — Showcase 4 Program Keahlian
   Terdiri dari dua bagian kontras:
   1. Banner Pengantar Biru dengan dekorasi SVG wave & blob
      serta ilustrasi flat vector 4 kejuruan (berjilbab).
   2. Empat spread jurusan card-less di atas kanvas putih
      dengan ritme hampir satu layar penuh di laptop & tablet.
   ============================================================ */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { JURUSAN_LIST } from '../../config/constants';
import ScrollReveal from '../shared/ScrollReveal';
import jurusanIndustryProsCutout from '../../assets/images/jurusan_industry_pros_cutout.webp';

function JurusanMediaFigure({ jurusan, isFirst }) {
  const gallery =
    Array.isArray(jurusan.images) && jurusan.images.length > 0
      ? jurusan.images
      : [
          {
            src: jurusan.image,
            alt: `Kegiatan Praktik Siswa ${jurusan.name}`,
            label: `Laboratorium & Bengkel ${jurusan.name}`,
          },
        ];
  const hasMultiple = gallery.length > 1;
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!hasMultiple || paused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % gallery.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [hasMultiple, paused, gallery.length]);

  const activeSlide = gallery[activeIdx] || gallery[0];

  return (
    <figure
      className="jurusan-media-figure"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {gallery.map((item, idx) => (
        <img
          key={item.src}
          src={item.src}
          alt={item.alt || `Kegiatan Praktik Siswa ${jurusan.name}`}
          referrerPolicy="no-referrer"
          loading={isFirst && idx === 0 ? 'eager' : 'lazy'}
          decoding="async"
          className={
            hasMultiple
              ? `jurusan-media-crossfade${idx === activeIdx ? ' is-active' : ''}`
              : undefined
          }
          style={hasMultiple ? { objectPosition: 'center 18%' } : undefined}
        />
      ))}

      <figcaption className="jurusan-media-caption">
        <div className="jurusan-media-caption-row">
          <div>
            <span>Fasilitas Praktik · {jurusan.shortName}</span>
            <strong>{activeSlide.label || `Laboratorium & Bengkel ${jurusan.name}`}</strong>
          </div>
          {hasMultiple && (
            <div className="jurusan-media-switcher" role="group" aria-label={`Pilih foto ${jurusan.shortName}`}>
              {gallery.map((item, idx) => (
                <button
                  key={item.src}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Tampilkan foto ${idx + 1}: ${item.label || jurusan.shortName}`}
                  aria-pressed={idx === activeIdx}
                  className={`jurusan-media-dot-btn${idx === activeIdx ? ' is-active' : ''}`}
                />
              ))}
            </div>
          )}
        </div>
      </figcaption>
    </figure>
  );
}

function stripLeadingEmoji(text = '') {
  return String(text).replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\s]+/u, '').trim();
}

export default function ProgramKeahlianSection({
  titlePrefix = 'Keahlian Presisi untuk',
  titleAccent = 'Masa Depan Industri',
  subtitle = 'Empat bidang kejuruan unggulan dengan kurikulum berbasis industri modern, fasilitas bengkel standar APM, dan sertifikasi kompetensi nasional.',
  topWaveColor = '#F8FAFC',
}) {
  const navigate = useNavigate();

  const scrollToJurusan = (id) => {
    const el = document.getElementById(`jurusan-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section
      className="jurusan-editorial-section"
      aria-label="Program Keahlian Unggulan"
    >
      {/* 1. BANNER PENGANTAR BIRU DENGAN SCULPTED MULTI-LAYER WAVE & ILUSTRASI INDUSTRI */}
      <div className="jurusan-intro-wave-band">
        {/* Top wave berlapis: transisi halus dari section sebelumnya ke kanvas biru */}
        <svg
          className="jurusan-wave-top"
          viewBox="0 0 1440 108"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,0 L1440,0 L1440,40 C1245,98 1030,86 815,44 C595,0 325,8 0,68 Z"
            fill="rgba(191, 219, 254, 0.22)"
          />
          <path
            d="M0,0 L1440,0 L1440,26 C1250,74 1035,66 805,30 C570,-8 310,4 0,48 Z"
            fill="rgba(255, 255, 255, 0.14)"
          />
          <path
            d="M0,0 L1440,0 L1440,18 C1260,54 1040,56 790,26 C540,-4 285,0 0,34 Z"
            fill={topWaveColor}
          />
        </svg>

        {/* Subtle geometric ambient lines, radial sheen & ring */}
        <div className="jurusan-banner-grid-bg" aria-hidden="true" />
        <div className="jurusan-banner-glow" aria-hidden="true" />
        <span className="jurusan-banner-ring-left" aria-hidden="true" />

        <div className="jurusan-intro-inner">
          {/* Kolom Teks Putih Kontras Tinggi */}
          <div className="jurusan-intro-copy">
            <ScrollReveal animation="slide-left" duration={1500} threshold={0.08}>
              <p className="jurusan-intro-kicker">
                Program Keahlian Unggulan
              </p>
              <h2 className="jurusan-intro-headline">
                {titlePrefix}{' '}
                <span className="jurusan-intro-accent">{titleAccent}.</span>
              </h2>
              <p className="jurusan-intro-desc">
                {subtitle}
              </p>

              {/* Tombol Lompat Cepat Interaktif ke 4 Jurusan */}
              <div className="jurusan-jump-row" role="navigation" aria-label="Pilih program keahlian">
                {JURUSAN_LIST.map((jurusan) => (
                  <button
                    key={jurusan.id}
                    type="button"
                    onClick={() => scrollToJurusan(jurusan.id)}
                    className="jurusan-jump-btn"
                  >
                    {jurusan.shortName}
                  </button>
                ))}
              </div>
            </ScrollReveal>
          </div>

          {/* Kolom Ilustrasi Flat Vector Profesional Industri Dewasa */}
          <div className="jurusan-intro-art">
            <ScrollReveal animation="slide-right" duration={1650} delay={180} threshold={0.08}>
              <div className="jurusan-art-stage">
                <svg
                  className="jurusan-art-blob"
                  viewBox="0 0 560 460"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M466,76 C538,136 564,252 518,342 C472,432 346,466 228,444 C110,422 2,340 8,230 C14,120 130,22 250,10 C370,-2 394,16 466,76 Z"
                    fill="rgba(255, 255, 255, 0.13)"
                  />
                  <path
                    d="M424,118 C482,166 502,256 460,330 C418,404 316,426 220,408 C124,390 48,322 54,236 C60,150 156,74 252,62 C348,50 366,70 424,118 Z"
                    fill="rgba(147, 197, 253, 0.22)"
                  />
                  <circle cx="96" cy="108" r="15" stroke="rgba(191, 219, 254, 0.56)" strokeWidth="2.8" />
                  <circle cx="492" cy="78" r="8" fill="rgba(147, 197, 253, 0.68)" />
                </svg>

                <img
                  src={jurusanIndustryProsCutout}
                  alt="Ilustrasi tenaga profesional industri dewasa bidang otomotif, teknik sepeda motor, kelistrikan, dan desain komunikasi visual"
                  className="jurusan-banner-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Bottom wave berlapis sutra: mengalir halus ke kanvas putih 4 jurusan */}
        <svg
          className="jurusan-wave-bottom"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,78 C210,14 475,18 765,78 C1030,132 1260,108 1440,36 L1440,160 L0,160 Z"
            fill="rgba(147, 197, 253, 0.22)"
          />
          <path
            d="M0,98 C240,152 520,126 835,66 C1095,16 1285,36 1440,86 L1440,160 L0,160 Z"
            fill="rgba(255, 255, 255, 0.24)"
          />
          <path
            d="M0,104 C260,42 525,68 790,104 C1045,138 1265,118 1440,66 L1440,160 L0,160 Z"
            fill="rgba(255, 255, 255, 0.56)"
          />
          <path
            d="M0,116 C255,64 525,84 805,118 C1060,148 1270,132 1440,86 L1440,160 L0,160 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>

      {/* 2. EMPAT SPREAD JURUSAN — Card-less Open Editorial Zig-Zag */}
      <div className="jurusan-spreads-wrap">
        <div className="jurusan-spread-list">
          {JURUSAN_LIST.map((jurusan, origIndex) => {
            const isImageLeft = origIndex % 2 === 0;
            const isLast = origIndex === JURUSAN_LIST.length - 1;
            const certText = stripLeadingEmoji(jurusan.certBadge || 'Standar Kompetensi BNSP');
            const employmentText = stripLeadingEmoji(jurusan.employmentRate || '94% Siap Kerja');

            return (
              <article
                id={`jurusan-${jurusan.id}`}
                key={jurusan.id}
                className={`jurusan-spread-row${isImageLeft ? ' is-image-left' : ''}${isLast ? ' is-last' : ''}`}
              >
                {/* Kolom Foto Bersih Tanpa Card Box (dengan halo geometris biru lembut) */}
                <div className="jurusan-spread-media-col">
                  <ScrollReveal
                    animation={isImageLeft ? 'slide-left' : 'slide-right'}
                    duration={1650}
                    threshold={0.08}
                  >
                    <div className="jurusan-media-stage">
                      <span className="jurusan-media-halo" aria-hidden="true" />
                      <span className="jurusan-media-ring" aria-hidden="true" />
                      <span className="jurusan-media-dot" aria-hidden="true" />

                      <JurusanMediaFigure jurusan={jurusan} isFirst={origIndex === 0} />
                    </div>
                  </ScrollReveal>
                </div>

                {/* Kolom Informasi Langsung di Atas Kanvas (Zero Card!) */}
                <div className="jurusan-spread-info-col">
                  <ScrollReveal
                    animation={isImageLeft ? 'slide-right' : 'slide-left'}
                    duration={1700}
                    delay={200}
                    threshold={0.08}
                  >
                    <div>
                      <div className="jurusan-spread-meta">
                        <span className="jurusan-spread-index">0{origIndex + 1}</span>
                        <span aria-hidden="true" className="jurusan-meta-sep">·</span>
                        <span>{jurusan.badge}</span>
                        <span aria-hidden="true" className="jurusan-meta-sep">·</span>
                        <span className="jurusan-spread-cert">{certText}</span>
                      </div>

                      <h3 className="jurusan-spread-title">
                        {jurusan.name}{' '}
                        <span style={{ color: '#1D4ED8' }}>({jurusan.shortName})</span>
                      </h3>

                      <p className="jurusan-spread-desc">
                        {jurusan.description}
                      </p>
                    </div>
                  </ScrollReveal>

                  {/* Kompetensi 2×2 Card-less & CTA */}
                  <ScrollReveal
                    animation="slide-up"
                    duration={1450}
                    delay={380}
                    threshold={0.08}
                  >
                    <div>
                      <div className="jurusan-spread-sublabel">
                        Fokus Kompetensi Utama
                      </div>

                      <ul className="jurusan-spread-highlights">
                        {jurusan.highlights.map((item, idx) => (
                          <li key={idx} className="jurusan-highlight-item">
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#1D4ED8"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{ flexShrink: 0, marginTop: '2px' }}
                              aria-hidden="true"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="jurusan-spread-actions">
                        <button
                          type="button"
                          onClick={() => navigate(`/kejuruan/${jurusan.id}`)}
                          className="hero-cta-primary jurusan-detail-btn"
                        >
                          <span>Lihat Detail {jurusan.shortName}</span>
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

                        <span className="jurusan-spread-employment">
                          {employmentText}
                        </span>
                      </div>
                    </div>
                  </ScrollReveal>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
