import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { useVerifierManifest } from '../../hooks/usePWAInstall';
import {
  buildVerifierExportRows,
  computeVerifierSummary,
  filterVerifierRecords,
  formatRupiah,
  getPaymentStatusLabel,
} from '../../utils/verifierLogic';
import { downloadSafeCsv } from '../../utils/csvExport';
import { getDefaultMajorFeeMap, searchIntakeApplicants } from '../../services/verifierBridge';
import {
  fsImportApplicantToVerifier,
  fsListVerifierRecords,
} from '../../services/verifierService';
import { OfflineIndicator, PWAInstallButton } from '../../components/verifier/PWAInstallButton';
import VerifierDetailDrawer from '../../components/verifier/VerifierDetailDrawer';
import VerifierStaffPanel from '../../components/verifier/VerifierStaffPanel';
import '../../styles/verifier.css';

const FILTER_OPTIONS = [
  { key: 'semua', label: 'Semua' },
  { key: 'kurang', label: 'Kurang Berkas' },
  { key: 'lengkap', label: 'Lengkap' },
  { key: 'belum_lunas', label: 'Belum Lunas' },
  { key: 'lunas', label: 'Lunas' },
];

export default function VerifierAppPage() {
  useVerifierManifest();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState('rekap');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('semua');
  const [major, setMajor] = useState('SEMUA');
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Tab: Tarik Data from Web Profil intake
  const [intakeQuery, setIntakeQuery] = useState('');
  const [intakeResults, setIntakeResults] = useState([]);
  const [intakeHasSearched, setIntakeHasSearched] = useState(false);
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [importingReg, setImportingReg] = useState('');
  const [banner, setBanner] = useState(null);

  const {
    data: records = [],
    isLoading: recordsLoading,
    error: recordsError,
  } = useQuery({
    queryKey: ['verifier-records'],
    queryFn: fsListVerifierRecords,
  });

  const existingByReg = useMemo(() => {
    const map = new Map();
    for (const r of records) {
      map.set(r.regNumber, r);
    }
    return map;
  }, [records]);

  const summary = useMemo(() => computeVerifierSummary(records), [records]);
  const filteredRecords = useMemo(
    () => filterVerifierRecords(records, { search, filter, major }),
    [records, search, filter, major]
  );

  const handleRecordUpdated = (updated) => {
    queryClient.setQueryData(['verifier-records'], (prev = []) => {
      const exists = prev.some((item) => item.regNumber === updated.regNumber);
      if (!exists) return [updated, ...prev];
      return prev.map((item) => (item.regNumber === updated.regNumber ? updated : item));
    });
    setSelectedRecord(updated);
  };

  const handleExportCsv = () => {
    const rows = buildVerifierExportRows(filteredRecords);
    const today = new Date().toISOString().slice(0, 10);
    downloadSafeCsv(rows, `rekap-verifikasi-ppdb-${today}.csv`, 'VerifikasiPPDB');
  };

  const handleSearchIntake = async (e) => {
    if (e) e.preventDefault();
    setBanner(null);
    setIntakeLoading(true);
    setIntakeHasSearched(true);
    try {
      const results = await searchIntakeApplicants(intakeQuery, { statusFilter: 'all', maxResults: 60 });
      setIntakeResults(results);
    } catch (err) {
      setBanner({ type: 'error', text: err?.message || 'Gagal mencari data dari Web Profil.' });
    } finally {
      setIntakeLoading(false);
    }
  };

  const handlePullApplicant = async (applicant) => {
    setBanner(null);
    setImportingReg(applicant.regNumber);
    try {
      const feeMap = await getDefaultMajorFeeMap();
      const defaultFee = feeMap[applicant.majorChoice] || 0;
      const res = await fsImportApplicantToVerifier(applicant, defaultFee);
      if (res?.record) {
        handleRecordUpdated(res.record);
        setBanner({ type: 'success', text: res.message });
        setTab('rekap');
      }
    } catch (err) {
      setBanner({ type: 'error', text: err?.message || 'Gagal menarik data pendaftar.' });
    } finally {
      setImportingReg('');
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/verifikasi/login', { replace: true });
  };

  const navTabs = [
    { key: 'rekap', label: 'Rekap Berkas' },
    { key: 'tarik', label: 'Tarik Data' },
    ...(isAdmin ? [{ key: 'petugas', label: 'Petugas' }] : []),
  ];

  return (
    <div className="vrf-root">
      <header className="vrf-topbar">
        <div className="vrf-topbar-inner">
          <Link to="/verifikasi" className="vrf-brand">
            Verifikasi PPDB
          </Link>

          <nav className="vrf-nav" aria-label="Menu verifikasi">
            {navTabs.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`vrf-nav-btn ${tab === item.key ? 'is-active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="vrf-topbar-actions">
            <PWAInstallButton compact />
            <button type="button" className="vrf-btn vrf-btn-ghost-dark" onClick={handleSignOut}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <OfflineIndicator />

      <main className="vrf-main">
        {banner && (
          <div
            role={banner.type === 'error' ? 'alert' : 'status'}
            className={`vrf-alert ${banner.type === 'error' ? 'vrf-alert-error' : 'vrf-alert-success'}`}
            style={{ marginBottom: '16px' }}
          >
            {banner.text}
          </div>
        )}

        {tab === 'rekap' && (
          <>
            <div className="vrf-page-head">
              <div>
                <h1 className="vrf-title">Rekap &amp; Cek Berkas Siswa</h1>
                <p className="vrf-subtitle">
                  Cari nomor pendaftaran pada map fisik untuk langsung melihat kekurangan berkas dan status pembayaran.
                </p>
              </div>
              <div className="vrf-page-actions">
                <button type="button" className="vrf-btn vrf-btn-secondary" onClick={handleExportCsv} disabled={filteredRecords.length === 0}>
                  Ekspor CSV
                </button>
                <button type="button" className="vrf-btn vrf-btn-primary" onClick={() => setTab('tarik')}>
                  Tarik Data Baru
                </button>
              </div>
            </div>

            <section className="vrf-summary-grid" aria-label="Ringkasan verifikasi">
              <div className="vrf-stat">
                <div className="vrf-stat-label">Total Terdata</div>
                <div className="vrf-stat-value">{summary.totalRecords}</div>
                <div className="vrf-stat-sub">Masuk ruang verifikasi</div>
              </div>
              <div className="vrf-stat">
                <div className="vrf-stat-label">Kurang Berkas</div>
                <div className="vrf-stat-value" style={{ color: summary.incompleteCount > 0 ? '#B45309' : '#0F172A' }}>
                  {summary.incompleteCount}
                </div>
                <div className="vrf-stat-sub">Perlu dilengkapi</div>
              </div>
              <div className="vrf-stat">
                <div className="vrf-stat-label">Berkas Lengkap</div>
                <div className="vrf-stat-value" style={{ color: '#15803D' }}>{summary.completeCount}</div>
                <div className="vrf-stat-sub">{summary.paidOffCount} siswa lunas</div>
              </div>
              <div className="vrf-stat">
                <div className="vrf-stat-label">Dana Terkumpul</div>
                <div className="vrf-stat-value is-money">
                  {formatRupiah(summary.totalPaid)}
                </div>
                <div className="vrf-stat-sub">Sisa {formatRupiah(summary.totalRemaining)}</div>
              </div>
            </section>

            <section className="vrf-toolbar" aria-label="Pencarian dan filter">
              <div className="vrf-search-row">
                <input
                  className="vrf-input vrf-search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nomor pendaftaran (PPDB-2026-...), nama siswa, atau lokasi rak map..."
                  aria-label="Cari data verifikasi"
                />
                <select
                  className="vrf-select vrf-major-select"
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  aria-label="Filter jurusan"
                >
                  <option value="SEMUA">Semua Jurusan</option>
                  <option value="TKR">TKR</option>
                  <option value="TSM">TSM</option>
                  <option value="TITL">TITL</option>
                  <option value="DKV">DKV</option>
                </select>
              </div>
              <div className="vrf-segments" role="tablist" aria-label="Filter status berkas dan pembayaran">
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={filter === opt.key}
                    className={`vrf-seg-btn ${filter === opt.key ? 'is-active' : ''}`}
                    onClick={() => setFilter(opt.key)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            <div className="vrf-panel">
              {recordsLoading ? (
                <div className="vrf-empty">Memuat data verifikasi...</div>
              ) : recordsError ? (
                <div className="vrf-empty vrf-status-err">Gagal memuat data verifikasi. Coba muat ulang halaman.</div>
              ) : filteredRecords.length === 0 ? (
                <div className="vrf-empty">
                  {records.length === 0
                    ? 'Belum ada siswa yang ditarik dari Web Profil. Klik "Tarik Data Baru" untuk memulai.'
                    : 'Tidak ada siswa yang cocok dengan kata kunci atau filter saat ini.'}
                </div>
              ) : (
                <>
                  <div className="vrf-table-meta">
                    <span>
                      Menampilkan <strong>{filteredRecords.length}</strong> dari {records.length} siswa
                    </span>
                    <span className="vrf-muted">Ketuk baris untuk verifikasi</span>
                  </div>
                  <div className="vrf-table-wrap">
                    <table className="vrf-table">
                      <thead>
                        <tr>
                          <th className="is-center" style={{ width: '44px' }}>No.</th>
                          <th>No. Daftar</th>
                          <th>Nama Siswa</th>
                          <th className="is-center">Jur.</th>
                          <th>Map</th>
                          <th>Berkas</th>
                          <th>Kekurangan</th>
                          <th className="is-right">Dibayar</th>
                          <th className="is-right">Sisa</th>
                          <th className="is-center">Bayar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRecords.map((rec, idx) => (
                          <tr
                            key={rec.regNumber}
                            className="vrf-table-row"
                            tabIndex={0}
                            role="button"
                            aria-label={`Buka verifikasi ${rec.name}`}
                            onClick={() => setSelectedRecord(rec)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedRecord(rec);
                              }
                            }}
                          >
                            <td className="is-center vrf-mono vrf-muted">{idx + 1}</td>
                            <td className="vrf-mono vrf-td-reg">{rec.regNumber}</td>
                            <td className="vrf-td-name">{rec.name}</td>
                            <td className="is-center">{rec.majorChoice}</td>
                            <td className="vrf-td-map">{rec.mapLocation || '—'}</td>
                            <td>
                              {rec.completenessStatus === 'lengkap' ? (
                                <span className="vrf-status-ok">Lengkap</span>
                              ) : (
                                <span className="vrf-status-warn">Kurang {rec.missingItems.length}</span>
                              )}
                            </td>
                            <td
                              className="vrf-td-missing"
                              title={rec.missingItems.length > 0 ? rec.missingItems.join(', ') : 'Semua berkas wajib lengkap'}
                            >
                              {rec.missingItems.length > 0 ? rec.missingItems.join(', ') : '—'}
                            </td>
                            <td className="is-right vrf-mono">{formatRupiah(rec.paidTotal)}</td>
                            <td className="is-right vrf-mono">
                              <span className={rec.remaining === 0 && rec.feeTotal > 0 ? 'vrf-status-ok' : ''}>
                                {formatRupiah(rec.remaining)}
                              </span>
                            </td>
                            <td className="is-center">
                              <span
                                className={
                                  rec.paymentStatus === 'lunas'
                                    ? 'vrf-status-ok'
                                    : rec.paymentStatus === 'cicilan'
                                      ? 'vrf-status-warn'
                                      : 'vrf-muted'
                                }
                              >
                                {rec.paymentStatus === 'belum_bayar'
                                  ? 'Belum'
                                  : getPaymentStatusLabel(rec.paymentStatus)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {tab === 'tarik' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="vrf-page-head" style={{ marginBottom: 0 }}>
              <div>
                <h1 className="vrf-title">Tarik Data dari Web Profil</h1>
                <p className="vrf-subtitle">
                  Cari berdasarkan Nomor Pendaftaran atau Nama Siswa untuk menarik biodata awal (tanpa NIK/KK) ke ruang verifikasi.
                </p>
              </div>
            </div>

            <form onSubmit={handleSearchIntake} className="vrf-search-row">
              <input
                className="vrf-input vrf-search-input"
                value={intakeQuery}
                onChange={(e) => setIntakeQuery(e.target.value)}
                placeholder="Ketik PPDB-2026-... atau nama siswa (kosongkan untuk tampilkan terbaru)"
              />
              <button type="submit" className="vrf-btn vrf-btn-primary" disabled={intakeLoading}>
                {intakeLoading ? 'Mencari...' : 'Cari Pendaftar'}
              </button>
            </form>

            <div className="vrf-panel">
              {!intakeHasSearched ? (
                <div className="vrf-empty">
                  Masukkan nomor pendaftaran atau nama siswa, lalu klik <strong>Cari Pendaftar</strong>.
                </div>
              ) : intakeLoading ? (
                <div className="vrf-empty">Mencari di database Web Profil...</div>
              ) : intakeResults.length === 0 ? (
                <div className="vrf-empty">Tidak ditemukan pendaftar yang cocok di Web Profil.</div>
              ) : (
                intakeResults.map((item) => {
                  const imported = existingByReg.get(item.regNumber);
                  return (
                    <div key={item.intakeId || item.regNumber} className="vrf-intake-row">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{item.name}</div>
                        <div className="vrf-meta-line" style={{ marginTop: '3px' }}>
                          <span className="vrf-mono" style={{ color: '#0F254A', fontWeight: 600 }}>
                            {item.regNumber}
                          </span>
                          <span className="vrf-sep">·</span>
                          <span>{item.majorChoice}</span>
                          <span className="vrf-sep">·</span>
                          <span>{item.schoolOrigin}</span>
                          <span className="vrf-sep">·</span>
                          <span>{item.status}</span>
                        </div>
                      </div>

                      {imported ? (
                        <button
                          type="button"
                          className="vrf-btn vrf-btn-secondary vrf-intake-btn"
                          onClick={() => {
                            setSelectedRecord(imported);
                            setTab('rekap');
                          }}
                        >
                          Buka Verifikasi
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="vrf-btn vrf-btn-primary vrf-intake-btn"
                          disabled={importingReg === item.regNumber}
                          onClick={() => handlePullApplicant(item)}
                        >
                          {importingReg === item.regNumber ? 'Menarik...' : 'Tarik ke Verifikasi'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === 'petugas' && isAdmin && (
          <VerifierStaffPanel currentUid={user?.uid} />
        )}
      </main>

      <nav className="vrf-bottom-nav" aria-label="Navigasi bawah">
        {navTabs.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`vrf-bottom-tab ${tab === item.key ? 'is-active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {selectedRecord && (
        <VerifierDetailDrawer
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onRecordUpdated={handleRecordUpdated}
        />
      )}
    </div>
  );
}
