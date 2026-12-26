/* ============================================================
   ProfilPage.jsx — Halaman Profil Resmi SMK Muhammadiyah 04 Bangsri
   Struktur terfokus & bersih:
   1. Sambutan Selamat Datang (transisi fade sederhana, tanpa animasi logo)
   2. Identitas Sekolah & Foto Gedung Kampus
   3. Visi & Misi Sekolah
   4. Fasilitas & Ruang Praktik
   5. Tenaga Pendidik & Foto Duta Guru (Ajakan Bergabung)
   6. Lokasi Kampus di Google Maps Interaktif
   ============================================================ */

import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { SCHOOL_INFO } from '../../config/constants';
import ScrollReveal from '../../components/shared/ScrollReveal';
import SchoolLocationMap, { SCHOOL_GMAPS_URL } from '../../components/public/SchoolLocationMap';
import FasilitasSlider from '../../components/public/FasilitasSlider';
import guruDutaImg from '../../assets/images/guru_duta_smk_1797227622148.webp';
import profilEducatorsCutout from '../../assets/images/profil_educators_cutout.webp';

const SCHOOL_IDENTITY_ROWS = [
  { label: 'Nama Sekolah', value: SCHOOL_INFO.name },
  { label: 'Nama Singkat', value: SCHOOL_INFO.shortName },
  { label: 'Akreditasi', value: 'A (Unggul) · BAN-SM Nasional' },
  { label: 'Tahun Berdiri', value: '1997' },
  { label: 'Program Keahlian', value: 'TKR · TSM · TITL · DKV' },
  { label: 'Alamat Kampus', value: SCHOOL_INFO.address },
  { label: 'Telepon', value: SCHOOL_INFO.phone },
  { label: 'Email Resmi', value: SCHOOL_INFO.email },
];

const FACULTY_GROUPS = [
  {
    num: '01',
    title: 'Guru Produktif Kejuruan',
    desc: 'Instruktur praktik TKR, TSM, TITL, dan DKV berpengalaman industri dan bersertifikasi asesor kompetensi BNSP.',
  },
  {
    num: '02',
    title: 'Guru Al-Islam & Kemuhammadiyahan',
    desc: 'Membimbing pembiasaan ibadah, akhlakul karimah, serta etika kerja profesional sesuai nilai Muhammadiyah.',
  },
  {
    num: '03',
    title: 'Guru Normatif & Adaptif',
    desc: 'Pengampu sains terapan, matematika teknik, bahasa, dan literasi digital untuk mendukung kesiapan karir.',
  },
  {
    num: '04',
    title: 'Bimbingan Konseling & BKK',
    desc: 'Pendampingan karakter siswa, penyaluran magang PKL, dan fasilitasi rekrutmen kerja lulusan ke mitra industri.',
  },
];

