/* ============================================================
   ManajemenPPDBPage.jsx — Loket PPDB Terpadu (Online & Offline)
   Pencarian cepat berdasarkan Nama / No. Daftar, pendaftaran
   langsung Loket Offline, cetak / unduh PDF salinan resmi,
   dan koreksi / verifikasi data pendaftar.
   ============================================================ */

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPPDBList,
  getAdminPPDBPacket,
  submitOfflinePPDB,
  updatePPDBRecord,
  deletePPDB,
} from '../../services/api';
import { downloadPpdbPacketPdf } from '../../utils/ppdbPacketPdf';
import PpdbDocumentSheet from '../../components/shared/PpdbDocumentSheet';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Toast from '../../components/ui/Toast';

const STATUS_OPTIONS = [
  { value: 'Menunggu Verifikasi', variant: 'warning' },
  { value: 'Diterima', variant: 'success' },
  { value: 'Cadangan', variant: 'info' },
  { value: 'Ditolak', variant: 'danger' },
];

const MAJOR_OPTIONS = ['TKR', 'TSM', 'TITL', 'DKV'];
const TRACK_OPTIONS = ['Reguler', 'Prestasi'];
const ACHIEVEMENT_LEVELS = ['Sekolah', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional'];

const INITIAL_OFFLINE_FORM = {
  name: '',
  gender: 'L',
  schoolOrigin: '',
  majorChoice: 'TKR',
  track: 'Reguler',
  achievementTitle: '',
  achievementLevel: '',
  achievementProof: '',
  fatherName: '',
  motherName: '',
  guardianJob: '',
  phoneStudent: '',
  phoneParent: '',
  address: '',
  notes: '',
};

const getStatusVariant = (status) =>
  STATUS_OPTIONS.find((s) => s.value === status)?.variant || 'default';

const cardStyle = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: '14px',
};

const inputStyle = {
  width: '100%',
  padding: '0.6rem 0.85rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#0F172A',
  fontSize: '0.875rem',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.76rem',
  fontWeight: 600,
  color: '#475569',
  marginBottom: '5px',
};

function PrintIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export default function ManajemenPPDBPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [majorFilter, setMajorFilter] = useState('Semua');
  const [sourceFilter, setSourceFilter] = useState('Semua');

  // Detail & Correction Modal
  const [selectedItem, setSelectedItem] = useState(null);
  const [editForm, setEditForm] = useState(null);

  // Offline Counter Registration Modal
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offlineForm, setOfflineForm] = useState(INITIAL_OFFLINE_FORM);

  // Official Copy Print / PDF Modal
  const [packetModal, setPacketModal] = useState(null);
  const [loadingPacketId, setLoadingPacketId] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const { data: ppdbList = [], isLoading } = useQuery({
    queryKey: ['ppdb-list'],
    queryFn: () => getPPDBList(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updatePPDBRecord(id, payload),
    onSuccess: (res) => {
      if (res?.success) {
        queryClient.invalidateQueries({ queryKey: ['ppdb-list'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        setSelectedItem(null);
        setEditForm(null);
        setToast({ message: res.message || 'Data pendaftar berhasil diperbarui.', type: 'success' });
      } else {
        setToast({ message: res?.error || 'Gagal memperbarui data.', type: 'error' });
      }
    },
  });

  const offlineMutation = useMutation({
    mutationFn: (payload) => submitOfflinePPDB(payload),
    onSuccess: (res) => {
      if (res?.success && res?.record) {
        queryClient.invalidateQueries({ queryKey: ['ppdb-list'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        setOfflineModalOpen(false);
        setOfflineForm(INITIAL_OFFLINE_FORM);
        setToast({
          message: `Pendaftaran loket offline ${res.record.name} (${res.record.regNumber}) tersimpan. Berkas siap dicetak.`,
          type: 'success',
        });
        // Immediately open printable / downloadable copy modal for the walk-in student
        setPacketModal({
          record: res.record,
          feeBreakdown: res.feeBreakdown,
          ppdbMeta: res.ppdbMeta,
          packetToken: res.packetToken || null,
          isCopy: false,
        });
      } else {
        setToast({ message: res?.error || 'Gagal menyimpan pendaftaran loket offline.', type: 'error' });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deletePPDB(id),
    onSuccess: (res) => {
      if (res?.success) {
        queryClient.invalidateQueries({ queryKey: ['ppdb-list'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        setDeleteTarget(null);
        setToast({ message: res.message || 'Data pendaftaran dihapus.', type: 'success' });
      } else {
        setToast({ message: res?.error || 'Gagal menghapus data.', type: 'error' });
      }
    },
  });

  const majors = useMemo(() => {
    const set = new Set([...MAJOR_OPTIONS, ...ppdbList.map((i) => i.majorChoice).filter(Boolean)]);
    return ['Semua', ...Array.from(set)];
  }, [ppdbList]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ppdbList.filter((item) => {
      const src = item.source || 'Online';
      const matchStatus = statusFilter === 'Semua' || item.status === statusFilter;
      const matchMajor = majorFilter === 'Semua' || item.majorChoice === majorFilter;
      const matchSource = sourceFilter === 'Semua' || src === sourceFilter;
      const matchQuery =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.regNumber || '').toLowerCase().includes(q) ||
        (item.schoolOrigin || '').toLowerCase().includes(q) ||
        (item.phoneStudent || '').toLowerCase().includes(q);
      return matchStatus && matchMajor && matchSource && matchQuery;
    });
  }, [ppdbList, search, statusFilter, majorFilter, sourceFilter]);

  const summary = useMemo(
    () => ({
      total: ppdbList.length,
      online: ppdbList.filter((i) => (i.source || 'Online') === 'Online').length,
      offline: ppdbList.filter((i) => i.source === 'Offline').length,
      accepted: ppdbList.filter((i) => i.status === 'Diterima').length,
    }),
    [ppdbList]
  );

  const openDetailModal = (item) => {
    setSelectedItem(item);
    setEditForm({
      name: item.name || '',
      gender: item.gender || 'L',
      schoolOrigin: item.schoolOrigin || '',
      majorChoice: item.majorChoice || 'TKR',
      track: item.track || 'Reguler',
      achievementTitle: item.achievementTitle || '',
      achievementLevel: item.achievementLevel || '',
      achievementProof: item.achievementProof || '',
      fatherName: item.fatherName || '',
      motherName: item.motherName || '',
      guardianJob: item.guardianJob || '',
      phoneStudent: item.phoneStudent || '',
      phoneParent: item.phoneParent || '',
      address: item.address || '',
      status: item.status || 'Menunggu Verifikasi',
      notes: item.notes || '',
    });
  };

  const handleOpenPrintPacket = async (item) => {
    setLoadingPacketId(item.id);
    const res = await getAdminPPDBPacket(item.id);
    setLoadingPacketId(null);
    if (res?.success && res?.record) {
      setPacketModal({
        record: res.record,
        feeBreakdown: res.feeBreakdown,
        ppdbMeta: res.ppdbMeta,
        packetToken: res.packetToken || null,
        isCopy: true,
      });
    } else {
      setToast({ message: res?.error || 'Gagal memuat berkas cetak pendaftar.', type: 'error' });
    }
  };

  const handleDownloadPacketPdf = async () => {
    if (!packetModal?.record) return;
    setDownloadingPdf(true);
    try {
      await downloadPpdbPacketPdf({
        record: packetModal.record,
        feeBreakdown: packetModal.feeBreakdown,
        ppdbMeta: packetModal.ppdbMeta,
        packetToken: packetModal.packetToken,
        isCopy: Boolean(packetModal.isCopy),
      });
      setToast({ message: 'Berkas PDF salinan resmi berhasil diunduh.', type: 'success' });
    } catch {
      setToast({ message: 'Gagal membuat file PDF.', type: 'error' });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOfflineSubmit = (e) => {
    e.preventDefault();
    if (!offlineForm.name.trim() || !offlineForm.schoolOrigin.trim()) {
      setToast({ message: 'Nama lengkap dan asal sekolah wajib diisi.', type: 'error' });
      return;
    }
    const payload = {
      ...offlineForm,
      achievementTitle: offlineForm.track === 'Prestasi' ? offlineForm.achievementTitle.trim() : '',
      achievementLevel: offlineForm.track === 'Prestasi' ? offlineForm.achievementLevel : '',
      achievementProof: offlineForm.track === 'Prestasi' ? offlineForm.achievementProof.trim() : '',
    };
    offlineMutation.mutate(payload);
  };

  const handleExportExcel = async () => {
    if (filteredList.length === 0) {
      setToast({ message: 'Tidak ada data untuk diekspor.', type: 'warning' });
      return;
    }
    const rows = filteredList.map((item, idx) => ({
      No: idx + 1,
      'No. Pendaftaran': item.regNumber,
      Sumber: item.source || 'Online',
      'Nama Lengkap': item.name,
      'L/P': item.gender,
      'Asal Sekolah': item.schoolOrigin || '-',
      'Pilihan Jurusan': item.majorChoice,
      Jalur: item.track,
      'Nama Prestasi': item.achievementTitle || '-',
      'Tingkat Prestasi': item.achievementLevel || '-',
      'Bukti Piagam': item.achievementProof || '-',
      'Nama Ayah': item.fatherName || '-',
      'Nama Ibu': item.motherName || '-',
      'Pekerjaan Wali': item.guardianJob || '-',
      'WA Siswa': item.phoneStudent || '-',
      'WA Orang Tua': item.phoneParent || '-',
      Alamat: item.address || '-',
      Status: item.status,
      Catatan: item.notes || '-',
    }));
    const XLSX = await import('xlsx');
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Pendaftar PPDB');
    XLSX.writeFile(workbook, `Rekap_PPDB_${new Date().toISOString().split('T')[0]}.xlsx`);
    setToast({ message: `${filteredList.length} data pendaftar diekspor ke Excel.`, type: 'success' });
  };

  return (
    <div style={{ animation: 'fadeIn 220ms ease' }}>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div
        className="ppdb-no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: '#0F254A', marginBottom: '4px' }}>
            Loket & Verifikasi PPDB
          </h1>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
            Satu database pendaftar Online & Loket Offline. Cari berdasarkan Nama atau Nomor Pendaftaran untuk cetak salinan resmi.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={handleExportExcel}>
            Ekspor Excel (.xlsx)
          </Button>
          <Button onClick={() => setOfflineModalOpen(true)}>
            + Daftar Offline (Loket)
          </Button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div
        className="ppdb-no-print"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        {[
          { label: 'Total Pendaftar', value: summary.total, color: '#1D4ED8' },
          { label: 'Daftar Online', value: summary.online, color: '#0F254A' },
          { label: 'Loket Offline', value: summary.offline, color: '#0369A1' },
          { label: 'Status Diterima', value: summary.accepted, color: '#059669' },
        ].map((stat) => (
          <div key={stat.label} style={{ ...cardStyle, padding: '18px 20px' }}>
            <div style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600, marginBottom: '6px' }}>
              {stat.label}
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: stat.color, fontVariantNumeric: 'tabular-nums' }}>
              {isLoading ? '—' : stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div
        className="ppdb-no-print"
        style={{
          ...cardStyle,
          padding: '14px 16px',
          marginBottom: '18px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '10px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <input
          type="text"
          placeholder="Cari nama siswa atau nomor pendaftaran (tanpa perlu scan)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ ...inputStyle, maxWidth: '380px' }}
        />
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto', minWidth: '132px' }}
            aria-label="Filter sumber pendaftaran"
          >
            <option value="Semua">Semua Sumber</option>
            <option value="Online">Online (Web)</option>
            <option value="Offline">Offline (Loket)</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto', minWidth: '165px' }}
            aria-label="Filter status PPDB"
          >
            <option value="Semua">Semua Status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.value}</option>
            ))}
          </select>
          <select
            value={majorFilter}
            onChange={(e) => setMajorFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto', minWidth: '135px' }}
            aria-label="Filter jurusan PPDB"
          >
            {majors.map((m) => (
              <option key={m} value={m}>{m === 'Semua' ? 'Semua Jurusan' : m}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="ppdb-no-print" style={{ ...cardStyle, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left' }}>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569' }}>No. Daftar</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569' }}>Calon Siswa</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569' }}>Asal Sekolah</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569' }}>Jurusan · Sumber</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569' }}>Status</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td colSpan={6} style={{ padding: '16px' }}>
                      <div style={{ height: '16px', borderRadius: '6px', background: '#F1F5F9', width: '70%' }} />
                    </td>
                  </tr>
                ))
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px 16px', textAlign: 'center', color: '#64748B' }}>
                    Belum ada data pendaftar PPDB yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => {
                  const source = item.source || 'Online';
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td
                        style={{
                          padding: '13px 14px',
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          color: '#1D4ED8',
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.regNumber}
                      </td>
                      <td style={{ padding: '13px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{item.name}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>
                          {item.gender === 'P' ? 'Perempuan' : 'Laki-laki'} · WA {item.phoneStudent || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '13px 14px', color: '#475569' }}>
                        {item.schoolOrigin || '—'}
                      </td>
                      <td style={{ padding: '13px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>
                          {item.majorChoice}{' '}
                          <span style={{ fontWeight: 500, color: '#64748B' }}>
                            · {item.track}
                            {item.track === 'Prestasi' && item.achievementLevel ? ` (${item.achievementLevel})` : ''}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            color: source === 'Offline' ? '#0369A1' : '#64748B',
                            marginTop: '2px',
                          }}
                        >
                          {source === 'Offline' ? 'Loket Offline' : 'Daftar Online'}
                        </div>
                      </td>
                      <td style={{ padding: '13px 14px' }}>
                        <Badge variant={getStatusVariant(item.status)}>{item.status}</Badge>
                      </td>
                      <td style={{ padding: '13px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <Button
                            variant="outline"
                            size="xs"
                            loading={loadingPacketId === item.id}
                            onClick={() => handleOpenPrintPacket(item)}
                          >
                            Cetak / PDF
                          </Button>
                          <Button variant="secondary" size="xs" onClick={() => openDetailModal(item)}>
                            Detail / Edit
                          </Button>
                          <Button variant="danger" size="xs" onClick={() => setDeleteTarget(item)}>
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL 1: INPUT LOKET OFFLINE ── */}
      <Modal
        isOpen={offlineModalOpen}
        onClose={() => setOfflineModalOpen(false)}
        title="Pendaftaran Loket Offline (Sekolah)"
        size="lg"
      >
        <form
          onSubmit={handleOfflineSubmit}
          autoComplete="off"
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', lineHeight: 1.55 }}>
            Data siswa yang mendaftar langsung di sekolah akan disimpan ke database yang sama dengan tag <strong>Loket Offline</strong>, lalu berkas bukti & rincian biaya langsung siap dicetak.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Nama Lengkap Calon Siswa *</label>
              <input
                type="text"
                required
                autoComplete="off"
                value={offlineForm.name}
                onChange={(e) => setOfflineForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Sesuai Ijazah / KK"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Jenis Kelamin *</label>
              <select
                value={offlineForm.gender}
                onChange={(e) => setOfflineForm((p) => ({ ...p, gender: e.target.value }))}
                style={inputStyle}
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>Asal Sekolah (SMP / MTs) *</label>
              <input
                type="text"
                required
                autoComplete="off"
                value={offlineForm.schoolOrigin}
                onChange={(e) => setOfflineForm((p) => ({ ...p, schoolOrigin: e.target.value }))}
                placeholder="Contoh: SMPN 1 Bangsri"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Pilihan Jurusan *</label>
              <select
                value={offlineForm.majorChoice}
                onChange={(e) => setOfflineForm((p) => ({ ...p, majorChoice: e.target.value }))}
                style={inputStyle}
              >
                {MAJOR_OPTIONS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Jalur Pendaftaran</label>
              <select
                value={offlineForm.track}
                onChange={(e) =>
                  setOfflineForm((p) => ({
                    ...p,
                    track: e.target.value,
                    ...(e.target.value !== 'Prestasi'
                      ? { achievementTitle: '', achievementLevel: '', achievementProof: '' }
                      : {}),
                  }))
                }
                style={inputStyle}
              >
                {TRACK_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {offlineForm.track === 'Prestasi' && (
              <>
                <div>
                  <label style={labelStyle}>Tingkat Prestasi</label>
                  <select
                    value={offlineForm.achievementLevel}
                    onChange={(e) => setOfflineForm((p) => ({ ...p, achievementLevel: e.target.value }))}
                    style={inputStyle}
                  >
                    <option value="">Pilih tingkat</option>
                    {ACHIEVEMENT_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Nama / Jenis Prestasi</label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={offlineForm.achievementTitle}
                    onChange={(e) => setOfflineForm((p) => ({ ...p, achievementTitle: e.target.value }))}
                    placeholder="Mis. Juara 1 Lomba Futsal"
                    style={inputStyle}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>Bukti / Link Piagam (Opsional)</label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={offlineForm.achievementProof}
                    onChange={(e) => setOfflineForm((p) => ({ ...p, achievementProof: e.target.value }))}
                    placeholder="Mis. Piagam asli dibawa ke loket / link Google Drive"
                    style={inputStyle}
                  />
                </div>
              </>
            )}

            <div>
              <label style={labelStyle}>Nama Ayah / Wali</label>
              <input
                type="text"
                autoComplete="off"
                value={offlineForm.fatherName}
                onChange={(e) => setOfflineForm((p) => ({ ...p, fatherName: e.target.value }))}
                placeholder="Nama lengkap ayah / wali"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Nama Ibu / Wali</label>
              <input
                type="text"
                autoComplete="off"
                value={offlineForm.motherName}
                onChange={(e) => setOfflineForm((p) => ({ ...p, motherName: e.target.value }))}
                placeholder="Nama lengkap ibu / wali"
                style={inputStyle}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Pekerjaan Orang Tua / Wali</label>
              <input
                type="text"
                autoComplete="off"
                value={offlineForm.guardianJob}
                onChange={(e) => setOfflineForm((p) => ({ ...p, guardianJob: e.target.value }))}
                placeholder="Contoh: Petani, Wiraswasta, Karyawan Swasta"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>No. WA Siswa *</label>
              <input
                type="tel"
                required
                autoComplete="off"
                value={offlineForm.phoneStudent}
                onChange={(e) => setOfflineForm((p) => ({ ...p, phoneStudent: e.target.value }))}
                placeholder="0812..."
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>No. WA Orang Tua / Wali *</label>
              <input
                type="tel"
                required
                autoComplete="off"
                value={offlineForm.phoneParent}
                onChange={(e) => setOfflineForm((p) => ({ ...p, phoneParent: e.target.value }))}
                placeholder="0852..."
                style={inputStyle}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Alamat Singkat *</label>
              <textarea
                rows={2}
                required
                autoComplete="off"
                value={offlineForm.address}
                onChange={(e) => setOfflineForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="Desa, RT/RW, Kecamatan"
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Catatan Panitia (Opsional)</label>
              <input
                type="text"
                autoComplete="off"
                value={offlineForm.notes}
                onChange={(e) => setOfflineForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Mis. Diantar orang tua langsung ke loket"
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '8px' }}>
            <Button type="button" variant="ghost" onClick={() => setOfflineModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={offlineMutation.isPending}>
              Simpan & Buka Berkas Cetak
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── MODAL 2: DETAIL, KOREKSI & VERIFIKASI ── */}
      <Modal
        isOpen={Boolean(selectedItem && editForm)}
        onClose={() => {
          setSelectedItem(null);
          setEditForm(null);
        }}
        title={`Detail & Koreksi PPDB — ${selectedItem?.regNumber || ''}`}
        size="lg"
      >
        {selectedItem && editForm && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Nama Lengkap</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Jenis Kelamin</label>
                <select
                  value={editForm.gender}
                  onChange={(e) => setEditForm((p) => ({ ...p, gender: e.target.value }))}
                  style={inputStyle}
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Asal Sekolah</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.schoolOrigin}
                  onChange={(e) => setEditForm((p) => ({ ...p, schoolOrigin: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Pilihan Jurusan</label>
                <select
                  value={editForm.majorChoice}
                  onChange={(e) => setEditForm((p) => ({ ...p, majorChoice: e.target.value }))}
                  style={inputStyle}
                >
                  {MAJOR_OPTIONS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Jalur Pendaftaran</label>
                <select
                  value={editForm.track}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      track: e.target.value,
                      ...(e.target.value !== 'Prestasi'
                        ? { achievementTitle: '', achievementLevel: '', achievementProof: '' }
                        : {}),
                    }))
                  }
                  style={inputStyle}
                >
                  {TRACK_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              {editForm.track === 'Prestasi' && (
                <>
                  <div>
                    <label style={labelStyle}>Tingkat Prestasi</label>
                    <select
                      value={editForm.achievementLevel}
                      onChange={(e) => setEditForm((p) => ({ ...p, achievementLevel: e.target.value }))}
                      style={inputStyle}
                    >
                      <option value="">Pilih tingkat</option>
                      {ACHIEVEMENT_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>{lvl}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Nama / Jenis Prestasi</label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={editForm.achievementTitle}
                      onChange={(e) => setEditForm((p) => ({ ...p, achievementTitle: e.target.value }))}
                      placeholder="Mis. Juara 1 Lomba Futsal"
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Bukti / Link Piagam</label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={editForm.achievementProof}
                      onChange={(e) => setEditForm((p) => ({ ...p, achievementProof: e.target.value }))}
                      placeholder="Link / keterangan berkas piagam"
                      style={inputStyle}
                    />
                  </div>
                </>
              )}
              <div>
                <label style={labelStyle}>Nama Ayah / Wali</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.fatherName}
                  onChange={(e) => setEditForm((p) => ({ ...p, fatherName: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Nama Ibu / Wali</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.motherName}
                  onChange={(e) => setEditForm((p) => ({ ...p, motherName: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Pekerjaan Orang Tua / Wali</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.guardianJob}
                  onChange={(e) => setEditForm((p) => ({ ...p, guardianJob: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>WA Siswa</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.phoneStudent}
                  onChange={(e) => setEditForm((p) => ({ ...p, phoneStudent: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>WA Orang Tua</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.phoneParent}
                  onChange={(e) => setEditForm((p) => ({ ...p, phoneParent: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Alamat</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.address}
                  onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Status Verifikasi</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                  style={inputStyle}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{s.value}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Catatan Panitia</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={editForm.notes}
                  onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Contoh: Berkas KK & ijazah lengkap"
                  style={inputStyle}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                paddingTop: '10px',
                borderTop: '1px solid #E2E8F0',
              }}
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const target = selectedItem;
                  setSelectedItem(null);
                  setEditForm(null);
                  handleOpenPrintPacket(target);
                }}
              >
                Cetak Salinan Berkas
              </Button>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSelectedItem(null);
                    setEditForm(null);
                  }}
                >
                  Tutup
                </Button>
                <Button
                  type="button"
                  loading={updateMutation.isPending}
                  onClick={() =>
                    updateMutation.mutate({
                      id: selectedItem.id,
                      payload: editForm,
                    })
                  }
                >
                  Simpan Perubahan
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── MODAL 3: CETAK / UNDUH PDF SALINAN RESMI ── */}
      <Modal
        isOpen={Boolean(packetModal)}
        onClose={() => setPacketModal(null)}
        title={`Berkas Resmi PPDB — ${packetModal?.record?.regNumber || ''}`}
        size="xl"
      >
        {packetModal && (
          <div>
            <div
              className="ppdb-no-print"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                paddingBottom: '14px',
                marginBottom: '16px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                Siap dicetak langsung di loket atau diunduh dalam format PDF A4.
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Button
                  type="button"
                  size="sm"
                  loading={downloadingPdf}
                  onClick={handleDownloadPacketPdf}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <DownloadIcon />
                    Unduh PDF A4
                  </span>
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <PrintIcon />
                    Cetak Sekarang
                  </span>
                </Button>
              </div>
            </div>

            <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              <PpdbDocumentSheet
                record={packetModal.record}
                feeBreakdown={packetModal.feeBreakdown}
                ppdbMeta={packetModal.ppdbMeta}
                packetToken={packetModal.packetToken}
                isCopy={Boolean(packetModal.isCopy)}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* ── MODAL 4: KONFIRMASI HAPUS ── */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Data Pendaftar"
        size="sm"
      >
        <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: '20px', lineHeight: 1.6 }}>
          Hapus data pendaftaran <strong>{deleteTarget?.name}</strong> ({deleteTarget?.regNumber}) secara permanen?
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Batal</Button>
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
          >
            Ya, Hapus
          </Button>
        </div>
      </Modal>
    </div>
  );
}
