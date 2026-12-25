/* ============================================================
   PortalEditorialQueuePanel.jsx — Antrean & Manajemen Berita Portal
   Digunakan di dalam Portal Control Unit khusus Admin Web Profil.
   Fitur: Review antrean guru, edit/poles, Setujui & Publish,
   Minta Revisi (dengan catatan), Pin, Arsip, Upload maks 3 foto
   auto-kompres, dan tombol 1-klik Bagikan ke WhatsApp.
   ============================================================ */

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addNews,
  deleteNews,
  getEditorialQueue,
  reviewNewsArticle,
  updateNews,
} from '../../services/api';
import {
  EDITORIAL_AUDIENCE_OPTIONS,
  EDITORIAL_INTERNAL_CATEGORIES,
  EDITORIAL_MAJOR_TAGS,
  EDITORIAL_PUBLIC_CATEGORIES,
  EDITORIAL_STATUS_META,
  EDITORIAL_VISIBILITY_META,
  SCHOOL_INFO,
} from '../../config/constants';
import { compressEditorialPhoto, MAX_EDITORIAL_PHOTOS } from '../../utils/imageCompress';
import { SAMPLE_BERITA } from '../../data/sampleBerita';
import Modal from '../ui/Modal';
import Toast from '../ui/Toast';

const STATUS_TABS = [
  { key: 'menunggu_review', label: 'Antrean Review' },
  { key: 'tayang', label: 'Sudah Tayang' },
  { key: 'revisi', label: 'Perlu Revisi' },
  { key: 'draft', label: 'Draf' },
  { key: 'arsip', label: 'Diarsipkan' },
  { key: 'all', label: 'Semua' },
];

const inputStyle = {
  width: '100%',
  padding: '0.62rem 0.85rem',
  borderRadius: '10px',
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#0F172A',
  fontSize: '0.88rem',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 700,
  color: '#334155',
  marginBottom: '6px',
};

