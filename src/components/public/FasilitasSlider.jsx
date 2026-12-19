/* ============================================================
   FasilitasSlider.jsx — Slider Foto Tata Ruang & Fasilitas Kampus
   Menampilkan 5 fasilitas utama (Ruang Kelas, Masjid, Bengkel RPS,
   Lab Komputer, dan Aula) dengan vignette gelap di bawah gambar,
   deskripsi jelas, kontrol prev/next, tab cepat, dan swipe mobile.
   ============================================================ */

import { useState, useEffect, useRef, useCallback } from 'react';
import ruangKelasImg from '../../assets/images/fasilitas_ruang_kelas_1797635934567.jpg';
import masjidSekolahImg from '../../assets/images/fasilitas_masjid_sekolah_1797635935081.jpg';
import bengkelRpsImg from '../../assets/images/fasilitas_bengkel_rps_1797635935442.jpg';
import labKomputerImg from '../../assets/images/fasilitas_lab_komputer_1797635935780.jpg';
import aulaSekolahImg from '../../assets/images/fasilitas_aula_sekolah_1797635936623.jpg';

const FASILITAS_SLIDES = [
  {
    id: 'ruang-kelas',
    shortLabel: 'Ruang Kelas',
    category: 'Zona Akademik',
    title: 'Ruang Kelas Teori Nyaman & Terang',
    desc: 'Ruang belajar ber-AC dengan pencahayaan alami, proyektor interaktif, dan tata duduk ergonomis untuk suasana belajar yang fokus.',
    image: ruangKelasImg,
    alt: 'Ruang kelas teori modern SMK Muhammadiyah 04 Bangsri',
  },
  {
    id: 'masjid',
    shortLabel: 'Masjid',
    category: 'Sarana Ibadah',
    title: 'Masjid & Pusat Pembinaan Karakter',
    desc: 'Tempat sholat berjamaah, kajian keislaman, dan kegiatan pembiasaan akhlak mulia bagi seluruh warga sekolah.',
    image: masjidSekolahImg,
    alt: 'Masjid dan sarana ibadah SMK Muhammadiyah 04 Bangsri',
  },
  {
    id: 'bengkel-rps',
    shortLabel: 'Bengkel RPS',
    category: 'Praktik Kejuruan',
    title: 'Bengkel & Ruang Praktik Siswa (RPS)',
    desc: 'Dilengkapi car lift, bike lift, diagnostic scanner, dan perlengkapan standar industri untuk praktik otomotif serta kelistrikan.',
    image: bengkelRpsImg,
    alt: 'Bengkel dan Ruang Praktik Siswa otomotif SMK Muhammadiyah 04 Bangsri',
  },
  {
    id: 'lab-komputer',
    shortLabel: 'Lab Komputer',
    category: 'Teknologi & Kreatif',
    title: 'Laboratorium Komputer & Studio DKV',
    desc: 'Unit komputer spesifikasi grafis dan jaringan internet stabil untuk pembelajaran desain, multimedia, serta ujian berbasis digital.',
    image: labKomputerImg,
    alt: 'Laboratorium komputer dan desain SMK Muhammadiyah 04 Bangsri',
  },
  {
    id: 'aula',
    shortLabel: 'Aula',
    category: 'Kegiatan Sekolah',
    title: 'Aula Serbaguna & Ruang Pertemuan',
    desc: 'Ruang berkapasitas besar untuk seminar industri, workshop, rapat wali murid, wisuda, dan berbagai agenda resmi sekolah.',
    image: aulaSekolahImg,
    alt: 'Aula serbaguna SMK Muhammadiyah 04 Bangsri',
  },
];

const AUTO_SLIDE_MS = 5500;

