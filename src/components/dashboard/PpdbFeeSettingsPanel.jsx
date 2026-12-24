/* ============================================================
   PpdbFeeSettingsPanel.jsx — Pengaturan PPDB, Pengumuman Publik,
   Jadwal Gelombang, Berkas Daftar Ulang & Rincian Biaya Per Jurusan.
   Single-elevation minimalist UI, zero emojis.
   ============================================================ */

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getPPDBConfig, savePPDBConfig } from '../../services/api';
import { formatRupiah } from '../../utils/ppdbPacketPdf';
import { CANONICAL_PPDB_REQUIREMENTS } from '../../utils/verifierLogic';
import Card from '../ui/Card';
import Button from '../ui/Button';

const MAJOR_CODES = ['TKR', 'TSM', 'TITL', 'DKV'];
const WAVE_STATUS_OPTIONS = [
  { value: 'dibuka', label: 'Sedang Dibuka' },
  { value: 'segera', label: 'Akan Datang' },
  { value: 'ditutup', label: 'Ditutup' },
];

const inputStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#0F172A',
  fontSize: '0.88rem',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#475569',
  marginBottom: '5px',
};

const sectionHeadingStyle = {
  fontSize: '0.82rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: '#1D4ED8',
  margin: '20px 0 12px',
  paddingTop: '16px',
  borderTop: '1px solid #E2E8F0',
};

