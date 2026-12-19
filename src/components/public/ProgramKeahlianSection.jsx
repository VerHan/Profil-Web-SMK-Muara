/* ============================================================
   ProgramKeahlianSection.jsx — Showcase 4 Program Keahlian
   Tema biru institusional terang & bersih (tanpa latar hitam),
   dengan tab filter interaktif dan sorotan kompetensi yang jelas.
   ============================================================ */

import { useNavigate } from 'react-router-dom';
import { JURUSAN_LIST } from '../../config/constants';
import ScrollReveal from '../shared/ScrollReveal';

function stripLeadingEmoji(text = '') {
  return String(text).replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\s]+/u, '').trim();
}

export default function ProgramKeahlianSection({
  titlePrefix = 'Keahlian Presisi untuk',
  titleAccent = 'Masa Depan Industri',
  subtitle = 'Empat bidang kejuruan unggulan dengan kurikulum berbasis industri modern, fasilitas bengkel standar APM, dan sertifikasi kompetensi nasional.',
}) {
  const navigate = useNavigate();

  return (
    <section
      style={{
        background: 'linear-gradient(180deg, #EFF6FF 0%, #F8FAFC 45%, #FFFFFF 100%)',
        color: '#0F172A',
        padding: 'clamp(3.25rem, 7.5vw, 7rem) clamp(1rem, 4vw, 1.5rem) clamp(3.5rem, 11vh, 9rem)',
        borderTop: '1px solid #DBEAFE',
        borderBottom: '1px solid #DBEAFE',
      }}
    >
      <div style={{ maxWidth: 'var(--max-content-width)', margin: '0 auto' }}>
        {/* Header Section */}
        <div className="pub-section-header" style={{ marginBottom: 'clamp(2.25rem, 7vh, 5.5rem)' }}>
          <ScrollReveal animation="slide-up" duration={900}>
            <p
              style={{
                margin: '0 0 0.65rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#1D4ED8',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              Program Keahlian Unggulan
            </p>
            <h2
              style={{
                margin: '0 auto 0.85rem',
                maxWidth: '720px',
                fontSize: 'clamp(1.5rem, 3.8vw, 2.75rem)',
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: '-0.025em',
                color: '#0F172A',
              }}
            >
              {titlePrefix} <span style={{ color: '#1D4ED8' }}>{titleAccent}</span>.
            </h2>
            <p
              style={{
                margin: '0 auto',
                maxWidth: '640px',
                fontSize: 'clamp(0.92rem, 1.8vw, 0.98rem)',
                lineHeight: 1.65,
                color: '#475569',
              }}
            >
              {subtitle}
            </p>
          </ScrollReveal>
        </div>

        {/* Highlighted Major Showcase Cards — satu layar fokus untuk satu jurusan */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {JURUSAN_LIST.map((jurusan, origIndex) => {
            const isImageLeft = origIndex % 2 === 1;
            const isLast = origIndex === JURUSAN_LIST.length - 1;
            const certText = stripLeadingEmoji(jurusan.certBadge || 'Standar Kompetensi BNSP');
            const employmentText = stripLeadingEmoji(jurusan.employmentRate || '94% Siap Kerja');

            return (
              <div
                key={jurusan.id}
                className={`jurusan-showcase-row${isLast ? ' is-last' : ''}`}
              >
                <ScrollReveal animation="slide-up" duration={850} style={{ width: '100%' }}>
                  <article
                    className={`jurusan-showcase-card${isImageLeft ? ' is-image-left' : ''}`}
                  >
                    {/* Kolom Informasi & Kompetensi */}
                    <div className="jurusan-info-col">
                    <div>
                      {/* Metadata unboxed dengan separator tipis */}
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: '#1D4ED8',
                          marginBottom: '0.75rem',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <span>0{origIndex + 1}</span>
                        <span aria-hidden="true" style={{ color: '#93C5FD' }}>·</span>
                        <span>{jurusan.badge}</span>
                        <span aria-hidden="true" style={{ color: '#93C5FD' }}>·</span>
                        <span style={{ color: '#475569', fontWeight: 500 }}>{certText}</span>
                      </div>

                      <h3
                        style={{
                          margin: '0 0 0.85rem',
                          fontSize: 'clamp(1.45rem, 2.6vw, 2rem)',
                          fontWeight: 800,
                          lineHeight: 1.2,
                          letterSpacing: '-0.025em',
                          color: '#0F172A',
                        }}
                      >
                        {jurusan.name}{' '}
                        <span style={{ color: '#1D4ED8' }}>({jurusan.shortName})</span>
                      </h3>

                      <p
                        style={{
                          margin: '0 0 1.5rem',
                          fontSize: '0.95rem',
                          lineHeight: 1.7,
                          color: '#475569',
                        }}
                      >
                        {jurusan.description}
                      </p>

                      {/* Fokus Kompetensi */}
                      <div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: '#1E3A8A',
                            marginBottom: '0.75rem',
                          }}
                        >
                          Fokus Kompetensi Utama
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                            gap: '8px',
                          }}
                        >
                          {jurusan.highlights.map((item, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                padding: '10px 12px',
                                background: '#F8FAFF',
                                border: '1px solid #DBEAFE',
                                borderRadius: '10px',
                                fontSize: '0.84rem',
                                fontWeight: 600,
                                color: '#0F172A',
                                lineHeight: 1.35,
                              }}
                            >
                              <svg
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#1D4ED8"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{ flexShrink: 0 }}
                                aria-hidden="true"
                              >
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Aksi & Rasio Serapan */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        paddingTop: '1rem',
                        borderTop: '1px solid #EFF6FF',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/kejuruan/${jurusan.id}`)}
                        className="hero-cta-primary"
                        style={{ minHeight: '44px', padding: '0 22px', fontSize: '0.88rem' }}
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

                      <span
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          color: '#1E40AF',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {employmentText}
                      </span>
                    </div>
                  </div>

                  {/* Kolom Foto Praktik — Selalu di Atas pada Mobile/Tablet, Zig-Zag pada Desktop */}
                  <div className="jurusan-media-col">
                    <img
                      src={jurusan.image}
                      alt={`Kegiatan Praktik Siswa ${jurusan.name}`}
                      referrerPolicy="no-referrer"
                      style={{
                        transition: 'transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.03)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    />

                    {/* Scrim biru tua terukur di sisi bawah agar teks terbaca jelas tanpa kotak hitam */}
                    <div
                      style={{
                        position: 'absolute',
                        inset: 'auto 0 0 0',
                        padding: '3rem 1.5rem 1.35rem',
                        background:
                          'linear-gradient(180deg, rgba(15, 37, 74, 0) 0%, rgba(15, 37, 74, 0.86) 100%)',
                        color: '#FFFFFF',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: '#BFDBFE',
                          marginBottom: '2px',
                        }}
                      >
                        Fasilitas Praktik · {jurusan.shortName}
                      </div>
                      <div
                        style={{
                          fontSize: '0.96rem',
                          fontWeight: 700,
                          color: '#FFFFFF',
                        }}
                      >
                        Laboratorium & Bengkel {jurusan.name}
                      </div>
                    </div>
                  </div>
                </article>
                </ScrollReveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
