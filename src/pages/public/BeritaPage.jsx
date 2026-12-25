/* ============================================================
   BeritaPage — Portal Berita & Informasi Publik SMK MU4RA
   - 6 Kategori Paten Publik + Filter Tag Jurusan (TKR/TSM/TITL/DKV)
   - Berita Disematkan (Pinned Spotlight) + Grid Kartu Editorial Bersih
   - Responsif penuh HP, Tablet, & Desktop (tanpa floating pill over photo)
   ============================================================ */

import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNews } from '../../services/api';
import { EDITORIAL_MAJOR_TAGS, EDITORIAL_PUBLIC_CATEGORIES } from '../../config/constants';
import { formatDate } from '../../utils/helpers';
import { SAMPLE_BERITA } from '../../data/sampleBerita';
import ScrollReveal from '../../components/shared/ScrollReveal';

export default function BeritaPage() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [majorFilter, setMajorFilter] = useState('Semua');
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
    getNews()
      .then((data) => {
        const safePublic = Array.isArray(data)
          ? data.filter((item) => item && item.visibility !== 'internal')
          : [];
        setNews(safePublic.length > 0 ? safePublic : SAMPLE_BERITA);
        setLoading(false);
      })
      .catch(() => {
        setNews(SAMPLE_BERITA);
        setLoading(false);
      });
  }, []);

  const categories = useMemo(() => {
    const extraCats = news
      .map((n) => n.category)
      .filter((c) => c && !EDITORIAL_PUBLIC_CATEGORIES.includes(c));
    return ['Semua', ...EDITORIAL_PUBLIC_CATEGORIES, ...new Set(extraCats)];
  }, [news]);

  const filteredNews = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return news.filter((item) => {
      const matchCategory = categoryFilter === 'Semua' || item.category === categoryFilter;
      const itemMajor = item.majorTag || 'Umum';
      const matchMajor = majorFilter === 'Semua' || itemMajor === majorFilter;
      const matchSearch =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.excerpt || '').toLowerCase().includes(q) ||
        (item.author || '').toLowerCase().includes(q) ||
        itemMajor.toLowerCase().includes(q);
      return matchCategory && matchMajor && matchSearch;
    });
  }, [news, categoryFilter, majorFilter, searchTerm]);

  const hasActiveFilter =
    categoryFilter !== 'Semua' || majorFilter !== 'Semua' || searchTerm.trim() !== '';

  const featuredPinned = useMemo(() => {
    if (hasActiveFilter) return null;
    return filteredNews.find((item) => item.pinned) || null;
  }, [filteredNews, hasActiveFilter]);

  const gridNews = useMemo(() => {
    if (!featuredPinned) return filteredNews;
    return filteredNews.filter((item) => item.id !== featuredPinned.id);
  }, [filteredNews, featuredPinned]);

  const resetFilters = () => {
    setCategoryFilter('Semua');
    setMajorFilter('Semua');
    setSearchTerm('');
  };

  return (
    <div style={{ background: '#F8FAFC', minHeight: '100vh', padding: 'clamp(2rem, 4vw, 3rem) 0 var(--space-16)' }}>
      <div
        style={{
          maxWidth: 'var(--max-content-width)',
          margin: '0 auto',
          padding: '0 clamp(1rem, 3.5vw, 2rem)',
        }}
      >
        {/* Header & Search */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 'var(--space-4)',
            marginBottom: 'var(--space-6)',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#1D4ED8',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                marginBottom: '4px',
              }}
            >
              INFORMASI & PUBLIKASI SEKOLAH
            </span>
            <h1
              style={{
                fontSize: 'clamp(1.6rem, 3.5vw, 2.45rem)',
                fontWeight: 900,
                color: '#0F254A',
                letterSpacing: '-0.02em',
                margin: '0 0 6px 0',
                lineHeight: 1.2,
              }}
            >
              Berita & Kegiatan Sekolah
            </h1>
            <p
              style={{
                color: '#1E293B',
                fontSize: '0.94rem',
                margin: 0,
                maxWidth: '580px',
                lineHeight: 1.55,
              }}
            >
              Dokumentasi pembelajaran praktik jurusan, prestasi siswa, karya kreatif, dan agenda resmi SMK Muhammadiyah 04 Bangsri.
            </p>
          </div>

          {/* Search & Major Filter Row */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              flex: '1 1 320px',
              justifyContent: 'flex-end',
              maxWidth: '490px',
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '180px' }}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari berita, guru, atau kegiatan..."
                aria-label="Cari berita"
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '9px 32px 9px 38px',
                  borderRadius: '10px',
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.86rem',
                  color: '#0F172A',
                  outline: 'none',
                }}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Hapus pencarian"
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748B',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    padding: '4px',
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={majorFilter}
              onChange={(e) => setMajorFilter(e.target.value)}
              aria-label="Filter berdasarkan jurusan"
              style={{
                minHeight: '42px',
                padding: '9px 12px',
                borderRadius: '10px',
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: '#0F254A',
                cursor: 'pointer',
                minWidth: '148px',
              }}
            >
              <option value="Semua">Semua Jurusan</option>
              {EDITORIAL_MAJOR_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag === 'Umum' ? 'Umum Sekolah' : `Jurusan ${tag}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 6 Patent Category Filter Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: 'var(--space-7)',
            paddingBottom: 'var(--space-4)',
            borderBottom: '1px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {categories.map((cat) => {
              const count = cat === 'Semua' ? news.length : news.filter((n) => n.category === cat).length;
              const isActive = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    minHeight: '36px',
                    padding: '6px 13px',
                    borderRadius: '9px',
                    fontSize: '0.82rem',
                    fontWeight: isActive ? 700 : 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    background: isActive ? '#0F254A' : '#FFFFFF',
                    color: isActive ? '#FFFFFF' : '#475569',
                    border: isActive ? '1px solid #0F254A' : '1px solid #CBD5E1',
                    transition: 'border-color 0.15s ease, color 0.15s ease',
                  }}
                >
                  <span>{cat}</span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      padding: '1px 6px',
                      borderRadius: '5px',
                      fontVariantNumeric: 'tabular-nums',
                      background: isActive ? 'rgba(255,255,255,0.18)' : '#F1F5F9',
                      color: isActive ? '#FFFFFF' : '#64748B',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: '0.82rem', color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>
            Menampilkan <strong style={{ color: '#0F254A' }}>{filteredNews.length}</strong> artikel
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div style={{ textAlign: 'center', padding: 'var(--space-16)', color: '#64748B' }}>
            <div
              style={{
                display: 'inline-block',
                width: '34px',
                height: '34px',
                border: '3px solid #E2E8F0',
                borderTopColor: '#1D4ED8',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                marginBottom: 'var(--space-3)',
              }}
            />
            <div>Memuat berita terbaru...</div>
          </div>
        )}

        {/* Featured Pinned Lead Article */}
        {!loading && featuredPinned && (
          <ScrollReveal animation="slide-up" duration={900}>
            <article
              onClick={() => navigate(`/berita/${featuredPinned.id}`)}
              style={{
                background: '#FFFFFF',
                borderRadius: '18px',
                border: '1px solid #CBD5E1',
                borderTop: '4px solid #1D4ED8',
                overflow: 'hidden',
                marginBottom: 'clamp(1.5rem, 3vw, 2.25rem)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                cursor: 'pointer',
                boxShadow: '0 8px 24px -12px rgba(15, 37, 74, 0.12)',
                transition: 'border-color 0.2s ease, transform 0.25s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#93C5FD';
                e.currentTarget.style.borderTopColor = '#1D4ED8';
                e.currentTarget.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#CBD5E1';
                e.currentTarget.style.borderTopColor = '#1D4ED8';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{ minHeight: '240px', maxHeight: '360px', background: '#0F254A', overflow: 'hidden' }}>
                <img
                  src={featuredPinned.image || '/images/gedung_sekolah.jpg'}
                  alt={featuredPinned.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>

              <div
                style={{
                  padding: 'clamp(1.25rem, 3vw, 2rem)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        color: '#1D4ED8',
                        background: '#EFF6FF',
                        border: '1px solid #BFDBFE',
                        padding: '3px 9px',
                        borderRadius: '6px',
                      }}
                    >
                      Berita Utama
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F254A' }}>
                      {featuredPinned.category}
                    </span>
                    {featuredPinned.majorTag && featuredPinned.majorTag !== 'Umum' && (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: '#334155',
                          background: '#F1F5F9',
                          padding: '2px 8px',
                          borderRadius: '5px',
                        }}
                      >
                        {featuredPinned.majorTag}
                      </span>
                    )}
                  </div>

                  <h2
                    style={{
                      margin: '0 0 10px',
                      fontSize: 'clamp(1.25rem, 2.5vw, 1.65rem)',
                      fontWeight: 800,
                      color: '#0F254A',
                      lineHeight: 1.3,
                      letterSpacing: '-0.015em',
                    }}
                  >
                    {featuredPinned.title}
                  </h2>

                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.92rem',
                      color: '#1E293B',
                      lineHeight: 1.65,
                    }}
                  >
                    {featuredPinned.excerpt}
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    paddingTop: '12px',
                    borderTop: '1px solid #F1F5F9',
                    fontSize: '0.82rem',
                  }}
                >
                  <div style={{ color: '#475569' }}>
                    <strong style={{ color: '#1E293B' }}>{featuredPinned.author}</strong>
                    {featuredPinned.authorRoleLabel ? ` · ${featuredPinned.authorRoleLabel}` : ''} · {formatDate(featuredPinned.date)}
                  </div>
                  <span style={{ color: '#1D4ED8', fontWeight: 700 }}>Baca Selengkapnya →</span>
                </div>
              </div>
            </article>
          </ScrollReveal>
        )}

        {/* Editorial Cards Grid (3 Kolom Desktop) */}
        {!loading && gridNews.length > 0 && (
          <div className="berita-grid-3">
            {gridNews.map((item, idx) => {
              const photoCount = Array.isArray(item.gallery) ? item.gallery.length : item.image ? 1 : 0;
              return (
                <ScrollReveal key={item.id} animation="slide-up" delay={Math.min(idx * 60, 240)} duration={900}>
                  <article
                    onClick={() => navigate(`/berita/${item.id}`)}
                    style={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: '16px',
                      cursor: 'pointer',
                      border: '1px solid #CBD5E1',
                      borderTop: '4px solid #1D4ED8',
                      boxShadow: '0 8px 24px -14px rgba(15, 37, 74, 0.1)',
                      overflow: 'hidden',
                      background: '#FFFFFF',
                      transition: 'border-color 0.2s ease, transform 0.25s ease, box-shadow 0.25s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.borderColor = '#93C5FD';
                      e.currentTarget.style.borderTopColor = '#1D4ED8';
                      e.currentTarget.style.boxShadow = '0 14px 26px -10px rgba(29, 78, 216, 0.16)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.borderColor = '#CBD5E1';
                      e.currentTarget.style.borderTopColor = '#1D4ED8';
                      e.currentTarget.style.boxShadow = '0 8px 24px -14px rgba(15, 37, 74, 0.1)';
                    }}
                  >
                    {/* Clean Full-Bleed Cover Photo */}
                    <div
                      style={{
                        height: '176px',
                        position: 'relative',
                        overflow: 'hidden',
                        background: '#0F254A',
                      }}
                    >
                      <img
                        src={item.image || '/images/gedung_sekolah.jpg'}
                        alt={item.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                      {photoCount > 1 && (
                        <span
                          style={{
                            position: 'absolute',
                            right: '10px',
                            bottom: '10px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: 'rgba(15, 23, 42, 0.78)',
                            color: '#FFFFFF',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                          }}
                        >
                          {photoCount} Foto
                        </span>
                      )}
                    </div>

                    {/* Card Content */}
                    <div
                      style={{
                        padding: '18px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        justifyContent: 'space-between',
                        gap: '14px',
                      }}
                    >
                      <div>
                        {/* Category + Major + Date Metadata */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '6px',
                            marginBottom: '8px',
                            fontSize: '0.75rem',
                          }}
                        >
                          <span style={{ fontWeight: 700, color: '#1D4ED8' }}>
                            {item.category}
                          </span>
                          {item.majorTag && item.majorTag !== 'Umum' && (
                            <span
                              style={{
                                fontWeight: 700,
                                color: '#0F254A',
                                background: '#F1F5F9',
                                padding: '1px 7px',
                                borderRadius: '5px',
                              }}
                            >
                              {item.majorTag}
                            </span>
                          )}
                          {item.pinned && (
                            <span style={{ fontWeight: 700, color: '#B45309' }}>· Pilihan</span>
                          )}
                        </div>

                        <h3
                          style={{
                            fontSize: '1.02rem',
                            fontWeight: 800,
                            margin: '0 0 8px',
                            lineHeight: 1.4,
                            color: '#0F172A',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {item.title}
                        </h3>

                        <p
                          style={{
                            fontSize: '0.86rem',
                            color: '#334155',
                            lineHeight: 1.6,
                            margin: 0,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {item.excerpt}
                        </p>
                      </div>

                      {/* Footer: Author, Date & Read Link */}
                      <div
                        style={{
                          paddingTop: '12px',
                          borderTop: '1px solid #F1F5F9',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          fontSize: '0.76rem',
                        }}
                      >
                        <div style={{ color: '#475569', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <strong style={{ color: '#1E293B' }}>{item.author}</strong> · {formatDate(item.date)}
                        </div>
                        <span style={{ color: '#1D4ED8', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          Baca →
                        </span>
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredNews.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              padding: 'var(--space-14) var(--space-6)',
              background: '#FFFFFF',
              borderRadius: '18px',
              border: '1px dashed #CBD5E1',
              maxWidth: '520px',
              margin: '0 auto',
            }}
          >
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 8px', color: '#0F254A' }}>
              Belum Ada Berita yang Cocok
            </h3>
            <p style={{ color: '#64748B', fontSize: '0.88rem', margin: '0 0 20px' }}>
              Coba ganti kata kunci pencarian, kategori, atau filter jurusan untuk melihat berita kegiatan lainnya.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              style={{
                minHeight: '42px',
                padding: '0 20px',
                borderRadius: '10px',
                background: '#1D4ED8',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.86rem',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Tampilkan Semua Berita
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
