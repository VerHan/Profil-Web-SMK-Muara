import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fsListAdminAccounts,
  fsSaveAdminAccount,
  fsToggleAdminActive,
} from '../../services/verifierService';

export default function VerifierStaffPanel({ currentUid }) {
  const queryClient = useQueryClient();
  const [uid, setUid] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staff');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const { data: accounts = [], isLoading, error } = useQuery({
    queryKey: ['verifier-admin-accounts'],
    queryFn: fsListAdminAccounts,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fsSaveAdminAccount({ uid, name, email, role, active: true });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setUid('');
      setName('');
      setEmail('');
      setRole('staff');
      setFeedback({ type: 'success', text: res.message });
      queryClient.invalidateQueries({ queryKey: ['verifier-admin-accounts'] });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan akun petugas.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (acc) => {
    if (acc.uid === currentUid) return;
    setFeedback(null);
    try {
      const res = await fsToggleAdminActive(acc.uid, !acc.active);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setFeedback({ type: 'success', text: res.message });
      queryClient.invalidateQueries({ queryKey: ['verifier-admin-accounts'] });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal memperbarui status petugas.' });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="vrf-page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="vrf-title">Kelola Petugas Verifikasi</h1>
          <p className="vrf-subtitle">
            Minta staf masuk sekali di halaman login untuk menyalin Kode UID mereka, lalu tambahkan di bawah ini.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`vrf-alert ${feedback.type === 'error' ? 'vrf-alert-error' : 'vrf-alert-success'}`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="vrf-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <h2 className="vrf-section-title">Tambah atau Perbarui Izin Staf</h2>
        <div className="vrf-field-grid">
          <div>
            <label className="vrf-label" htmlFor="vrf-staff-uid">Kode UID Firebase Auth</label>
            <input
              id="vrf-staff-uid"
              className="vrf-input vrf-mono"
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="Tempel UID dari layar login staf"
              required
            />
          </div>
          <div>
            <label className="vrf-label" htmlFor="vrf-staff-name">Nama Petugas</label>
            <input
              id="vrf-staff-name"
              className="vrf-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Bu Siti (TU PPDB)"
              required
            />
          </div>
          <div>
            <label className="vrf-label" htmlFor="vrf-staff-email">Email Google Resmi</label>
            <input
              id="vrf-staff-email"
              type="email"
              className="vrf-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="petugas@gmail.com"
              required
            />
          </div>
          <div>
            <label className="vrf-label" htmlFor="vrf-staff-role">Peran Akses</label>
            <select
              id="vrf-staff-role"
              className="vrf-select"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="staff">Staff Verifikator (Cek berkas &amp; pembayaran)</option>
              <option value="admin">Admin Utama (Akses penuh &amp; kelola petugas)</option>
            </select>
          </div>
        </div>
        <div>
          <button type="submit" className="vrf-btn vrf-btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Akses Petugas'}
          </button>
        </div>
      </form>

      <div className="vrf-panel">
        {isLoading ? (
          <div className="vrf-empty">Memuat daftar petugas...</div>
        ) : error ? (
          <div className="vrf-empty vrf-status-err">Gagal memuat daftar petugas. Pastikan Anda login sebagai Admin Utama.</div>
        ) : accounts.length === 0 ? (
          <div className="vrf-empty">Belum ada petugas tambahan selain Admin Utama.</div>
        ) : (
          accounts.map((acc) => (
            <div
              key={acc.uid}
              style={{
                padding: '14px 16px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{acc.name || acc.email}</div>
                <div className="vrf-meta-line" style={{ marginTop: '3px' }}>
                  <span>{acc.email}</span>
                  <span className="vrf-sep">·</span>
                  <span>{acc.role === 'admin' ? 'Admin' : 'Staff Verifikator'}</span>
                  <span className="vrf-sep">·</span>
                  <span className={acc.active ? 'vrf-status-ok' : 'vrf-status-err'}>
                    {acc.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <div className="vrf-mono vrf-muted" style={{ fontSize: '0.75rem', marginTop: '4px' }}>
                  UID: {acc.uid}
                </div>
              </div>
              {acc.uid !== currentUid && (
                <button
                  type="button"
                  className="vrf-btn vrf-btn-secondary"
                  onClick={() => handleToggle(acc)}
                >
                  {acc.active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
