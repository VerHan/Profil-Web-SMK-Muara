/* ============================================================
   KejuruanDetailPage.jsx — Halaman Detail Program Keahlian
   Membahas visi, misi, praktikum, fasilitas bengkel/lab,
   tahapan belajar (Kelas X–XII), output lulusan, prospek karier,
   dan mitra industri untuk TKR, TSM, DKV, serta TITL.
   ============================================================ */

import { useEffect } from 'react';
import { Link, useParams, Navigate, useNavigate } from 'react-router-dom';
import { KEJURUAN_DETAILS, KEJURUAN_NAV_ITEMS } from '../../data/kejuruanDetails';
import ScrollReveal from '../../components/shared/ScrollReveal';

export default function KejuruanDetailPage() {
  const { majorId } = useParams();
  const navigate = useNavigate();
  const normalizedId = String(majorId || '').toLowerCase();
  const data = KEJURUAN_DETAILS[normalizedId];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [normalizedId]);

  if (!data) {
    return <Navigate to="/kejuruan" replace />;
  }

  return (
    <div style={{ background: '#F8FAFC', minHeight: '100vh', color: '#0F172A' }}>
      {/* Hero & Breadcrumb */}
      <section
        style={{
          background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 100%)',
          borderBottom: '1px solid #DBEAFE',
          padding: 'clamp(1.75rem, 4vw, 3rem) clamp(1rem, 4vw, 1.5rem) clamp(2.5rem, 6vw, 4rem)',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          {/* Breadcrumb + Quick Major Switcher */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: 'clamp(1.5rem, 3vw, 2.25rem)',
            }}
          >
            <nav
              aria-label="Breadcrumb"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.84rem',
                color: '#64748B',
                fontWeight: 500,
              }}
            >
              <Link to="/" style={{ color: '#475569', textDecoration: 'none' }}>
                Beranda
              </Link>
              <span aria-hidden="true">/</span>
              <Link to="/kejuruan" style={{ color: '#475569', textDecoration: 'none' }}>
                Kejuruan
              </Link>
              <span aria-hidden="true">/</span>
              <span style={{ color: '#1D4ED8', fontWeight: 700 }}>{data.shortName}</span>
            </nav>

            <div
              role="tablist"
              aria-label="Ganti program keahlian"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px',
                background: '#FFFFFF',
                border: '1px solid #DBEAFE',
                borderRadius: '10px',
              }}
            >
              {KEJURUAN_NAV_ITEMS.map((item) => {
                const isActive = item.id === data.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => navigate(item.path)}
                    style={{
                      padding: '0.45rem 0.9rem',
                      minHeight: '36px',
                      borderRadius: '7px',
                      border: 'none',
                      background: isActive ? '#0F254A' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#334155',
                      fontSize: '0.8rem',
                      fontWeight: isActive ? 700 : 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'background 160ms ease, color 160ms ease',
                    }}
                  >
                    {item.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2-Column Hero Split */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: 'clamp(1.75rem, 4vw, 3.25rem)',
              alignItems: 'center',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: '#1D4ED8',
                  marginBottom: '0.65rem',
                }}
              >
                {data.category} · {data.employmentRate}
              </div>

              <h1
                style={{
                  margin: '0 0 0.85rem',
                  fontSize: 'clamp(1.9rem, 3.8vw, 3rem)',
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.15,
                  color: '#0F254A',
                  textWrap: 'balance',
                }}
              >
                {data.name}{' '}
                <span style={{ color: '#1D4ED8' }}>({data.shortName})</span>
              </h1>

              <p
                style={{
                  margin: '0 0 1.25rem',
                  fontSize: 'clamp(0.96rem, 1.8vw, 1.08rem)',
                  lineHeight: 1.65,
                  color: '#334155',
                  fontWeight: 500,
                }}
              >
                {data.tagline}
              </p>

              <p
                style={{
                  margin: '0 0 1.75rem',
                  fontSize: '0.92rem',
                  lineHeight: 1.7,
                  color: '#475569',
                }}
              >
                {data.overview}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                <Link
                  to="/ppdb"
                  className="hero-cta-primary"
                  style={{
                    minHeight: '44px',
                    padding: '0 24px',
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                  }}
                >
                  Daftar Jurusan {data.shortName}
                </Link>
                <a
                  href="#praktikum"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '44px',
                    padding: '0 20px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#0F254A',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Lihat Praktikum
                </a>
              </div>
            </div>

            {/* Foto Utama dengan Vignette Bawah */}
            <div
              style={{
                position: 'relative',
                borderRadius: '20px',
                overflow: 'hidden',
                aspectRatio: '16 / 10',
                background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)',
                boxShadow: '0 22px 44px -18px rgba(15, 37, 74, 0.25)',
                border: '1px solid rgba(15, 37, 74, 0.08)',
              }}
            >
              <img
                src={data.image}
                alt={`Kegiatan praktik ${data.name} SMK Muhammadiyah 04 Bangsri`}
                referrerPolicy="no-referrer"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 'auto 0 0 0',
                  padding: '3.25rem 1.5rem 1.35rem',
                  background:
                    'linear-gradient(180deg, rgba(10, 15, 28, 0) 0%, rgba(10, 15, 28, 0.88) 100%)',
                  color: '#FFFFFF',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#BFDBFE', marginBottom: '2px' }}>
                  Sertifikasi Lulusan
                </div>
                <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#FFFFFF' }}>
                  {data.sertifikasi}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visi & Misi Program Keahlian */}
      <section style={{ padding: 'clamp(2.75rem, 6vw, 4.5rem) clamp(1rem, 4vw, 1.5rem)' }}>
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <ScrollReveal animation="slide-up" duration={800}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: '1.5rem',
                alignItems: 'stretch',
              }}
            >
              <div
                style={{
                  background: '#0F254A',
                  color: '#FFFFFF',
                  borderRadius: '18px',
                  padding: 'clamp(1.75rem, 3.5vw, 2.5rem)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#93C5FD', marginBottom: '0.75rem' }}>
                    Visi Program Keahlian {data.shortName}
                  </div>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 'clamp(1.2rem, 2.2vw, 1.55rem)',
                      fontWeight: 700,
                      lineHeight: 1.45,
                      color: '#FFFFFF',
                    }}
                  >
                    &ldquo;{data.visi}&rdquo;
                  </h2>
                </div>
                <div
                  style={{
                    marginTop: '1.5rem',
                    paddingTop: '1rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.16)',
                    fontSize: '0.84rem',
                    color: '#CBD5E1',
                  }}
                >
                  SMK Muhammadiyah 04 Bangsri · Program {data.shortName}
                </div>
              </div>

              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '18px',
                  padding: 'clamp(1.75rem, 3.5vw, 2.5rem)',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1D4ED8', marginBottom: '0.5rem' }}>
                  Misi &amp; Arah Pembinaan
                </div>
                <h2
                  style={{
                    margin: '0 0 1.25rem',
                    fontSize: 'clamp(1.18rem, 2vw, 1.4rem)',
                    fontWeight: 800,
                    color: '#0F254A',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Fokus Utama Pembelajaran
                </h2>
                <ol
                  style={{
                    listStyle: 'none',
                    margin: 0,
                    padding: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.9rem',
                  }}
                >
                  {data.misi.map((item, idx) => (
                    <li
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px',
                        fontSize: '0.9rem',
                        color: '#334155',
                        lineHeight: 1.55,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#1D4ED8',
                          minWidth: '22px',
                          marginTop: '2px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Praktikum & Fasilitas Bengkel/Lab */}
      <section
        id="praktikum"
        style={{
          background: '#FFFFFF',
          borderTop: '1px solid #E2E8F0',
          borderBottom: '1px solid #E2E8F0',
          padding: 'clamp(2.75rem, 6vw, 4.5rem) clamp(1rem, 4vw, 1.5rem)',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <ScrollReveal animation="slide-up" duration={800}>
            <div style={{ maxWidth: '640px', marginBottom: '2rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1D4ED8', marginBottom: '0.45rem' }}>
                Praktikum &amp; Fasilitas
              </div>
              <h2
                style={{
                  margin: '0 0 0.6rem',
                  fontSize: 'clamp(1.45rem, 2.8vw, 2.1rem)',
                  fontWeight: 800,
                  color: '#0F254A',
                  letterSpacing: '-0.025em',
                  lineHeight: 1.2,
                }}
              >
                Apa Saja yang Dipraktikkan di <span style={{ color: '#1D4ED8' }}>{data.shortName}</span>
              </h2>
              <p style={{ margin: 0, fontSize: '0.94rem', color: '#475569', lineHeight: 1.65 }}>
                Pembelajaran berfokus pada penguasaan keterampilan nyata di bengkel dan laboratorium dengan peralatan standar industri.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '1rem',
                marginBottom: '2rem',
              }}
            >
              {data.praktikum.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#F8FAFF',
                    border: '1px solid #DBEAFE',
                    borderRadius: '14px',
                    padding: '1.35rem',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: '#1D4ED8',
                      marginBottom: '0.4rem',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    Praktikum 0{idx + 1}
                  </div>
                  <h3
                    style={{
                      margin: '0 0 0.45rem',
                      fontSize: '1.02rem',
                      fontWeight: 700,
                      color: '#0F254A',
                    }}
                  >
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Daftar Peralatan & Fasilitas Pendukung */}
            <div
              style={{
                paddingTop: '1.75rem',
                borderTop: '1px solid #E2E8F0',
              }}
            >
              <h3
                style={{
                  margin: '0 0 1rem',
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: '#0F254A',
                }}
              >
                Peralatan &amp; Fasilitas Bengkel / Lab
              </h3>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
                  gap: '0.75rem 1.5rem',
                }}
              >
                {data.fasilitas.map((tool, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      fontSize: '0.9rem',
                      color: '#334155',
                      lineHeight: 1.5,
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#1D4ED8"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0, marginTop: '3px' }}
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{tool}</span>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Tahapan Kurikulum Kelas X - XII */}
      <section style={{ padding: 'clamp(2.75rem, 6vw, 4.5rem) clamp(1rem, 4vw, 1.5rem)' }}>
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <ScrollReveal animation="slide-up" duration={800}>
            <div style={{ maxWidth: '620px', marginBottom: '2rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1D4ED8', marginBottom: '0.45rem' }}>
                Alur Pembelajaran
              </div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 'clamp(1.45rem, 2.8vw, 2.1rem)',
                  fontWeight: 800,
                  color: '#0F254A',
                  letterSpacing: '-0.025em',
                }}
              >
                Tahapan Belajar Kelas X sampai XII
              </h2>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '1rem',
              }}
            >
              {data.kurikulum.map((step, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '14px',
                    padding: '1.5rem',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#1D4ED8',
                      marginBottom: '0.45rem',
                    }}
                  >
                    {step.phase}
                  </div>
                  <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.05rem', fontWeight: 700, color: '#0F254A' }}>
                    {step.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Output Lulusan & Prospek Karier */}
      <section
        style={{
          background: '#EFF6FF',
          borderTop: '1px solid #DBEAFE',
          borderBottom: '1px solid #DBEAFE',
          padding: 'clamp(2.75rem, 6vw, 4.5rem) clamp(1rem, 4vw, 1.5rem)',
        }}
      >
        <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
          <ScrollReveal animation="slide-up" duration={800}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: '1.5rem',
                alignItems: 'stretch',
              }}
            >
              {/* Output Kompetensi Lulusan */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #DBEAFE',
                  borderRadius: '16px',
                  padding: 'clamp(1.5rem, 3.2vw, 2.25rem)',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1D4ED8', marginBottom: '0.45rem' }}>
                  Output Lulusan
                </div>
                <h2
                  style={{
                    margin: '0 0 1.25rem',
                    fontSize: 'clamp(1.2rem, 2.2vw, 1.5rem)',
                    fontWeight: 800,
                    color: '#0F254A',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Kompetensi yang Dimiliki Lulusan
                </h2>
                <ul
                  style={{
                    listStyle: 'none',
                    margin: 0,
                    padding: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem',
                  }}
                >
                  {data.outputLulusan.map((point, idx) => (
                    <li
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        fontSize: '0.9rem',
                        color: '#334155',
                        lineHeight: 1.55,
                      }}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ flexShrink: 0, marginTop: '3px' }}
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Prospek Karier & Mitra Industri */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #DBEAFE',
                  borderRadius: '16px',
                  padding: 'clamp(1.5rem, 3.2vw, 2.25rem)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.5rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1D4ED8', marginBottom: '0.45rem' }}>
                    Prospek Karier
                  </div>
                  <h2
                    style={{
                      margin: '0 0 1.25rem',
                      fontSize: 'clamp(1.2rem, 2.2vw, 1.5rem)',
                      fontWeight: 800,
                      color: '#0F254A',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    Peluang Kerja &amp; Wirausaha
                  </h2>
                  <ul
                    style={{
                      listStyle: 'none',
                      margin: 0,
                      padding: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.7rem',
                    }}
                  >
                    {data.prospekKarier.map((job, idx) => (
                      <li
                        key={idx}
                        style={{
                          paddingBottom: '0.65rem',
                          borderBottom: idx === data.prospekKarier.length - 1 ? 'none' : '1px solid #F1F5F9',
                          fontSize: '0.9rem',
                          fontWeight: 600,
                          color: '#0F172A',
                        }}
                      >
                        {job}
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  style={{
                    paddingTop: '1rem',
                    borderTop: '1px solid #E2E8F0',
                    fontSize: '0.84rem',
                    color: '#475569',
                    lineHeight: 1.55,
                  }}
                >
                  <strong style={{ color: '#0F254A' }}>Contoh Mitra PKL &amp; Industri: </strong>
                  {data.mitraIndustri.join(' · ')}
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Bottom CTA */}
      <section style={{ padding: 'clamp(2.75rem, 6vw, 4.5rem) clamp(1rem, 4vw, 1.5rem)' }}>
        <div
          style={{
            maxWidth: 'var(--max-content-width)',
            margin: '0 auto',
            background: '#FFFFFF',
            border: '1px solid #DBEAFE',
            borderRadius: '20px',
            padding: 'clamp(2rem, 4.5vw, 3rem)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.5rem',
          }}
        >
          <div style={{ maxWidth: '580px' }}>
            <h2
              style={{
                margin: '0 0 0.5rem',
                fontSize: 'clamp(1.3rem, 2.5vw, 1.75rem)',
                fontWeight: 800,
                color: '#0F254A',
                letterSpacing: '-0.02em',
              }}
            >
              Tertarik Bergabung di Jurusan {data.shortName}?
            </h2>
            <p style={{ margin: 0, fontSize: '0.92rem', color: '#475569', lineHeight: 1.6 }}>
              Daftarkan diri sekarang melalui formulir PPDB online, atau bandingkan terlebih dahulu dengan program keahlian lainnya.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <Link
              to="/ppdb"
              className="hero-cta-primary"
              style={{ minHeight: '44px', padding: '0 24px', fontSize: '0.9rem', textDecoration: 'none' }}
            >
              Daftar PPDB Sekarang
            </Link>
            <Link
              to="/kejuruan"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '44px',
                padding: '0 20px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#0F254A',
                fontSize: '0.88rem',
                fontWeight: 600,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              Semua Jurusan
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