function buildShareWhatsappUrl(article) {
  const origin = typeof window !== 'undefined' ? window.location.origin : SCHOOL_INFO.website;
  const url = `${origin}/berita/${encodeURIComponent(article.id)}`;
  const text = [
    `*${article.title}*`,
    '',
    article.excerpt || '',
    '',
    `Baca selengkapnya di website resmi ${SCHOOL_INFO.name}:`,
    url,
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function getTodayYmd() {
  return new Date().toISOString().split('T')[0];
}

const EMPTY_EDITOR = {
  title: '',
  visibility: 'publik',
  audience: 'semua',
  category: EDITORIAL_PUBLIC_CATEGORIES[0],
  majorTag: 'Umum',
  date: getTodayYmd(),
  expiresAt: '',
  pinned: false,
  status: 'tayang',
  excerpt: '',
  content: '',
  gallery: [],
};

export default function PortalEditorialQueuePanel({ initialStatusTab = 'menunggu_review' }) {
  const queryClient = useQueryClient();

  const [statusTab, setStatusTab] = useState(initialStatusTab);
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);

  const [previewItem, setPreviewItem] = useState(null);
  const [reviseTarget, setReviseTarget] = useState(null);
  const [reviseNote, setReviseNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_EDITOR);
  const [compressing, setCompressing] = useState(false);

  const { data: queueData, isLoading } = useQuery({
    queryKey: ['portal-editorial-queue'],
    queryFn: () => getEditorialQueue({ status: 'all', visibility: 'all' }),
  });

  const allItems = queueData?.items || [];
  const counts = queueData?.counts || {};

  const invalidateAllNews = () => {
    queryClient.invalidateQueries({ queryKey: ['portal-editorial-queue'] });
    queryClient.invalidateQueries({ queryKey: ['news-admin'] });
    queryClient.invalidateQueries({ queryKey: ['news'] });
    queryClient.invalidateQueries({ queryKey: ['internal-news'] });
    queryClient.invalidateQueries({ queryKey: ['my-news-submissions'] });
  };

  const reviewMutation = useMutation({
    mutationFn: ({ id, payload }) => reviewNewsArticle(id, payload),
    onSuccess: (res) => {
      if (res?.success) {
        invalidateAllNews();
        setReviseTarget(null);
        setReviseNote('');
        setPreviewItem(null);
        setToast({ message: res.message || 'Status artikel berhasil diperbarui.', type: 'success' });
      } else {
        setToast({ message: res?.error || 'Gagal memproses moderasi.', type: 'error' });
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingItem) return updateNews(editingItem.id, payload);
      return addNews(payload);
    },
    onSuccess: (res) => {
      if (res?.success) {
        invalidateAllNews();
        setEditorOpen(false);
        setEditingItem(null);
        setForm(EMPTY_EDITOR);
        setToast({ message: res.message || 'Artikel berhasil disimpan.', type: 'success' });
      } else {
        setToast({ message: res?.error || 'Gagal menyimpan artikel.', type: 'error' });
      }
    },
  });

  const missingSamples = useMemo(() => {
    const existingTitles = new Set(allItems.map((i) => String(i.title || '').trim().toLowerCase()));
    return SAMPLE_BERITA.filter(
      (sample) => !existingTitles.has(sample.title.trim().toLowerCase())
    );
  }, [allItems]);

  const seedSamplesMutation = useMutation({
    mutationFn: async () => {
      let savedCount = 0;
      for (const sample of missingSamples) {
        const res = await addNews({
          title: sample.title,
          excerpt: sample.excerpt,
          content: sample.content,
          category: sample.category,
          visibility: sample.visibility,
          audience: sample.audience,
          majorTag: sample.majorTag,
          status: sample.status,
          pinned: sample.pinned,
          author: sample.author,
          authorRoleLabel: sample.authorRoleLabel,
          date: sample.date,
          image: sample.image,
          gallery: sample.gallery,
        });
        if (!res?.success) {
          return { success: false, error: res?.error || 'Gagal menyimpan contoh berita ke database.' };
        }
        savedCount += 1;
      }
      return { success: true, savedCount };
    },
    onSuccess: (res) => {
      if (res?.success) {
        invalidateAllNews();
        setToast({
          message: `${res.savedCount} contoh berita berhasil disimpan ke database Firebase.`,
          type: 'success',
        });
      } else {
        setToast({ message: res?.error || 'Gagal menyimpan contoh berita.', type: 'error' });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteNews(id),
    onSuccess: (res) => {
      if (res?.success) {
        invalidateAllNews();
        setDeleteTarget(null);
        setPreviewItem(null);
        setToast({ message: res.message || 'Artikel dihapus.', type: 'success' });
      } else {
        setToast({ message: res?.error || 'Gagal menghapus artikel.', type: 'error' });
      }
    },
  });

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      const matchStatus = statusTab === 'all' || item.status === statusTab;
      const matchVis = visibilityFilter === 'all' || item.visibility === visibilityFilter;
      const matchSearch =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.author || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.majorTag || '').toLowerCase().includes(q);
      return matchStatus && matchVis && matchSearch;
    });
  }, [allItems, statusTab, visibilityFilter, search]);

  const openCreate = () => {
    setEditingItem(null);
    setForm({ ...EMPTY_EDITOR, date: getTodayYmd() });
    setEditorOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || '',
      visibility: item.visibility || 'publik',
      audience: item.audience || 'semua',
      category: item.category || EDITORIAL_PUBLIC_CATEGORIES[0],
      majorTag: item.majorTag || 'Umum',
      date: item.date || getTodayYmd(),
      expiresAt: item.expiresAt || '',
      pinned: Boolean(item.pinned),
      status: item.status || 'tayang',
      excerpt: item.excerpt || '',
      content: item.content || '',
      gallery: Array.isArray(item.gallery) ? item.gallery : item.image ? [{ url: item.image, caption: '' }] : [],
    });
    setPreviewItem(null);
    setEditorOpen(true);
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_EDITORIAL_PHOTOS - form.gallery.length;
    if (remaining <= 0) {
      setToast({ message: `Maksimal ${MAX_EDITORIAL_PHOTOS} foto per artikel.`, type: 'error' });
      return;
    }

    setCompressing(true);
    try {
      const added = [];
      for (const file of files.slice(0, remaining)) {
        const compressed = await compressEditorialPhoto(file);
        added.push({
          url: compressed.dataUrl,
          caption: '',
          metaInfo: `${compressed.originalSizeKb} KB → ${compressed.compressedSizeKb} KB${compressed.isLandscape ? '' : ' (Potret)'}`,
        });
      }
      setForm((prev) => ({ ...prev, gallery: [...prev.gallery, ...added] }));
    } catch (err) {
      setToast({ message: err.message || 'Gagal mengompres foto.', type: 'error' });
    } finally {
      setCompressing(false);
    }
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (form.title.trim().length < 5 || form.content.trim().length < 20) {
      setToast({ message: 'Judul minimal 5 karakter dan isi berita minimal 20 karakter.', type: 'error' });
      return;
    }
    saveMutation.mutate({
      title: form.title.trim(),
      visibility: form.visibility,
      audience: form.audience,
      category: form.category,
      majorTag: form.majorTag,
      date: form.date,
      expiresAt: form.visibility === 'publik' ? null : form.expiresAt || null,
      pinned: Boolean(form.pinned),
      status: form.status,
      excerpt: form.excerpt.trim(),
      content: form.content.trim(),
      gallery: form.gallery.map((g) => ({ url: g.url, caption: g.caption || '' })),
      image: form.gallery[0]?.url || null,
    });
  };

  const availableCategories =
    form.visibility === 'internal' ? EDITORIAL_INTERNAL_CATEGORIES : EDITORIAL_PUBLIC_CATEGORIES;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header + Primary Create CTA */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: '1.25rem', fontWeight: 800, color: '#0F254A' }}>
            Antrean & Manajemen Berita Portal
          </h2>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Tinjau kiriman kegiatan dari guru, rapikan teks, lalu setujui agar tayang di Website Profil sekolah.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {!isLoading && missingSamples.length > 0 && (
            <button
              type="button"
              disabled={seedSamplesMutation.isPending}
              onClick={() => seedSamplesMutation.mutate()}
              style={{
                minHeight: '42px',
                padding: '0 16px',
                borderRadius: '10px',
                background: '#FFFFFF',
                color: '#1D4ED8',
                border: '1px solid #BFDBFE',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: seedSamplesMutation.isPending ? 'wait' : 'pointer',
                opacity: seedSamplesMutation.isPending ? 0.7 : 1,
              }}
            >
              {seedSamplesMutation.isPending
                ? 'Menyimpan...'
                : `+ Muat ${missingSamples.length} Contoh ke Database`}
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            style={{
              minHeight: '42px',
              padding: '0 18px',
              borderRadius: '10px',
              background: '#1D4ED8',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Tulis Berita Baru
          </button>
        </div>
      </div>

      {/* Status Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          flexWrap: 'wrap',
          borderBottom: '1px solid #E2E8F0',
          paddingBottom: '12px',
        }}
      >
        {STATUS_TABS.map((tab) => {
          const active = statusTab === tab.key;
          const countVal = tab.key === 'all' ? counts.total || 0 : counts[tab.key] || 0;
          const isPendingHighlight = tab.key === 'menunggu_review' && countVal > 0;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusTab(tab.key)}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: active ? '1.5px solid #1D4ED8' : '1px solid #E2E8F0',
                background: active ? '#EFF6FF' : '#FFFFFF',
                color: active ? '#1D4ED8' : '#475569',
                fontSize: '0.82rem',
                fontWeight: active ? 700 : 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  minWidth: '20px',
                  height: '20px',
                  padding: '0 6px',
                  borderRadius: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isPendingHighlight ? '#D97706' : active ? '#1D4ED8' : '#F1F5F9',
                  color: isPendingHighlight || active ? '#FFFFFF' : '#475569',
                }}
              >
                {countVal}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Visibility Filter */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul, penulis, kategori, atau jurusan (mis. TITL, DKV)..."
          style={{ ...inputStyle, flex: '1 1 240px', maxWidth: '420px' }}
        />
        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value)}
          style={{ ...inputStyle, width: 'auto', minWidth: '175px' }}
          aria-label="Filter tujuan tayang"
        >
          <option value="all">Semua Tujuan Tayang</option>
          <option value="publik">Publik (Web Profil)</option>
          <option value="keduanya">Publik & Internal</option>
          <option value="internal">Internal SIA</option>
        </select>
      </div>

      {/* Article List */}
      {isLoading ? (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '2.5rem',
            textAlign: 'center',
            color: '#64748B',
            fontSize: '0.9rem',
          }}
        >
          Memuat antrean berita...
        </div>
      ) : filteredItems.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '2.5rem 1.5rem',
            textAlign: 'center',
            color: '#64748B',
            fontSize: '0.9rem',
          }}
        >
          {statusTab === 'menunggu_review'
            ? 'Belum ada kiriman berita baru yang menunggu tinjauan saat ini.'
            : 'Tidak ada artikel yang cocok dengan filter ini.'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {filteredItems.map((item) => {
            const stMeta = EDITORIAL_STATUS_META[item.status] || EDITORIAL_STATUS_META.tayang;
            const visMeta = EDITORIAL_VISIBILITY_META[item.visibility] || EDITORIAL_VISIBILITY_META.publik;
            const canSharePublic =
              item.status === 'tayang' && (item.visibility === 'publik' || item.visibility === 'keduanya');

            return (
              <div
                key={item.id}
                style={{
                  background: '#FFFFFF',
                  border: item.status === 'menunggu_review' ? '1.5px solid #FDE68A' : '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: 'clamp(1rem, 2.5vw, 1.35rem)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  {/* Cover Thumbnail */}
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.title}
                      style={{
                        width: '124px',
                        height: '86px',
                        objectFit: 'cover',
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                        flexShrink: 0,
                      }}
                    />
                  )}

                  {/* Metadata & Summary */}
                  <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '6px' }}>
                      <span
                        style={{
                          padding: '2px 9px',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: stMeta.color,
                          background: stMeta.bg,
                          border: `1px solid ${stMeta.border}`,
                        }}
                      >
                        {stMeta.label}
                      </span>
                      <span
                        style={{
                          padding: '2px 9px',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: visMeta.color,
                          background: visMeta.bg,
                          border: `1px solid ${visMeta.border}`,
                        }}
                      >
                        {visMeta.shortLabel}
                      </span>
                      <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#334155', background: '#F1F5F9', padding: '2px 8px', borderRadius: '6px' }}>
                        {item.category}
                      </span>
                      {item.majorTag && item.majorTag !== 'Umum' && (
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F254A', background: '#E2E8F0', padding: '2px 8px', borderRadius: '6px' }}>
                          {item.majorTag}
                        </span>
                      )}
                      {item.pinned && (
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1D4ED8' }}>
                          • Disematkan
                        </span>
                      )}
                    </div>

                    <h3
                      style={{
                        margin: '0 0 6px',
                        fontSize: '1.02rem',
                        fontWeight: 800,
                        color: '#0F172A',
                        lineHeight: 1.35,
                      }}
                    >
                      {item.title}
                    </h3>

                    <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: '#475569', lineHeight: 1.55 }}>
                      {item.excerpt}
                    </p>

                    <div style={{ fontSize: '0.76rem', color: '#64748B', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                      <span>
                        Penulis: <strong style={{ color: '#334155' }}>{item.author}</strong> ({item.authorRoleLabel})
                      </span>
                      <span>•</span>
                      <span>Tanggal: {item.date}</span>
                      {item.gallery?.length > 0 && (
                        <>
                          <span>•</span>
                          <span>{item.gallery.length} Foto</span>
                        </>
                      )}
                    </div>

                    {item.reviewNote && (
                      <div
                        style={{
                          marginTop: '10px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: '#FEF2F2',
                          border: '1px solid #FECACA',
                          fontSize: '0.8rem',
                          color: '#991B1B',
                        }}
                      >
                        <strong>Catatan Revisi:</strong> {item.reviewNote}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Bar */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    paddingTop: '12px',
                    borderTop: '1px solid #F1F5F9',
                  }}
                >
                  {(item.status === 'menunggu_review' || item.status === 'revisi' || item.status === 'draft') && (
                    <button
                      type="button"
                      disabled={reviewMutation.isPending}
                      onClick={() => reviewMutation.mutate({ id: item.id, payload: { action: 'approve' } })}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#059669',
                        color: '#FFFFFF',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Setujui & Publish
                    </button>
                  )}

                  {item.status === 'menunggu_review' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReviseTarget(item);
                        setReviseNote(item.reviewNote || '');
                      }}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: '1px solid #FCA5A5',
                        background: '#FEF2F2',
                        color: '#B91C1C',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Minta Revisi
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#334155',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Pratinjau
                  </button>

                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#1D4ED8',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Edit
                  </button>

                  {item.status === 'tayang' && (
                    <button
                      type="button"
                      disabled={reviewMutation.isPending}
                      onClick={() =>
                        reviewMutation.mutate({
                          id: item.id,
                          payload: { action: item.pinned ? 'unpin' : 'pin' },
                        })
                      }
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        background: item.pinned ? '#EFF6FF' : '#FFFFFF',
                        color: item.pinned ? '#1D4ED8' : '#475569',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {item.pinned ? 'Lepas Sematan' : 'Sematkan'}
                    </button>
                  )}

                  {item.status === 'tayang' ? (
                    <button
                      type="button"
                      disabled={reviewMutation.isPending}
                      onClick={() => reviewMutation.mutate({ id: item.id, payload: { action: 'archive' } })}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        background: '#F8FAFC',
                        color: '#475569',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Arsipkan
                    </button>
                  ) : item.status === 'arsip' ? (
                    <button
                      type="button"
                      disabled={reviewMutation.isPending}
                      onClick={() => reviewMutation.mutate({ id: item.id, payload: { action: 'unarchive' } })}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid #A7F3D0',
                        background: '#ECFDF5',
                        color: '#047857',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Tayangkan Lagi
                    </button>
                  ) : null}

                  {canSharePublic && (
                    <a
                      href={buildShareWhatsappUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid #99F6E4',
                        background: '#F0FDFA',
                        color: '#0F766E',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Bagikan WA
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: '1px solid #FECACA',
                      background: '#FFFFFF',
                      color: '#DC2626',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      marginLeft: 'auto',
                    }}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 1: PRATINJAU ARTIKEL LENGKAP */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title="Pratinjau Artikel"
        size="lg"
      >
        {previewItem && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
              {previewItem.category} • {previewItem.majorTag} • {previewItem.date} • Oleh{' '}
              <strong>{previewItem.author}</strong> ({previewItem.authorRoleLabel})
            </div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
              {previewItem.title}
            </h3>

            {previewItem.gallery?.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                  gap: '10px',
                }}
              >
                {previewItem.gallery.map((photo, idx) => (
                  <figure key={idx} style={{ margin: 0 }}>
                    <img
                      src={photo.url}
                      alt={photo.caption || previewItem.title}
                      style={{
                        width: '100%',
                        height: '175px',
                        objectFit: 'cover',
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                      }}
                    />
                    {photo.caption && (
                      <figcaption style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '4px' }}>
                        {photo.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}

            <div style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.75, whiteSpace: 'pre-line' }}>
              {previewItem.content}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                justifyContent: 'flex-end',
                paddingTop: '12px',
                borderTop: '1px solid #E2E8F0',
              }}
            >
              <button
                type="button"
                onClick={() => openEdit(previewItem)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                Edit Isi / Judul
              </button>
              {previewItem.status !== 'tayang' && (
                <button
                  type="button"
                  disabled={reviewMutation.isPending}
                  onClick={() => reviewMutation.mutate({ id: previewItem.id, payload: { action: 'approve' } })}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#059669',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  Setujui & Publish Sekarang
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 2: MINTA REVISI */}
      <Modal
        isOpen={Boolean(reviseTarget)}
        onClose={() => setReviseTarget(null)}
        title="Kembalikan untuk Revisi"
      >
        {reviseTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
              Tuliskan catatan singkat untuk <strong>{reviseTarget.author}</strong> mengenai hal yang perlu dilengkapi pada artikel{' '}
              <em>"{reviseTarget.title}"</em>.
            </p>
            <div>
              <label htmlFor="portal-revise-note" style={labelStyle}>
                Catatan Revisi *
              </label>
              <textarea
                id="portal-revise-note"
                rows={3}
                value={reviseNote}
                onChange={(e) => setReviseNote(e.target.value)}
                placeholder="Contoh: Mohon tambahkan 1 foto mendatar kegiatan praktik siswa dan lengkapi nama kelasnya."
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setReviseTarget(null)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={reviewMutation.isPending || reviseNote.trim().length < 4}
                onClick={() =>
                  reviewMutation.mutate({
                    id: reviseTarget.id,
                    payload: { action: 'revise', reviewNote: reviseNote.trim() },
                  })
                }
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                Kirim Catatan Revisi
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 3: TULIS / EDIT BERITA */}
      <Modal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingItem ? 'Edit & Rapikan Artikel' : 'Tulis Berita Baru'}
        size="lg"
      >
        <form onSubmit={handleSaveForm} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Tujuan Tayang *</label>
              <select
                value={form.visibility}
                onChange={(e) => {
                  const nextVis = e.target.value;
                  const cats = nextVis === 'internal' ? EDITORIAL_INTERNAL_CATEGORIES : EDITORIAL_PUBLIC_CATEGORIES;
                  setForm((prev) => ({
                    ...prev,
                    visibility: nextVis,
                    category: cats.includes(prev.category) ? prev.category : cats[0],
                  }));
                }}
                style={inputStyle}
              >
                <option value="publik">Publik (Web Profil)</option>
                <option value="keduanya">Publik & Internal SIA</option>
                <option value="internal">Internal (Khusus SIA)</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>Kategori *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                style={inputStyle}
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Tag Jurusan</label>
              <select
                value={form.majorTag}
                onChange={(e) => setForm((prev) => ({ ...prev, majorTag: e.target.value }))}
                style={inputStyle}
              >
                {EDITORIAL_MAJOR_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Judul Berita *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Contoh: Siswa XI TKR Laksanakan Praktik Servis Injeksi Bersama Instruktur Industri"
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Tanggal Kegiatan *</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Status Tayang</label>
              <select
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                style={inputStyle}
              >
                <option value="tayang">Langsung Tayang</option>
                <option value="draft">Simpan sebagai Draf</option>
                <option value="menunggu_review">Masuk Antrean Review</option>
                <option value="arsip">Arsipkan</option>
              </select>
            </div>

            {form.visibility !== 'publik' && (
              <div>
                <label style={labelStyle}>Target Pembaca Internal</label>
                <select
                  value={form.audience}
                  onChange={(e) => setForm((prev) => ({ ...prev, audience: e.target.value }))}
                  style={inputStyle}
                >
                  {EDITORIAL_AUDIENCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {form.visibility !== 'publik' && (
            <div style={{ maxWidth: '240px' }}>
              <label style={labelStyle}>Berlaku Sampai Tanggal (Opsional)</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm((prev) => ({ ...prev, expiresAt: e.target.value }))}
                style={inputStyle}
              />
            </div>
          )}

          <div>
            <label style={labelStyle}>Isi Berita *</label>
            <textarea
              rows={6}
              required
              value={form.content}
              onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
              placeholder="Tuliskan isi berita atau dokumentasi kegiatan secara jelas..."
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
            />
          </div>

          {/* Photo Upload (Max 3 with Auto-Compress) */}
          <div style={{ padding: '14px', borderRadius: '12px', background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>
                Foto Dokumentasi ({form.gallery.length}/{MAX_EDITORIAL_PHOTOS} — Auto-Kompres Ringan)
              </label>
              {form.gallery.length < MAX_EDITORIAL_PHOTOS && (
                <label
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    background: '#1D4ED8',
                    color: '#FFFFFF',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: compressing ? 'wait' : 'pointer',
                  }}
                >
                  {compressing ? 'Mengompres...' : '+ Pilih Foto'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={compressing}
                    onChange={handlePhotoUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748B', marginBottom: form.gallery.length ? '10px' : 0 }}>
              Foto pertama otomatis menjadi sampul utama. Disarankan foto mendatar (landscape) agar tampil utuh.
            </div>

            {form.gallery.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '10px' }}>
                {form.gallery.map((photo, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: '10px',
                      padding: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <img
                      src={photo.url}
                      alt={`Foto ${idx + 1}`}
                      style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                    <div style={{ fontSize: '0.72rem', color: '#475569', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{idx === 0 ? 'Sampul Utama' : `Foto ${idx + 1}`}</span>
                      {photo.metaInfo && <span style={{ color: '#059669' }}>{photo.metaInfo}</span>}
                    </div>
                    <input
                      type="text"
                      value={photo.caption || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          gallery: prev.gallery.map((g, i) => (i === idx ? { ...g, caption: val } : g)),
                        }));
                      }}
                      placeholder="Keterangan singkat (opsional)"
                      style={{ ...inputStyle, padding: '5px 8px', fontSize: '0.76rem' }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          gallery: prev.gallery.filter((_, i) => i !== idx),
                        }))
                      }
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: '1px solid #FECACA',
                        background: '#FEF2F2',
                        color: '#DC2626',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Hapus Foto
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm((prev) => ({ ...prev, pinned: e.target.checked }))}
            />
            <span>Sematkan (Pin) artikel ini di posisi paling atas</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '8px', borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#334155',
                fontWeight: 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: 'none',
                background: '#1D4ED8',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
              }}
            >
              {saveMutation.isPending ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan & Terbitkan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: KONFIRMASI HAPUS */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Artikel?"
      >
        {deleteTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
              Artikel <strong>"{deleteTarget.title}"</strong> akan dihapus permanen. Jika hanya ingin menyembunyikan dari website, gunakan tombol <strong>Arsipkan</strong>.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