export default function ProfilPage() {
  const navigate = useNavigate();
  const identityRef = useRef(null);
  const locationRef = useRef(null);

  const scrollToRef = (ref) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={{ background: '#FFFFFF', color: '#0F172A', overflowX: 'hidden' }}>
      {/* =======================================================
          1. SAMBUTAN SELAMAT DATANG — BLUE WAVE HERO + FLAT VECTOR
          ======================================================= */}
      <section className="jurusan-intro-wave-band profil-hero-wave-band profil-welcome-enter">
        <div className="jurusan-banner-grid-bg" aria-hidden="true" />
        <div className="jurusan-banner-glow" aria-hidden="true" />
        <span className="jurusan-banner-ring-left" aria-hidden="true" />

        <div className="jurusan-intro-inner">
          <div className="jurusan-intro-copy">
            <p className="jurusan-intro-kicker">
              Profil Sekolah · Wedelan, Bangsri, Jepara
            </p>

            <h1 className="jurusan-intro-headline">
              Selamat Datang di{' '}
              <span className="jurusan-intro-accent">{SCHOOL_INFO.name}</span>
            </h1>

            <p className="jurusan-intro-desc">
              Mengenal lebih dekat identitas lembaga, visi dan misi pendidikan, kelengkapan fasilitas
              praktik, tim pendidik profesional, serta lokasi kampus kami di kawasan utara Jepara.
            </p>

            <div className="pub-hero-cta-row" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => scrollToRef(identityRef)}
                className="profil-hero-btn-primary"
              >
                Lihat Identitas Sekolah
              </button>
              <button
                type="button"
                onClick={() => scrollToRef(locationRef)}
                className="profil-hero-btn-secondary"
              >
                Lihat Lokasi Kampus
              </button>
            </div>
          </div>

          <div className="jurusan-intro-art">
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
                src={profilEducatorsCutout}
                alt="Ilustrasi tenaga pendidik dan pimpinan SMK Muhammadiyah 04 Bangsri menyambut pengunjung"
                className="jurusan-banner-img"
                decoding="async"
              />
            </div>
          </div>
        </div>

        {/* Bottom wave berlapis sutra mengalir ke kanvas putih identitas */}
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
      </section>

      {/* =======================================================
          2. IDENTITAS SEKOLAH & FOTO GEDUNG KAMPUS
          ======================================================= */}
      <section
        ref={identityRef}
        style={{
          maxWidth: 'var(--max-content-width)',
          margin: '0 auto',
          padding: 'clamp(3rem, 7vw, 6rem) clamp(1rem, 4vw, 1.5rem)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: 'clamp(1.5rem, 4.5vw, 3.5rem)',
            alignItems: 'stretch',
          }}
        >
          {/* Foto Kampus dengan Geometri Lingkaran Biru */}
          <ScrollReveal animation="slide-left" duration={1200}>
            <div className="profil-photo-stage is-left-halo">
              <span className="profil-photo-halo" aria-hidden="true" />
              <span className="profil-photo-ring" aria-hidden="true" />
              <span className="profil-photo-dot" aria-hidden="true" />

              <div className="profil-photo-frame">
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_59ca08f6.jpeg"
                  alt="Gedung Kampus SMK Muhammadiyah 04 Bangsri"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: '100%',
                    height: '100%',
                    minHeight: '380px',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 'auto 0 0 0',
                    padding: '3rem 1.5rem 1.35rem',
                    background:
                      'linear-gradient(180deg, rgba(15, 37, 74, 0) 0%, rgba(15, 37, 74, 0.88) 100%)',
                    color: '#FFFFFF',
                  }}
                >
                  <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                    {SCHOOL_INFO.name}
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Daftar Identitas Sekolah — Card-less Open Hairline */}
          <ScrollReveal animation="slide-right" duration={1200} delay={120}>
            <div
              style={{
                padding: 'clamp(0.5rem, 2vw, 1.5rem) 0',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <p
                style={{
                  margin: '0 0 0.45rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#1D4ED8',
                  letterSpacing: '0.05em',
                }}
              >
                Identitas Sekolah
              </p>
              <h2
                style={{
                  margin: '0 0 1.25rem',
                  fontSize: 'clamp(1.5rem, 2.8vw, 2.15rem)',
                  fontWeight: 800,
                  letterSpacing: '-0.025em',
                  color: '#0F172A',
                }}
              >
                Data Resmi Lembaga
              </h2>

              <dl style={{ margin: 0 }}>
                {SCHOOL_IDENTITY_ROWS.map((row, idx) => (
                  <div
                    key={row.label}
                    className="profil-identity-row"
                    style={{
                      borderTop: idx === 0 ? '1px solid #E2E8F0' : 'none',
                      borderBottom: '1px solid #E2E8F0',
                    }}
                  >
                    <dt style={{ margin: 0, color: '#475569', fontWeight: 500 }}>{row.label}</dt>
                    <dd
                      style={{
                        margin: 0,
                        color: '#0F172A',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* =======================================================
          3. VISI & MISI SEKOLAH
          ======================================================= */}
      <section
        style={{
          background: '#F8FAFC',
          borderTop: '1px solid #E2E8F0',
          borderBottom: '1px solid #E2E8F0',
          padding: 'clamp(3rem, 7vw, 6rem) clamp(1rem, 4vw, 1.5rem)',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <div className="pub-section-header" style={{ marginBottom: 'clamp(1.75rem, 4vw, 3rem)' }}>
            <p
              style={{
                margin: '0 0 0.5rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#1D4ED8',
                letterSpacing: '0.05em',
              }}
            >
              Arah Pendidikan
            </p>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(1.5rem, 3.4vw, 2.4rem)',
                fontWeight: 800,
                letterSpacing: '-0.025em',
                color: '#0F172A',
              }}
            >
              Visi dan Misi Sekolah
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: '1.75rem',
              alignItems: 'stretch',
            }}
          >
            {/* Visi dengan aksen lingkaran dekoratif halus */}
            <ScrollReveal animation="slide-up" duration={950}>
              <div
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  background: 'linear-gradient(132deg, #091B36 0%, #12377E 55%, #1D4ED8 100%)',
                  color: '#FFFFFF',
                  borderRadius: '20px',
                  padding: 'clamp(2rem, 4vw, 2.75rem)',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.75rem',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '-54px',
                    right: '-44px',
                    width: '190px',
                    height: '190px',
                    borderRadius: '999px',
                    background: 'rgba(147, 197, 253, 0.14)',
                    pointerEvents: 'none',
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    bottom: '28px',
                    right: '28px',
                    width: '44px',
                    height: '44px',
                    borderRadius: '999px',
                    border: '2px solid rgba(191, 219, 254, 0.28)',
                    pointerEvents: 'none',
                  }}
                />
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#BFDBFE',
                      letterSpacing: '0.06em',
                      marginBottom: '1rem',
                    }}
                  >
                    Visi Institusi
                  </div>
                  <blockquote
                    style={{
                      margin: 0,
                      fontSize: 'clamp(1.35rem, 2.6vw, 1.85rem)',
                      fontWeight: 700,
                      lineHeight: 1.38,
                      letterSpacing: '-0.015em',
                      color: '#FFFFFF',
                    }}
                  >
                    &ldquo;{SCHOOL_INFO.visi}&rdquo;
                  </blockquote>
                </div>
                <p
                  style={{
                    margin: 0,
                    paddingTop: '1.25rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                    fontSize: '0.88rem',
                    lineHeight: 1.65,
                    color: '#DBEAFE',
                  }}
                >
                  Menjadi landasan seluruh proses pembelajaran, keteladanan karakter, dan tata
                  kelola pendidikan vokasi di {SCHOOL_INFO.name}.
                </p>
              </div>
            </ScrollReveal>

            {/* Misi — Card-less open editorial list */}
            <ScrollReveal animation="slide-up" duration={950} delay={120}>
              <div
                style={{
                  padding: 'clamp(0.75rem, 2.5vw, 1.5rem) 0',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#1D4ED8',
                    letterSpacing: '0.06em',
                    marginBottom: '0.5rem',
                  }}
                >
                  Misi Strategis
                </div>
                <h3
                  style={{
                    margin: '0 0 1.25rem',
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    color: '#0F172A',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Empat Pilar Langkah Nyata
                </h3>

                <div>
                  {SCHOOL_INFO.misi.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        gap: '14px',
                        alignItems: 'flex-start',
                        padding: '12px 0',
                        borderTop: idx === 0 ? '1px solid #DBEAFE' : 'none',
                        borderBottom: '1px solid #DBEAFE',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: '#1D4ED8',
                          paddingTop: '2px',
                          flexShrink: 0,
                        }}
                      >
                        0{idx + 1}
                      </span>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.9rem',
                          lineHeight: 1.6,
                          color: '#334155',
                        }}
                      >
                        {item}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* =======================================================
          4. FASILITAS & SARANA PRAKTIK (SLIDER DARI BERANDA)
          ======================================================= */}
      <section
        style={{
          background: '#FFFFFF',
          padding: 'clamp(3.25rem, 7vw, 6.5rem) clamp(1rem, 4vw, 1.5rem)',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <div className="pub-section-header" style={{ marginBottom: 'clamp(2rem, 4.5vw, 3.5rem)' }}>
            <ScrollReveal animation="slide-up" duration={1200}>
              <p
                style={{
                  margin: '0 0 0.5rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#1D4ED8',
                  letterSpacing: '0.05em',
                }}
              >
                Sarana & Prasarana
              </p>
              <h2
                style={{
                  margin: '0 auto 0.75rem',
                  maxWidth: '680px',
                  fontSize: 'clamp(1.5rem, 3.4vw, 2.4rem)',
                  fontWeight: 800,
                  letterSpacing: '-0.025em',
                  color: '#0F172A',
                }}
              >
                Fasilitas Kampus & Ruang Praktik
              </h2>
              <p
                style={{
                  margin: '0 auto',
                  maxWidth: '600px',
                  fontSize: 'clamp(0.92rem, 1.8vw, 0.96rem)',
                  lineHeight: 1.65,
                  color: '#1E293B',
                }}
              >
                Tata letak laboratorium kejuruan, bengkel standar industri, studio kreatif, dan
                sarana ibadah terintegrasi seluas 1,5 hektar mendukung iklim belajar yang aktif dan kondusif.
              </p>
            </ScrollReveal>
          </div>

          <ScrollReveal animation="slide-up" duration={1200} delay={100}>
            <FasilitasSlider />
          </ScrollReveal>
        </div>
      </section>

      {/* =======================================================
          5. TENAGA PENDIDIK & FOTO DUTA GURU (AJAKAN BERGABUNG)
          ======================================================= */}
      <section
        style={{
          background: '#F8FAFC',
          padding: 'clamp(3.25rem, 7vw, 6.5rem) clamp(1rem, 4vw, 1.5rem)',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: 'clamp(1.75rem, 4.5vw, 3.75rem)',
              alignItems: 'stretch',
            }}
          >
            {/* Kolom Informasi Tenaga Pendidik */}
            <ScrollReveal animation="slide-up" duration={700}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  height: '100%',
                  gap: '1.75rem',
                }}
              >
                <div>
                  <p
                    style={{
                      margin: '0 0 0.5rem',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: '#1D4ED8',
                      letterSpacing: '0.05em',
                    }}
                  >
                    Tenaga Pendidik & Kependidikan
                  </p>
                  <h2
                    style={{
                      margin: '0 0 1rem',
                      fontSize: 'clamp(1.75rem, 3.4vw, 2.45rem)',
                      fontWeight: 800,
                      lineHeight: 1.15,
                      letterSpacing: '-0.025em',
                      color: '#0F172A',
                      textWrap: 'balance',
                    }}
                  >
                    Dibimbing Langsung oleh{' '}
                    <span style={{ color: '#1D4ED8' }}>Pendidik Kompeten & Berdedikasi</span>.
                  </h2>
                  <p
                    style={{
                      margin: '0 0 1.5rem',
                      fontSize: '0.96rem',
                      lineHeight: 1.7,
                      color: '#1E293B',
                    }}
                  >
                    Didukung lebih dari 48 guru dan instruktur bengkel tersertifikasi, kami
                    mendampingi setiap siswa secara personal agar siap menghadapi dunia industri
                    sekaligus menjaga akhlak mulia.
                  </p>

                  {/* Ringkasan Angka Tenaga Pendidik (Unboxed Hairline Strip) */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '12px',
                      padding: '16px 0',
                      borderTop: '1px solid #DBEAFE',
                      borderBottom: '1px solid #DBEAFE',
                      marginBottom: '1.5rem',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1D4ED8' }}>48+</div>
                      <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500 }}>
                        Pendidik & Instruktur
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' }}>BNSP</div>
                      <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500 }}>
                        Asesor Tersertifikasi
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' }}>35+</div>
                      <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500 }}>
                        Praktisi Mitra DUDI
                      </div>
                    </div>
                  </div>

                  {/* 4 Bidang Tenaga Pendidik — Card-less hairline list */}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {FACULTY_GROUPS.map((group, idx) => (
                      <div
                        key={group.num}
                        style={{
                          display: 'flex',
                          gap: '14px',
                          alignItems: 'flex-start',
                          padding: '13px 0',
                          borderTop: idx === 0 ? '1px solid #CBD5E1' : 'none',
                          borderBottom: '1px solid #E2E8F0',
                        }}
                      >
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            color: '#1D4ED8',
                            paddingTop: '2px',
                            flexShrink: 0,
                          }}
                        >
                          {group.num}
                        </span>
                        <div>
                          <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0F172A', marginBottom: '2px' }}>
                            {group.title}
                          </div>
                          <div style={{ fontSize: '0.86rem', lineHeight: 1.58, color: '#1E293B' }}>
                            {group.desc}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => navigate('/ppdb')}
                    className="hero-cta-primary"
                  >
                    Bergabung di PPDB Online
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/kejuruan')}
                    className="hero-cta-secondary"
                  >
                    Lihat Program Keahlian
                  </button>
                </div>
              </div>
            </ScrollReveal>

            {/* Kolom Foto Duta Guru dengan Geometri Lingkaran Biru */}
            <ScrollReveal animation="slide-right" duration={1200} delay={120}>
              <div className="profil-photo-stage">
                <span className="profil-photo-halo" aria-hidden="true" />
                <span className="profil-photo-ring" aria-hidden="true" />
                <span className="profil-photo-dot" aria-hidden="true" />

                <div className="profil-photo-frame" style={{ minHeight: '480px' }}>
                  <img
                    src={guruDutaImg}
                    alt="Guru Duta SMK Muhammadiyah 04 Bangsri menyambut calon siswa dan orang tua"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    style={{
                      width: '100%',
                      height: '100%',
                      minHeight: '480px',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                      display: 'block',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 'auto 0 0 0',
                      padding: '4rem 1.5rem 1.5rem',
                      background:
                        'linear-gradient(180deg, rgba(15, 37, 74, 0) 0%, rgba(15, 37, 74, 0.9) 100%)',
                      color: '#FFFFFF',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#BFDBFE', marginBottom: '4px' }}>
                      Mari Tumbuh Bersama {SCHOOL_INFO.shortName}
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, lineHeight: 1.35 }}>
                      Siap Membimbing Generasi Terampil, Berakhlak Mulia, dan Siap Kerja.
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* =======================================================
          6. LOKASI KAMPUS DI GOOGLE MAPS INTERAKTIF
          ======================================================= */}
      <section
        ref={locationRef}
        style={{
          background: '#FFFFFF',
          padding: 'clamp(3rem, 7vw, 6rem) clamp(1rem, 4vw, 1.5rem)',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <div style={{ marginBottom: 'clamp(1.5rem, 3.5vw, 2.5rem)', textAlign: 'left' }}>
            <p
              style={{
                margin: '0 0 0.45rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#1D4ED8',
                letterSpacing: '0.05em',
              }}
            >
              Lokasi & Kunjungan
            </p>
            <h2
              style={{
                margin: '0 0 0.65rem',
                fontSize: 'clamp(1.5rem, 3.4vw, 2.4rem)',
                fontWeight: 800,
                letterSpacing: '-0.025em',
                color: '#0F172A',
              }}
            >
              Temukan Kampus Kami di Google Maps
            </h2>
            <p style={{ margin: 0, maxWidth: '620px', fontSize: 'clamp(0.92rem, 1.8vw, 0.95rem)', lineHeight: 1.65, color: '#1E293B' }}>
              Kami menyambut kunjungan orang tua, calon peserta didik, dan mitra industri pada jam
              pelayanan sekolah di kawasan Wedelan, Bangsri, Jepara.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: '1.5rem',
              alignItems: 'stretch',
            }}
          >
            {/* Kartu Info Alamat & Kontak */}
            <div
              style={{
                background: '#F8FAFF',
                border: '1px solid #DBEAFE',
                borderRadius: '16px',
                padding: 'clamp(1.5rem, 3vw, 2rem)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.5rem',
              }}
            >
              <div>
                <h3 style={{ margin: '0 0 1rem', fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
                  {SCHOOL_INFO.name}
                </h3>

                <dl style={{ margin: 0 }}>
                  {[
                    { label: 'Alamat', value: SCHOOL_INFO.address },
                    { label: 'Jam Layanan', value: 'Senin – Sabtu, 07.00 – 15.00 WIB' },
                    { label: 'Telepon', value: SCHOOL_INFO.phone },
                    { label: 'Email', value: SCHOOL_INFO.email },
                  ].map((item, idx) => (
                    <div
                      key={item.label}
                      style={{
                        padding: '10px 0',
                        borderTop: idx === 0 ? '1px solid #DBEAFE' : 'none',
                        borderBottom: '1px solid #DBEAFE',
                      }}
                    >
                      <dt style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>
                        {item.label}
                      </dt>
                      <dd style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#0F172A', lineHeight: 1.5 }}>
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <a
                href={SCHOOL_GMAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hero-cta-primary"
                style={{ textDecoration: 'none', width: '100%' }}
              >
                <span>Buka Petunjuk Arah di Google Maps</span>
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
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            </div>

            {/* Peta Google Maps Interaktif */}
            <SchoolLocationMap />
          </div>
        </div>
      </section>
    </div>
  );
}
