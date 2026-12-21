import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useVerifierManifest } from '../../hooks/usePWAInstall';
import { SCHOOL_INFO } from '../../config/constants';
import { OfflineIndicator, PWAInstallButton } from '../../components/verifier/PWAInstallButton';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import '../../styles/verifier.css';

const ALLOWED_ROLES = new Set(['admin', 'staff']);

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export default function VerifierLoginPage() {
  useVerifierManifest();
  const { loginWithGoogle, logout, firebaseUser, isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  if (isLoading && !submitting) {
    return (
      <div className="vrf-login-page">
        <LoadingSpinner message="Memeriksa sesi petugas verifikasi..." />
      </div>
    );
  }

  if (isAuthenticated && user && ALLOWED_ROLES.has(user.role)) {
    return <Navigate to="/verifikasi" replace />;
  }

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    const result = await loginWithGoogle();
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || 'Gagal masuk dengan akun Google.');
      return;
    }

    if (!ALLOWED_ROLES.has(result.user?.role)) {
      setError('Akun Google ini belum terdaftar sebagai petugas verifikasi PPDB.');
      return;
    }

    navigate('/verifikasi', { replace: true });
  };

  const handleCopyUid = async () => {
    if (!firebaseUser?.uid) return;
    try {
      await navigator.clipboard.writeText(firebaseUser.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      setCopiedUid(false);
    }
  };

  return (
    <div className="vrf-root">
      <OfflineIndicator />
      <main className="vrf-login-page">
        <div className="vrf-login-card">
          <div className="vrf-login-head">
            <div style={{ fontSize: '0.8rem', color: '#BFDBFE', fontWeight: 600 }}>
              {SCHOOL_INFO.shortName || 'SMK MU4RA'}
            </div>
            <h1 style={{ margin: '6px 0 0', fontSize: '1.35rem', fontWeight: 700, lineHeight: 1.25 }}>
              Verifikasi PPDB
            </h1>
            <p style={{ margin: '8px 0 0', fontSize: '0.86rem', color: '#CBD5E1', lineHeight: 1.55 }}>
              Akses internal petugas untuk menarik data pendaftar, melengkapi NIK/KK, mengecek berkas fisik, dan mencatat pembayaran.
            </p>
          </div>

          <div className="vrf-login-body">
            {firebaseUser && !user ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="vrf-alert vrf-alert-warn" role="alert">
                  Akun <strong>{firebaseUser.email}</strong> belum memiliki izin verifikator. Kirim Kode UID di bawah ke Admin Utama sekolah untuk diaktifkan.
                </div>
                <div className="vrf-uid-box">
                  <div style={{ minWidth: 0 }}>
                    <div className="vrf-muted" style={{ fontSize: '0.75rem' }}>Kode UID Anda</div>
                    <div className="vrf-mono" style={{ fontSize: '0.8rem', wordBreak: 'break-all', marginTop: '2px' }}>
                      {firebaseUser.uid}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="vrf-btn vrf-btn-secondary"
                    onClick={handleCopyUid}
                  >
                    {copiedUid ? 'Tersalin' : 'Salin'}
                  </button>
                </div>
                <button
                  type="button"
                  className="vrf-btn vrf-btn-secondary"
                  style={{ width: '100%' }}
                  onClick={logout}
                >
                  Ganti Akun Google
                </button>
              </div>
            ) : (
              <>
                <p className="vrf-muted" style={{ margin: 0, lineHeight: 1.6 }}>
                  Gunakan akun Google resmi yang telah didaftarkan Admin Utama. Tidak ada penyimpanan password manual dan seluruh data sensitif dilindungi aturan database.
                </p>

                {error && (
                  <div className="vrf-alert vrf-alert-error" role="alert">
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={submitting}
                  className="vrf-btn vrf-btn-secondary"
                  style={{ width: '100%', minHeight: '48px', fontSize: '0.94rem' }}
                >
                  <GoogleMark />
                  {submitting ? 'Memverifikasi akun...' : 'Masuk dengan Google'}
                </button>

                <PWAInstallButton />
              </>
            )}

            <div
              style={{
                paddingTop: '14px',
                borderTop: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.82rem',
              }}
            >
              <Link to="/" style={{ color: '#475569', fontWeight: 600, textDecoration: 'none' }}>
                ← Web Profil Sekolah
              </Link>
              <span className="vrf-muted">Khusus Petugas</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