export default function PpdbFeeSettingsPanel({ onToast }) {
  const queryClient = useQueryClient();
  const [activeMajor, setActiveMajor] = useState('TKR');
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(null);
  const [newRequirement, setNewRequirement] = useState('');
  const [localFeedback, setLocalFeedback] = useState(null);

  const { data: ppdbConfig, isLoading } = useQuery({
    queryKey: ['ppdb-admin-config'],
    queryFn: getPPDBConfig,
  });

  useEffect(() => {
    const cfg = ppdbConfig?.data || (ppdbConfig && !('success' in ppdbConfig) ? ppdbConfig : null);
    if (!cfg) return;
    setDraft({
      ppdbOpen: Boolean(cfg.ppdbOpen),
      ppdbYear: cfg.ppdbYear || '2026/2027',
      ppdbContactWhatsapp: cfg.ppdbContactWhatsapp || '',
      ppdbAnnouncementTitle: cfg.ppdbAnnouncementTitle || 'Pengumuman & Jadwal Resmi SPMB / PPDB',
      ppdbAnnouncementBody: cfg.ppdbAnnouncementBody || '',
      ppdbServiceHours: cfg.ppdbServiceHours || '',
      ppdbVerificationNote: cfg.ppdbVerificationNote || '',
      ppdbWaves: Array.isArray(cfg.ppdbWaves)
        ? cfg.ppdbWaves.map((w, idx) => ({
            id: w.id || `wave-${idx + 1}`,
            name: w.name || '',
            dateRange: w.dateRange || '',
            note: w.note || '',
            status: w.status || 'segera',
          }))
        : [],
      ppdbClosedMessage: cfg.ppdbClosedMessage || '',
      ppdbAcceptanceNote: cfg.ppdbAcceptanceNote || '',
      ppdbRequirements: Array.isArray(cfg.ppdbRequirements)
        ? [...cfg.ppdbRequirements]
        : [],
      ppdbFeesByMajor: JSON.parse(JSON.stringify(cfg.ppdbFeesByMajor || {})),
      ppdbTutorialVideos: {
        youtube: cfg.ppdbTutorialVideos?.youtube || '',
        instagram: cfg.ppdbTutorialVideos?.instagram || '',
        tiktok: cfg.ppdbTutorialVideos?.tiktok || '',
      },
    });
  }, [ppdbConfig]);

  if (isLoading || !draft) {
    return (
      <Card>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Memuat konfigurasi PPDB, jadwal gelombang, dan rincian pembiayaan...
        </div>
      </Card>
    );
  }

  const currentMajorFee = draft.ppdbFeesByMajor?.[activeMajor] || {
    majorCode: activeMajor,
    majorName: activeMajor,
    items: [],
    paymentNote: '',
  };

  const majorTotal = (currentMajorFee.items || []).reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const updateMajorField = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      ppdbFeesByMajor: {
        ...prev.ppdbFeesByMajor,
        [activeMajor]: {
          ...prev.ppdbFeesByMajor[activeMajor],
          [field]: value,
        },
      },
    }));
  };

  const updateFeeItem = (idx, field, value) => {
    const nextItems = [...(currentMajorFee.items || [])];
    nextItems[idx] = {
      ...nextItems[idx],
      [field]: field === 'amount' ? Math.max(0, Number(String(value).replace(/[^\d]/g, '')) || 0) : value,
    };
    updateMajorField('items', nextItems);
  };

  const addFeeItem = () => {
    const nextItems = [
      ...(currentMajorFee.items || []),
      {
        id: `${activeMajor.toLowerCase()}-${Date.now()}`,
        label: '',
        amount: 0,
        note: '',
      },
    ];
    updateMajorField('items', nextItems);
  };

  const removeFeeItem = (idx) => {
    const nextItems = (currentMajorFee.items || []).filter((_, i) => i !== idx);
    updateMajorField('items', nextItems);
  };

  const updateWave = (idx, field, value) => {
    setDraft((prev) => {
      const nextWaves = [...(prev.ppdbWaves || [])];
      nextWaves[idx] = { ...nextWaves[idx], [field]: value };
      return { ...prev, ppdbWaves: nextWaves };
    });
  };

  const addWave = () => {
    if ((draft.ppdbWaves || []).length >= 6) return;
    setDraft((prev) => ({
      ...prev,
      ppdbWaves: [
        ...(prev.ppdbWaves || []),
        {
          id: `wave-${Date.now()}`,
          name: `Gelombang ${(prev.ppdbWaves || []).length + 1}`,
          dateRange: '',
          note: '',
          status: 'segera',
        },
      ],
    }));
  };

  const removeWave = (idx) => {
    setDraft((prev) => ({
      ...prev,
      ppdbWaves: (prev.ppdbWaves || []).filter((_, i) => i !== idx),
    }));
  };

  const addRequirement = () => {
    const cleaned = newRequirement.trim();
    if (!cleaned) return;
    setDraft((prev) => ({
      ...prev,
      ppdbRequirements: [...prev.ppdbRequirements, cleaned],
    }));
    setNewRequirement('');
  };

  const removeRequirement = (idx) => {
    setDraft((prev) => ({
      ...prev,
      ppdbRequirements: prev.ppdbRequirements.filter((_, i) => i !== idx),
    }));
  };

  const syncRequirementsWithBackend = () => {
    setDraft((prev) => ({
      ...prev,
      ppdbRequirements: [...CANONICAL_PPDB_REQUIREMENTS],
    }));
    setLocalFeedback({
      type: 'success',
      text: 'Daftar berkas disamakan dengan checklist Verifikasi PPDB. Klik Simpan Pengaturan untuk menerapkan.',
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setLocalFeedback(null);
    const res = await savePPDBConfig(draft);
    setSaving(false);

    if (res?.success) {
      queryClient.invalidateQueries({ queryKey: ['ppdb-admin-config'] });
      queryClient.invalidateQueries({ queryKey: ['ppdb-public-config'] });
      const msg = res.message || 'Pengaturan PPDB, pengumuman, jadwal gelombang & biaya jurusan berhasil disimpan.';
      if (onToast) {
        onToast({ type: 'success', message: msg });
      } else {
        setLocalFeedback({ type: 'success', message: msg });
      }
    } else {
      const errMsg = res?.error || 'Gagal menyimpan pengaturan PPDB.';
      if (onToast) {
        onToast({ type: 'error', message: errMsg });
      } else {
        setLocalFeedback({ type: 'error', message: errMsg });
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {localFeedback && (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            border: localFeedback.type === 'success' ? '1px solid #A7F3D0' : '1px solid #FECACA',
            background: localFeedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: localFeedback.type === 'success' ? '#065F46' : '#991B1B',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          {localFeedback.message}
        </div>
      )}

      {/* Bagian 1: Pengumuman Publik, Jadwal Gelombang & Syarat Berkas */}
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
            paddingBottom: '18px',
            borderBottom: '1px solid #E2E8F0',
            marginBottom: '20px',
          }}
        >
          <div>
            <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, margin: '0 0 4px' }}>
              Pengumuman PPDB, Jadwal Gelombang & Berkas Persyaratan
            </h2>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
              Semua teks, tahun ajaran, tanggal gelombang, dan daftar berkas tampil langsung di halaman PPDB publik sebelum calon siswa mengisi formulir.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, ppdbOpen: !prev.ppdbOpen }))}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              border: draft.ppdbOpen ? '1px solid #059669' : '1px solid #DC2626',
              background: draft.ppdbOpen ? '#ECFDF5' : '#FEF2F2',
              color: draft.ppdbOpen ? '#065F46' : '#991B1B',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            {draft.ppdbOpen ? 'Status: PPDB Dibuka (Klik untuk Tutup)' : 'Status: PPDB Ditutup (Klik untuk Buka)'}
          </button>
        </div>

        {/* Info Umum Tahun Ajaran & Kontak */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
          <div>
            <label style={labelStyle}>Tahun Ajaran SPMB / PPDB</label>
            <input
              type="text"
              value={draft.ppdbYear}
              onChange={(e) => setDraft((prev) => ({ ...prev, ppdbYear: e.target.value }))}
              placeholder="2026/2027"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Nomor WhatsApp Panitia PPDB</label>
            <input
              type="text"
              value={draft.ppdbContactWhatsapp}
              onChange={(e) => setDraft((prev) => ({ ...prev, ppdbContactWhatsapp: e.target.value }))}
              placeholder="085225678900"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Teks Pengumuman Sebelum Form */}
        <div style={sectionHeadingStyle}>1. Pengumuman Sebelum Isi Formulir</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={labelStyle}>Judul Pengumuman Utama</label>
            <input
              type="text"
              value={draft.ppdbAnnouncementTitle}
              onChange={(e) => setDraft((prev) => ({ ...prev, ppdbAnnouncementTitle: e.target.value }))}
              placeholder="Pengumuman & Jadwal Resmi SPMB / PPDB"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Isi Pengumuman & Informasi Penting</label>
            <textarea
              rows={3}
              value={draft.ppdbAnnouncementBody}
              onChange={(e) => setDraft((prev) => ({ ...prev, ppdbAnnouncementBody: e.target.value }))}
              placeholder="Tuliskan pengantar resmi, ketentuan biaya formulir, dan himbauan untuk calon peserta didik..."
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.55 }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Jam & Lokasi Layanan Sekretariat / Loket</label>
              <input
                type="text"
                value={draft.ppdbServiceHours}
                onChange={(e) => setDraft((prev) => ({ ...prev, ppdbServiceHours: e.target.value }))}
                placeholder="Senin – Sabtu, 07.30 – 14.00 WIB • Sekretariat SMK"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Alur Singkat Verifikasi & Daftar Ulang</label>
              <input
                type="text"
                value={draft.ppdbVerificationNote}
                onChange={(e) => setDraft((prev) => ({ ...prev, ppdbVerificationNote: e.target.value }))}
                placeholder="Bawa bukti pendaftaran PDF & berkas fisik ke loket..."
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        {/* Jadwal Gelombang Pendaftaran */}
        <div style={{ ...sectionHeadingStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span>2. Jadwal Gelombang Pendaftaran (Maks. 6 Gelombang)</span>
          {(draft.ppdbWaves || []).length < 6 && (
            <Button type="button" variant="outline" size="xs" onClick={addWave}>
              + Tambah Gelombang
            </Button>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {(draft.ppdbWaves || []).map((wave, idx) => (
            <div
              key={wave.id || idx}
              style={{
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '12px',
                background: '#F8FAFC',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Nama Gelombang</label>
                  <input
                    type="text"
                    value={wave.name}
                    onChange={(e) => updateWave(idx, 'name', e.target.value)}
                    placeholder="Gelombang 1 (Inden)"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Rentang Tanggal</label>
                  <input
                    type="text"
                    value={wave.dateRange}
                    onChange={(e) => updateWave(idx, 'dateRange', e.target.value)}
                    placeholder="1 Januari – 31 Maret 2026"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Status Gelombang</label>
                  <select
                    value={wave.status || 'segera'}
                    onChange={(e) => updateWave(idx, 'status', e.target.value)}
                    style={inputStyle}
                  >
                    {WAVE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <label style={labelStyle}>Keterangan / Benefit Gelombang</label>
                  <input
                    type="text"
                    value={wave.note || ''}
                    onChange={(e) => updateWave(idx, 'note', e.target.value)}
                    placeholder="Contoh: Prioritas jurusan & potongan biaya daftar ulang"
                    style={inputStyle}
                  />
                </div>
                {(draft.ppdbWaves || []).length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeWave(idx)}
                    style={{
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #FECACA',
                      background: '#FEF2F2',
                      color: '#B91C1C',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Daftar Syarat Berkas Verifikasi & Daftar Ulang */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '6px',
          }}
        >
          <div style={{ ...sectionHeadingStyle, marginBottom: 0 }}>
            3. Kelengkapan Berkas Verifikasi & Daftar Ulang
          </div>
          <button
            type="button"
            onClick={syncRequirementsWithBackend}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #BFDBFE',
              background: '#EFF6FF',
              color: '#1D4ED8',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Samakan dengan Backend Verifikasi
          </button>
        </div>
        <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: '#64748B' }}>
          Daftar ini otomatis tampil di Pengumuman Sebelum Formulir sekaligus tercetak sebagai tabel checklist pada Bukti Pendaftaran PDF siswa.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
          {draft.ppdbRequirements.map((req, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '0.82rem', color: '#64748B', width: '22px', fontVariantNumeric: 'tabular-nums' }}>
                {idx + 1}.
              </span>
              <input
                type="text"
                value={req}
                onChange={(e) => {
                  const next = [...draft.ppdbRequirements];
                  next[idx] = e.target.value;
                  setDraft((prev) => ({ ...prev, ppdbRequirements: next }));
                }}
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                type="button"
                onClick={() => removeRequirement(idx)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #FECACA',
                  background: '#FEF2F2',
                  color: '#B91C1C',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Hapus
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
          <input
            type="text"
            value={newRequirement}
            onChange={(e) => setNewRequirement(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addRequirement();
              }
            }}
            placeholder="Tambah berkas baru (contoh: Fotokopi KIP / PKH jika memiliki)"
            style={{ ...inputStyle, flex: 1, minWidth: '220px' }}
          />
          <Button type="button" variant="outline" size="sm" onClick={addRequirement}>
            + Tambah Berkas
          </Button>
        </div>

        {/* Teks Dokumen PDF & Pesan Tutup */}
        <div style={sectionHeadingStyle}>4. Teks Bukti Pendaftaran PDF & Status Tutup</div>
        <div style={{ marginBottom: '14px' }}>
          <label style={labelStyle}>Teks Surat Keterangan Penerimaan (muncul di berkas PDF & cetak)</label>
          <textarea
            rows={3}
            value={draft.ppdbAcceptanceNote}
            onChange={(e) => setDraft((prev) => ({ ...prev, ppdbAcceptanceNote: e.target.value }))}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {!draft.ppdbOpen && (
          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>Pesan Saat Formulir PPDB Ditutup</label>
            <textarea
              rows={2}
              value={draft.ppdbClosedMessage}
              onChange={(e) => setDraft((prev) => ({ ...prev, ppdbClosedMessage: e.target.value }))}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>
        )}

        {/* Link Video Tutorial Pendaftaran */}
        <div style={sectionHeadingStyle}>5. Link Video Tutorial Pendaftaran (Opsional)</div>
        <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: '#64748B', lineHeight: 1.5 }}>
          Tempel tautan video panduan daftar PPDB. Jika hanya 1 platform yang diisi, tombol tutorial langsung membuka link tersebut; jika lebih dari 1, calon siswa dapat memilih platformnya.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '18px' }}>
          <div>
            <label style={labelStyle}>Link Video YouTube</label>
            <input
              type="url"
              value={draft.ppdbTutorialVideos?.youtube || ''}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  ppdbTutorialVideos: { ...(prev.ppdbTutorialVideos || {}), youtube: e.target.value },
                }))
              }
              placeholder="https://www.youtube.com/watch?v=..."
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Link Video Instagram / Reels</label>
            <input
              type="url"
              value={draft.ppdbTutorialVideos?.instagram || ''}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  ppdbTutorialVideos: { ...(prev.ppdbTutorialVideos || {}), instagram: e.target.value },
                }))
              }
              placeholder="https://www.instagram.com/reel/..."
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Link Video TikTok</label>
            <input
              type="url"
              value={draft.ppdbTutorialVideos?.tiktok || ''}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  ppdbTutorialVideos: { ...(prev.ppdbTutorialVideos || {}), tiktok: e.target.value },
                }))
              }
              placeholder="https://www.tiktok.com/@.../video/..."
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
          <Button type="button" onClick={handleSave} loading={saving}>
            Simpan Pengumuman & Jadwal PPDB
          </Button>
        </div>
      </Card>

      {/* Bagian 2: Rincian Pembiayaan Per Jurusan */}
      <Card>
        <div style={{ marginBottom: '18px' }}>
          <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, margin: '0 0 4px' }}>
            Rincian Pembiayaan Per Program Keahlian
          </h2>
          <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
            Setiap jurusan dapat memiliki rincian komponen biaya yang berbeda. Perubahan langsung berlaku di formulir publik dan berkas PDF pendaftar.
          </p>
        </div>

        {/* Selector Jurusan */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          {MAJOR_CODES.map((code) => {
            const isSelected = activeMajor === code;
            const total = (draft.ppdbFeesByMajor?.[code]?.items || []).reduce(
              (s, i) => s + (Number(i.amount) || 0),
              0
            );
            return (
              <button
                key={code}
                type="button"
                onClick={() => setActiveMajor(code)}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: isSelected ? '1.5px solid #1D4ED8' : '1px solid #CBD5E1',
                  background: isSelected ? '#EFF6FF' : '#FFFFFF',
                  color: isSelected ? '#1D4ED8' : '#334155',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '0.84rem', fontWeight: 800 }}>{code}</div>
                <div style={{ fontSize: '0.76rem', color: isSelected ? '#1E40AF' : '#64748B', fontVariantNumeric: 'tabular-nums' }}>
                  {formatRupiah(total)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Nama Lengkap Jurusan */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '18px' }}>
          <div>
            <label style={labelStyle}>Nama Program Keahlian ({activeMajor})</label>
            <input
              type="text"
              value={currentMajorFee.majorName || ''}
              onChange={(e) => updateMajorField('majorName', e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Catatan Pembayaran (muncul di bawah tabel)</label>
            <input
              type="text"
              value={currentMajorFee.paymentNote || ''}
              onChange={(e) => updateMajorField('paymentNote', e.target.value)}
              placeholder="Contoh: Dapat diangsur 2x saat daftar ulang"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Tabel Item Biaya */}
        <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '10px', marginBottom: '14px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700 }}>Komponen Biaya</th>
                <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700, width: '180px' }}>Nominal (Rp)</th>
                <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700 }}>Keterangan Singkat</th>
                <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700, width: '80px', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {(currentMajorFee.items || []).map((item, idx) => (
                <tr key={item.id || idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '8px 10px' }}>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateFeeItem(idx, 'label', e.target.value)}
                      placeholder="Nama komponen biaya"
                      style={inputStyle}
                    />
                  </td>
                  <td style={{ padding: '8px 10px' }}>
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      value={item.amount}
                      onChange={(e) => updateFeeItem(idx, 'amount', e.target.value)}
                      style={{ ...inputStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
                    />
                  </td>
                  <td style={{ padding: '8px 10px' }}>
                    <input
                      type="text"
                      value={item.note || ''}
                      onChange={(e) => updateFeeItem(idx, 'note', e.target.value)}
                      placeholder="Opsional (mis. 4 stel seragam)"
                      style={inputStyle}
                    />
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => removeFeeItem(idx)}
                      style={{
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid #FECACA',
                        background: '#FEF2F2',
                        color: '#B91C1C',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              <tr style={{ background: '#EFF6FF', borderTop: '1px solid #BFDBFE' }}>
                <td style={{ padding: '12px', fontWeight: 800, color: '#0F254A' }}>
                  Total Estimasi Jurusan {activeMajor}
                </td>
                <td
                  style={{
                    padding: '12px',
                    textAlign: 'right',
                    fontWeight: 800,
                    color: '#1D4ED8',
                    fontSize: '0.95rem',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatRupiah(majorTotal)}
                </td>
                <td colSpan={2} style={{ padding: '12px', textAlign: 'right' }}>
                  <Button type="button" variant="outline" size="xs" onClick={addFeeItem}>
                    + Tambah Baris Biaya
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '8px' }}>
          <Button type="button" onClick={handleSave} loading={saving}>
            Simpan Pengaturan PPDB & Biaya
          </Button>
        </div>
      </Card>
    </div>
  );
}