export default function FasilitasSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const touchStartXRef = useRef(null);
  const total = FASILITAS_SLIDES.length;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const goToSlide = useCallback(
    (index) => {
      setActiveIndex(((index % total) + total) % total);
    },
    [total]
  );

  const handlePrev = useCallback(() => goToSlide(activeIndex - 1), [activeIndex, goToSlide]);
  const handleNext = useCallback(() => goToSlide(activeIndex + 1), [activeIndex, goToSlide]);

  useEffect(() => {
    if (isPaused || prefersReducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion, total]);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) handleNext();
      else handlePrev();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  };

  const navBtnStyle = {
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '44px',
    height: '44px',
    borderRadius: '999px',
    border: '1px solid rgba(255, 255, 255, 0.28)',
    background: 'rgba(15, 23, 42, 0.62)',
    backdropFilter: 'blur(8px)',
    color: '#FFFFFF',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'background 180ms ease, transform 180ms ease',
    zIndex: 4,
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Galeri Tata Ruang dan Fasilitas Kampus"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      style={{ outline: 'none' }}
    >
      {/* Main Slider Frame */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          borderRadius: '20px',
          overflow: 'hidden',
          background: '#0F172A',
          boxShadow: '0 24px 48px -18px rgba(15, 23, 42, 0.22)',
          border: '1px solid rgba(15, 23, 42, 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            transform: `translate3d(-${activeIndex * 100}%, 0, 0)`,
            transition: prefersReducedMotion
              ? 'none'
              : 'transform 560ms cubic-bezier(0.16, 1, 0.3, 1)',
            willChange: 'transform',
          }}
        >
          {FASILITAS_SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              aria-hidden={idx !== activeIndex}
              style={{
                position: 'relative',
                minWidth: '100%',
                aspectRatio: '16 / 9',
                minHeight: '300px',
                maxHeight: '580px',
                background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)',
                overflow: 'hidden',
              }}
            >
              <img
                src={slide.image}
                alt={slide.alt}
                referrerPolicy="no-referrer"
                loading={idx === 0 ? 'eager' : 'lazy'}
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  userSelect: 'none',
                }}
              />

              {/* Vignette hitam di bawah gambar seperti kartu program keahlian */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(10, 15, 28, 0.04) 0%, rgba(10, 15, 28, 0.14) 38%, rgba(10, 15, 28, 0.72) 72%, rgba(10, 15, 28, 0.94) 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: 'clamp(1.25rem, 3.8vw, 2.75rem)',
                  pointerEvents: 'none',
                }}
              >
                <div style={{ maxWidth: '680px' }}>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      color: '#93C5FD',
                      marginBottom: '0.35rem',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {String(idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')} · {slide.category}
                  </div>
                  <h3
                    style={{
                      margin: '0 0 0.45rem',
                      fontSize: 'clamp(1.22rem, 2.8vw, 1.95rem)',
                      fontWeight: 800,
                      color: '#FFFFFF',
                      letterSpacing: '-0.02em',
                      lineHeight: 1.2,
                    }}
                  >
                    {slide.title}
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 'clamp(0.84rem, 1.6vw, 0.98rem)',
                      color: '#E2E8F0',
                      lineHeight: 1.55,
                    }}
                  >
                    {slide.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tombol Navigasi Kiri & Kanan */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Fasilitas sebelumnya"
          style={{ ...navBtnStyle, left: 'clamp(0.65rem, 2vw, 1.25rem)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(0, 70, 255, 0.88)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(15, 23, 42, 0.62)';
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Fasilitas berikutnya"
          style={{ ...navBtnStyle, right: 'clamp(0.65rem, 2vw, 1.25rem)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(0, 70, 255, 0.88)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(15, 23, 42, 0.62)';
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* Selector Tab Cepat Fasilitas */}
      <div
        role="tablist"
        aria-label="Pilih fasilitas kampus"
        style={{
          marginTop: '1rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '0.5rem',
        }}
      >
        {FASILITAS_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => goToSlide(idx)}
              style={{
                padding: '0.7rem 0.9rem',
                borderRadius: '10px',
                border: isActive ? '1px solid #1D4ED8' : '1px solid #CBD5E1',
                background: isActive ? '#0F254A' : '#FFFFFF',
                color: isActive ? '#FFFFFF' : '#334155',
                fontSize: '0.84rem',
                fontWeight: isActive ? 700 : 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                minHeight: '44px',
                transition: 'background 180ms ease, color 180ms ease, border-color 180ms ease',
              }}
            >
              {slide.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
