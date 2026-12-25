/* ============================================================
   BeritaDetailPage — Detail Artikel & Berita Publik SMK MU4RA
   - Galeri hingga 3 foto dokumentasi + pratinjau lightbox ramah HP
   - Metadata penulis + peran, kategori, tag jurusan, estimasi baca
   - Tombol 1-klik Bagikan ke WhatsApp & Salin Tautan
   - Rekomendasi Berita Terkait di bagian bawah
   ============================================================ */

import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getNews, getNewsById } from '../../services/api';
import { SCHOOL_INFO } from '../../config/constants';
import { formatDate } from '../../utils/helpers';
import { findSampleBeritaById, SAMPLE_BERITA } from '../../data/sampleBerita';
import Button from '../../components/ui/Button';

function estimateReadMinutes(text = '') {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function buildWhatsappShareUrl(article) {
  const currentUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `${SCHOOL_INFO.website}/berita/${encodeURIComponent(article.id)}`;
  const lines = [
    `*${article.title}*`,
    '',
    article.excerpt || '',
    '',
    `Baca selengkapnya di website resmi ${SCHOOL_INFO.name}:`,
    currentUrl,
  ].filter(Boolean);
  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}

export default function BeritaDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);
  const [relatedNews, setRelatedNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  useEffect(() => {
    let active = true;
    window.scrollTo(0, 0);
    setLoading(true);
    setCopied(false);
    setLightboxPhoto(null);

    const sampleMatch = findSampleBeritaById(id);
    if (sampleMatch) {
      setArticle(sampleMatch);
      getNews()
        .then((allPublic) => {
          if (!active) return;
          const pool =
            Array.isArray(allPublic) && allPublic.length > 0 ? allPublic : SAMPLE_BERITA;
          setRelatedNews(
            pool.filter((n) => n && n.id !== sampleMatch.id && n.visibility !== 'internal').slice(0, 3)
          );
          setLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setRelatedNews(SAMPLE_BERITA.filter((n) => n.id !== sampleMatch.id));
          setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    Promise.all([getNewsById(id), getNews()])
      .then(([detail, allPublic]) => {
        if (!active) return;
        const resolvedDetail = detail || null;
        const pool =
          Array.isArray(allPublic) && allPublic.length > 0 ? allPublic : SAMPLE_BERITA;
        setArticle(resolvedDetail);
        if (resolvedDetail) {
          const others = pool
            .filter((n) => n && n.id !== resolvedDetail.id && n.visibility !== 'internal')
            .sort((a, b) => {
              const scoreA =
                (a.category === resolvedDetail.category ? 2 : 0) +
                (a.majorTag && a.majorTag === resolvedDetail.majorTag && a.majorTag !== 'Umum' ? 1 : 0);
              const scoreB =
                (b.category === resolvedDetail.category ? 2 : 0) +
                (b.majorTag && b.majorTag === resolvedDetail.majorTag && b.majorTag !== 'Umum' ? 1 : 0);
              return scoreB - scoreA;
            })
            .slice(0, 3);
          setRelatedNews(others);
        } else {
          setRelatedNews([]);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setArticle(null);
        setRelatedNews([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const gallery = useMemo(() => {
    if (!article) return [];
    if (Array.isArray(article.gallery) && article.gallery.length > 0) {
      return article.gallery;
    }
    if (article.image) {
      return [{ url: article.image, caption: '' }];
    }
    return [];
  }, [article]);

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: 'var(--space-16) var(--space-6)',
          color: '#64748B',
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '34px',
            height: '34px',
            border: '3px solid #E2E8F0',
            borderTopColor: '#1D4ED8',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            marginBottom: 'var(--space-3)',
          }}
        />
        <div>Memuat artikel...</div>
      </div>
    );
  }

  if (!article) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: 'var(--space-16) var(--space-6)',
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '8px', color: '#0F254A' }}>
          Artikel Tidak Ditemukan
        </h2>
        <p style={{ color: '#64748B', marginBottom: '20px', maxWidth: '420px' }}>
          Berita yang Anda cari mungkin telah diarsipkan atau tautan tidak valid.
        </p>
        <Button onClick={() => navigate('/berita')}>← Kembali ke Daftar Berita</Button>
      </div>
    );
  }

  const coverPhoto = gallery[0] || null;
  const extraPhotos = gallery.slice(1);
  const readMinutes = estimateReadMinutes(article.content);
  const paragraphs = String(article.content || '')
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div style={{ background: '#F8FAFC', minHeight: '100vh', padding: 'var(--space-6) clamp(1rem, 4vw, 1.5rem) var(--space-16)' }}>
      <article
        style={{
          maxWidth: '840px',
          margin: '0 auto',
          background: '#FFFFFF',
          borderRadius: '18px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 8px 26px -10px rgba(15, 23, 42, 0.08)',
          padding: 'clamp(1.25rem, 4vw, 2.75rem)',
        }}
      >
        {/* Breadcrumb */}
        <nav
          aria-label="Navigasi halaman"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.8rem',
            color: '#64748B',
            marginBottom: '16px',
            flexWrap: 'wrap',
          }}
        >
          <Link to="/" style={{ color: '#64748B', textDecoration: 'none' }}>
            Beranda
          </Link>
          <span>/</span>
          <Link to="/berita" style={{ color: '#64748B', textDecoration: 'none' }}>
            Berita
          </Link>
          <span>/</span>
          <span style={{ color: '#1D4ED8', fontWeight: 600 }}>{article.category}</span>
        </nav>

        {/* Back Link */}
        <button
          type="button"
          onClick={() => navigate('/berita')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#F1F5F9',
            border: '1px solid #E2E8F0',
            borderRadius: '9px',
            padding: '7px 14px',
            fontSize: '0.82rem',
            fontWeight: 700,
            color: '#334155',
            cursor: 'pointer',
            marginBottom: '18px',
          }}
        >
          <span>←</span>
          <span>Kembali ke Berita</span>
        </button>

        {/* Category + Major Tag + Pinned */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <span
            style={{
              padding: '4px 11px',
              background: '#EFF6FF',
              color: '#1D4ED8',
              fontSize: '0.76rem',
              fontWeight: 700,
              borderRadius: '7px',
              border: '1px solid #BFDBFE',
            }}
          >
            {article.category}
          </span>
          {article.majorTag && article.majorTag !== 'Umum' && (
            <span
              style={{
                padding: '4px 11px',
                background: '#F1F5F9',
                color: '#0F254A',
                fontSize: '0.76rem',
                fontWeight: 700,
                borderRadius: '7px',
                border: '1px solid #CBD5E1',
              }}
            >
              Jurusan {article.majorTag}
            </span>
          )}
          {article.pinned && (
            <span
              style={{
                padding: '4px 10px',
                background: '#FFFBEB',
                color: '#B45309',
                fontSize: '0.74rem',
                fontWeight: 700,
                borderRadius: '7px',
                border: '1px solid #FDE68A',
              }}
            >
              Berita Utama
            </span>
          )}
        </div>

        {/* Headline */}
        <h1
          style={{
            fontSize: 'clamp(1.45rem, 3.6vw, 2.25rem)',
            fontWeight: 900,
            lineHeight: 1.25,
            color: '#0F254A',
            letterSpacing: '-0.02em',
            margin: '0 0 16px',
            textAlign: 'left',
          }}
        >
          {article.title}
        </h1>

        {/* Author, Role, Date & 1-Click Share Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            paddingBottom: '18px',
            borderBottom: '1px solid #E2E8F0',
            marginBottom: '22px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#475569' }}>
            <strong style={{ color: '#0F172A' }}>{article.author}</strong>
            {article.authorRoleLabel && (
              <span style={{ color: '#64748B' }}>({article.authorRoleLabel})</span>
            )}
            <span style={{ color: '#CBD5E1' }}>·</span>
            <span>{formatDate(article.date)}</span>
            <span style={{ color: '#CBD5E1' }}>·</span>
            <span style={{ color: '#64748B' }}>{readMinutes} menit baca</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <a
              href={buildWhatsappShareUrl(article)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                minHeight: '36px',
                padding: '0 13px',
                borderRadius: '9px',
                background: '#0F766E',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                textDecoration: 'none',
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
              <span>Bagikan WA</span>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              style={{
                minHeight: '36px',
                padding: '0 12px',
                borderRadius: '9px',
                border: '1px solid #CBD5E1',
                background: copied ? '#EFF6FF' : '#FFFFFF',
                color: copied ? '#1D4ED8' : '#334155',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copied ? 'Tautan Tersalin' : 'Salin Tautan'}
            </button>
          </div>
        </div>

        {/* Cover Photo */}
        {coverPhoto && (
          <figure style={{ margin: '0 0 24px' }}>
            <div
              onClick={() => setLightboxPhoto(coverPhoto)}
              style={{
                width: '100%',
                maxHeight: '460px',
                borderRadius: '14px',
                overflow: 'hidden',
                background: '#0F254A',
                cursor: 'zoom-in',
                border: '1px solid #E2E8F0',
              }}
            >
              <img
                src={coverPhoto.url}
                alt={coverPhoto.caption || article.title}
                style={{
                  width: '100%',
                  height: '100%',
                  maxHeight: '460px',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </div>
            {coverPhoto.caption && (
              <figcaption style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '8px' }}>
                {coverPhoto.caption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Lead Summary */}
        {article.excerpt && (
          <div
            style={{
              fontSize: '1.02rem',
              lineHeight: 1.7,
              color: '#1E293B',
              fontWeight: 600,
              padding: '14px 18px',
              background: '#F8FAFC',
              borderRadius: '10px',
              borderLeft: '4px solid #1D4ED8',
              marginBottom: '22px',
            }}
          >
            {article.excerpt}
          </div>
        )}

        {/* Article Body */}
        <div style={{ fontSize: '1rem', lineHeight: 1.85, color: '#334155' }}>
          {paragraphs.map((paragraph, i) => (
            <p key={i} style={{ margin: '0 0 18px' }}>
              {paragraph}
            </p>
          ))}
        </div>

        {/* Additional Gallery Photos (2nd & 3rd photos) */}
        {extraPhotos.length > 0 && (
          <section style={{ marginTop: '28px', paddingTop: '22px', borderTop: '1px solid #E2E8F0' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800, color: '#0F254A' }}>
              Dokumentasi Kegiatan Lainnya
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
                gap: '14px',
              }}
            >
              {extraPhotos.map((photo, idx) => (
                <figure key={idx} style={{ margin: 0 }}>
                  <div
                    onClick={() => setLightboxPhoto(photo)}
                    style={{
                      borderRadius: '12px',
                      overflow: 'hidden',
                      border: '1px solid #E2E8F0',
                      cursor: 'zoom-in',
                      background: '#F1F5F9',
                    }}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `${article.title} — Foto ${idx + 2}`}
                      style={{
                        width: '100%',
                        height: '220px',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </div>
                  {photo.caption && (
                    <figcaption style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '6px' }}>
                      {photo.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Footer Attribution & Share Again */}
        <div
          style={{
            marginTop: '32px',
            paddingTop: '20px',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0F254A' }}>
              {SCHOOL_INFO.name}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
              {SCHOOL_INFO.address}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <a
              href={buildWhatsappShareUrl(article)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                minHeight: '40px',
                padding: '0 16px',
                borderRadius: '9px',
                background: '#F0FDFA',
                border: '1px solid #99F6E4',
                color: '#0F766E',
                fontWeight: 700,
                fontSize: '0.84rem',
                display: 'inline-flex',
                alignItems: 'center',
                textDecoration: 'none',
              }}
            >
              Bagikan ke WhatsApp
            </a>
            <button
              type="button"
              onClick={() => navigate('/berita')}
              style={{
                minHeight: '40px',
                padding: '0 18px',
                borderRadius: '9px',
                background: '#1D4ED8',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.84rem',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Berita Lainnya →
            </button>
          </div>
        </div>
      </article>

      {/* Related Public Articles */}
      {relatedNews.length > 0 && (
        <section style={{ maxWidth: '840px', margin: '32px auto 0' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800, color: '#0F254A' }}>
            Berita & Kegiatan Terkait
          </h2>
          <div className="berita-grid-3">
            {relatedNews.map((rel) => (
              <article
                key={rel.id}
                onClick={() => navigate(`/berita/${rel.id}`)}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderTop: '4px solid #1D4ED8',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ height: '135px', background: '#0F254A', overflow: 'hidden' }}>
                  <img
                    src={rel.image || '/images/gedung_sekolah.jpg'}
                    alt={rel.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1D4ED8' }}>
                    {rel.category}
                    {rel.majorTag && rel.majorTag !== 'Umum' ? ` · ${rel.majorTag}` : ''}
                  </div>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      color: '#0F172A',
                      lineHeight: 1.38,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {rel.title}
                  </h3>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 'auto', paddingTop: '6px' }}>
                    {formatDate(rel.date)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Lightweight Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            background: 'rgba(15, 23, 42, 0.85)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '920px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}
          >
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.caption || article.title}
              style={{
                maxWidth: '100%',
                maxHeight: '78vh',
                borderRadius: '12px',
                objectFit: 'contain',
                background: '#0F172A',
              }}
            />
            {lightboxPhoto.caption && (
              <p style={{ margin: 0, color: '#E2E8F0', fontSize: '0.88rem', textAlign: 'center' }}>
                {lightboxPhoto.caption}
              </p>
            )}
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              style={{
                minHeight: '38px',
                padding: '0 18px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255,255,255,0.12)',
                color: '#FFFFFF',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Tutup Foto
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
