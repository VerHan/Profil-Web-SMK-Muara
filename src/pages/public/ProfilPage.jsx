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
import guruDutaImg from '../../assets/images/guru_duta_smk_1797227622148.jpg';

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

const CAMPUS_FACILITIES = [
  {
    code: 'Blok A',
    name: 'Gedung Rektorat & Tata Usaha',
    desc: 'Ruang kepala sekolah, ruang guru, layanan administrasi, dan pusat informasi tamu.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1" />
      </svg>
    ),
  },
  {
    code: 'Blok B',
    name: 'Bengkel Otomotif TKR',
    desc: 'Bengkel praktik mobil standar industri, car lift, perbaikan transmisi, dan mesin injeksi.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9C2.1 11 2 11.5 2 12v4c0 .6.4 1 1 1h2" />
        <circle cx="7" cy="17" r="2" />
        <path d="M9 17h6" />
        <circle cx="17" cy="17" r="2" />
      </svg>
    ),
  },
  {
    code: 'Blok C',
    name: 'Bengkel Sepeda Motor TSM',
    desc: 'Simulator injeksi PGM-FI, bike lift, tune-up berkala, dan overhaul mesin roda dua.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    ),
  },
  {
    code: 'Blok D',
    name: 'Lab Kelistrikan TITL',
    desc: 'Papan instalasi penerangan, perakitan panel daya 3 fasa, dan sistem otomasi PLC.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    code: 'Blok E',
    name: 'Studio Kreatif & Lab DKV',
    desc: 'Lab komputer desain grafis, ruang produksi video, fotografi studio, dan multimedia.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
  {
    code: 'Blok F',
    name: 'Mushola Baiturrahman',
    desc: 'Pusat pembinaan ibadah sholat berjamaah dan kegiatan keislaman warga sekolah.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    ),
  },
  {
    code: 'Blok G',
    name: 'Perpustakaan & Ruang Teori',
    desc: 'Ruang kelas kondusif dengan proyektor interaktif dan koleksi literasi kejuruan.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    code: 'Blok H',
    name: 'Lapangan Serbaguna',
    desc: 'Area upacara bendera, pembinaan kedisiplinan, dan kegiatan olahraga siswa.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
        <path d="M2 12h20" />
      </svg>
    ),
  },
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
    <div style={{ background: '#F8FAFC', color: '#0F172A', overflowX: 'hidden' }}>
      {/* =======================================================
          1. SAMBUTAN SELAMAT DATANG (TRANSISI SEDERHANA, TANPA ANIMASI LOGO)
          ======================================================= */}
      <section
        className="profil-welcome-enter"
        style={{
          background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 100%)',
          borderBottom: '1px solid #DBEAFE',
          padding: 'clamp(2.75rem, 7vw, 6rem) clamp(1rem, 4vw, 1.5rem)',
        }}
      >
        <div
          className="pub-section-header"
          style={{
            maxWidth: '900px',
            margin: '0 auto',
          }}
        >
          <p
            style={{
              margin: '0 0 0.75rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#1D4ED8',
              letterSpacing: '0.04em',
            }}
          >
            Profil Sekolah · Wedelan, Bangsri, Jepara
          </p>

          <h1
            style={{
              margin: '0 auto 1rem',
              maxWidth: '780px',
              fontSize: 'clamp(1.65rem, 4.8vw, 3.4rem)',
              fontWeight: 800,
              lineHeight: 1.16,
              letterSpacing: '-0.03em',
              color: '#0F172A',
            }}
          >
            Selamat Datang di{' '}
            <span style={{ color: '#1D4ED8' }}>{SCHOOL_INFO.name}</span>
          </h1>

          <p
            style={{
              margin: '0 auto 1.75rem',
              maxWidth: '640px',
              fontSize: 'clamp(0.92rem, 1.8vw, 1.08rem)',
              lineHeight: 1.7,
              color: '#475569',
            }}
          >
            Mengenal lebih dekat identitas lembaga, visi dan misi pendidikan, kelengkapan fasilitas
            praktik, tim pendidik profesional, serta lokasi kampus kami di kawasan utara Jepara.
          </p>

          <div
            className="pub-hero-cta-row"
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => scrollToRef(identityRef)}
              className="hero-cta-primary"
            >
              Lihat Identitas Sekolah
            </button>
            <button
              type="button"
              onClick={() => scrollToRef(locationRef)}
              className="hero-cta-secondary"
            >
              Lihat Lokasi Kampus
            </button>
          </div>
        </div>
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
          {/* Foto Kampus */}
          <ScrollReveal animation="slide-up" duration={700}>
            <div
              style={{
                position: 'relative',
                height: '100%',
                minHeight: '380px',
                borderRadius: '18px',
                overflow: 'hidden',
                border: '1px solid #DBEAFE',
                background: '#EFF6FF',
              }}
            >
              <img
                src="/assets/aistudio/Gemini_Generated_Image_59ca08f6.jpeg"
                alt="Gedung Kampus SMK Muhammadiyah 04 Bangsri"
                referrerPolicy="no-referrer"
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
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#BFDBFE' }}>
                  Kampus Pusat Keunggulan · Est. 1997
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px' }}>
                  {SCHOOL_INFO.name}
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Tabel Identitas Sekolah */}
          <ScrollReveal animation="slide-up" duration={700} delay={100}>
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #DBEAFE',
                borderRadius: '18px',
                padding: 'clamp(1.75rem, 3.5vw, 2.5rem)',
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
                  fontSize: 'clamp(1.5rem, 2.8vw, 2rem)',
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
                    <dt style={{ margin: 0, color: '#64748B', fontWeight: 500 }}>{row.label}</dt>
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
          background: '#FFFFFF',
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
              gap: '1.5rem',
              alignItems: 'stretch',
            }}
          >
            {/* Visi */}
            <ScrollReveal animation="slide-up" duration={700}>
              <div
                style={{
                  background: 'linear-gradient(135deg, #0F254A 0%, #1D4ED8 100%)',
                  color: '#FFFFFF',
                  borderRadius: '18px',
                  padding: 'clamp(2rem, 4vw, 2.75rem)',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.75rem',
                }}
              >
                <div>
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

            {/* Misi */}
            <ScrollReveal animation="slide-up" duration={700} delay={100}>
              <div
                style={{
                  background: '#F8FAFF',
                  border: '1px solid #DBEAFE',
                  borderRadius: '18px',
                  padding: 'clamp(2rem, 4vw, 2.75rem)',
                  height: '100%',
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
          4. FASILITAS & SARANA PRAKTIK
          ======================================================= */}
      <section
        style={{
          background: '#F8FAFC',
          padding: 'clamp(3rem, 7vw, 6rem) clamp(1rem, 4vw, 1.5rem)',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <div className="pub-section-header" style={{ marginBottom: 'clamp(1.75rem, 4vw, 3.25rem)' }}>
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
                fontSize: 'clamp(0.92rem, 1.8vw, 0.95rem)',
                lineHeight: 1.65,
                color: '#475569',
              }}
            >
              Kawasan terpadu yang mencakup gedung teori, bengkel kejuruan standar industri,
              studio multimedia, serta sarana ibadah untuk seluruh warga sekolah.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
              gap: '1rem',
            }}
          >
            {CAMPUS_FACILITIES.map((zone) => (
              <div
                key={zone.code}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#1D4ED8',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {zone.code}
                  </span>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '9px',
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {zone.icon}
                  </div>
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0F172A' }}>
                  {zone.name}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.55, color: '#475569' }}>
                  {zone.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =======================================================
          5. TENAGA PENDIDIK & FOTO DUTA GURU (AJAKAN BERGABUNG)
          ======================================================= */}
      <section
        style={{
          background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 100%)',
          padding: 'clamp(3.25rem, 7vw, 6.5rem) clamp(1rem, 4vw, 1.5rem)',
          borderBottom: '1px solid #DBEAFE',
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
                      color: '#475569',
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

                  {/* 4 Bidang Tenaga Pendidik */}
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {FACULTY_GROUPS.map((group) => (
                      <div
                        key={group.num}
                        style={{
                          display: 'flex',
                          gap: '12px',
                          alignItems: 'flex-start',
                          padding: '12px 14px',
                          background: '#FFFFFF',
                          border: '1px solid #DBEAFE',
                          borderRadius: '12px',
                        }}
                      >
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: '#1D4ED8',
                            paddingTop: '2px',
                            flexShrink: 0,
                          }}
                        >
                          {group.num}
                        </span>
                        <div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A', marginBottom: '2px' }}>
                            {group.title}
                          </div>
                          <div style={{ fontSize: '0.82rem', lineHeight: 1.5, color: '#475569' }}>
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

            {/* Kolom Foto Duta Guru (Promosi / Ajakan Ramah) */}
            <ScrollReveal animation="slide-up" duration={700} delay={120}>
              <div
                style={{
                  position: 'relative',
                  height: '100%',
                  minHeight: '480px',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  border: '1px solid #DBEAFE',
                  background: '#EFF6FF',
                  boxShadow: '0 16px 36px -14px rgba(29, 78, 216, 0.18)',
                }}
              >
                <img
                  src={guruDutaImg}
                  alt="Guru Duta SMK Muhammadiyah 04 Bangsri menyambut calon siswa dan orang tua"
                  referrerPolicy="no-referrer"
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
            <p style={{ margin: 0, maxWidth: '620px', fontSize: 'clamp(0.92rem, 1.8vw, 0.95rem)', lineHeight: 1.65, color: '#475569' }}>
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
                      <dt style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', marginBottom: '2px' }}>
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
