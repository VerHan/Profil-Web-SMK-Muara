/* ============================================================
   PortalAdminLoginPage.jsx — Gerbang Masuk Portal Control Unit
   Menggunakan Firebase Google Sign-In (signInWithPopup) dengan
   verifikasi akses RBAC Admin / Staff melalui Firestore Security Rules.
   ============================================================ */

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { SCHOOL_INFO } from '../../config/constants';
import { getPublicPortalHref } from '../../config/appLinks';
import SmkLogoEmblem from '../../components/shared/SmkLogoEmblem';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const ALLOWED_PORTAL_ROLES = new Set(['admin', 'staff']);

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

export default function PortalAdminLoginPage() {
  const { loginWithGoogle, logout, firebaseUser, isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const portalLink = getPublicPortalHref('/?view=public');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isLoading && !submitting) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0B162C',
        }}
      >
        <LoadingSpinner message="Memverifikasi akses Portal Control Unit..." />
      </div>
    );
  }

  if (isAuthenticated && user && ALLOWED_PORTAL_ROLES.has(user.role)) {
    return <Navigate to="/portal-admin" replace />;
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

    if (!ALLOWED_PORTAL_ROLES.has(result.user?.role)) {
      setError(
        'Akun Google ini belum terdaftar sebagai pengelola Portal Control Unit. Hubungi Admin utama sekolah.'
      );
      return;
    }

    navigate('/portal-admin', { replace: true });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0B162C',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(1.25rem, 4vw, 2rem)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          background: '#FFFFFF',
          borderRadius: '18px',
          border: '1px solid #1E293B',
          boxShadow: '0 24px 60px rgba(2, 6, 23, 0.45)',
          overflow: 'hidden',
        }}
      >
        {/* Top Console Strip */}
        <div
          style={{
            background: '#0F254A',
            padding: '24px 26px',
            borderBottom: '3px solid #1D4ED8',
            color: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <SmkLogoEmblem size={40} surface="dark" />
            <div>
              <div
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: '#93C5FD',
                }}
              >
                Portal Control Unit
              </div>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.25 }}>
                {SCHOOL_INFO.name}
              </div>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#CBD5E1', lineHeight: 1.55 }}>
            Ruang kendali khusus Website Profil, Antrean Berita Publik, dan Loket Data SPMB / PPDB.
          </p>
        </div>

        <div style={{ padding: '26px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {firebaseUser && !user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                role="alert"
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  color: '#92400E',
                  fontSize: '0.86rem',
                  lineHeight: 1.55,
                }}
              >
                Akun <strong>{firebaseUser.email}</strong> belum memiliki izin akses sebagai{' '}
                <strong>Admin Profil</strong> atau <strong>Staff Humas / Panitia SPMB</strong>.
              </div>
              <button
                type="button"
                onClick={logout}
                style={{
                  minHeight: '44px',
                  borderRadius: '10px',
                  background: '#FFFFFF',
                  color: '#334155',
                  border: '1px solid #CBD5E1',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                }}
              >
                Ganti Akun Google (Keluar)
              </button>
            </div>
          ) : (
            <>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
                Masuk menggunakan akun Google resmi pengelola untuk mengakses manajemen Berita, data pendaftar PPDB, dan rincian biaya.
              </p>

              {error && (
                <div
                  role="alert"
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#991B1B',
                    fontSize: '0.84rem',
                    lineHeight: 1.5,
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting}
                style={{
                  minHeight: '48px',
                  borderRadius: '10px',
                  background: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  border: '1.5px solid #CBD5E1',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  cursor: submitting ? 'wait' : 'pointer',
                }}
              >
                <GoogleMark />
                {submitting ? 'Memverifikasi akun...' : 'Masuk dengan Google'}
              </button>
            </>
          )}

          <div
            style={{
              marginTop: '4px',
              paddingTop: '16px',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.8rem',
            }}
          >
            {portalLink.hasLink ? (
              portalLink.isExternal ? (
                <a
                  href={portalLink.href}
                  rel="noopener noreferrer"
                  style={{ color: '#475569', fontWeight: 600, textDecoration: 'none' }}
                >
                  ← Kembali ke Web Profil
                </a>
              ) : (
                <Link
                  to={portalLink.href}
                  style={{ color: '#475569', fontWeight: 600, textDecoration: 'none' }}
                >
                  ← Kembali ke Web Profil
                </Link>
              )
            ) : (
              <span />
            )}
            <span style={{ color: '#94A3B8' }}>Akses Terbatas</span>
          </div>
        </div>
      </div>
    </div>
  );
}
