/* ============================================================
   PortalAdminLoginPage.jsx — Gerbang Masuk Khusus Portal Control Unit
   Terpisah sepenuhnya dari halaman login SIA Akademik (/login).
   Hanya mengizinkan akun pengelola Portal (Admin / Staff Humas & PPDB).
   ============================================================ */

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { SCHOOL_INFO } from '../../config/constants';
import { getPublicPortalHref } from '../../config/appLinks';
import SmkLogoEmblem from '../../components/shared/SmkLogoEmblem';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const ALLOWED_PORTAL_ROLES = new Set(['admin', 'staff']);

export default function PortalAdminLoginPage() {
  const { login, logout, isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const portalLink = getPublicPortalHref('/?view=public');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isLoading && !submitting) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B162C' }}>
        <LoadingSpinner message="Memverifikasi akses Portal Control Unit..." />
      </div>
    );
  }

  // Already signed in as Portal Admin / Staff -> jump directly to Control Unit
  if (isAuthenticated && user && ALLOWED_PORTAL_ROLES.has(user.role)) {
    return <Navigate to="/portal-admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Masukkan username dan password pengelola portal.');
      return;
    }

    setSubmitting(true);
    const result = await login(username.trim(), password, true);
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || 'Username atau password tidak cocok.');
      return;
    }

    if (!ALLOWED_PORTAL_ROLES.has(result.user?.role)) {
      setError(
        'Akun ini bukan pengelola Portal Web Profil. Untuk mengirim artikel guru atau mengajar, silakan masuk melalui aplikasi SIA.'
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

        <div style={{ padding: '26px' }}>
          {/* If currently logged in as non-portal role (e.g., guru / wali_murid) */}
          {isAuthenticated && user && !ALLOWED_PORTAL_ROLES.has(user.role) ? (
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
                Anda sedang masuk sebagai <strong>{user.name}</strong> ({user.role}). Akses Control Unit khusus untuk <strong>Admin Profil</strong> atau <strong>Staff Humas / Panitia SPMB</strong>.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <Link
                  to="/"
                  style={{
                    minHeight: '44px',
                    borderRadius: '10px',
                    background: '#1D4ED8',
                    color: '#FFFFFF',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textDecoration: 'none',
                  }}
                >
                  Kembali ke Beranda Web Profil
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  style={{
                    minHeight: '42px',
                    borderRadius: '10px',
                    background: '#FFFFFF',
                    color: '#334155',
                    border: '1px solid #CBD5E1',
                    fontWeight: 600,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                  }}
                >
                  Ganti Akun (Keluar)
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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

              <div>
                <label
                  htmlFor="portal-username"
                  style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}
                >
                  Username Admin Portal
                </label>
                <input
                  id="portal-username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username pengelola"
                  style={{
                    width: '100%',
                    minHeight: '46px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #CBD5E1',
                    fontSize: '0.94rem',
                    color: '#0F172A',
                    background: '#FFFFFF',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="portal-password"
                  style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}
                >
                  Kata Sandi
                </label>
                <input
                  id="portal-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  style={{
                    width: '100%',
                    minHeight: '46px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #CBD5E1',
                    fontSize: '0.94rem',
                    color: '#0F172A',
                    background: '#FFFFFF',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  marginTop: '4px',
                  minHeight: '48px',
                  borderRadius: '10px',
                  background: submitting ? '#93C5FD' : '#1D4ED8',
                  color: '#FFFFFF',
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: submitting ? 'wait' : 'pointer',
                }}
              >
                {submitting ? 'Memverifikasi...' : 'Masuk ke Control Unit'}
              </button>
            </form>
          )}

          <div
            style={{
              marginTop: '20px',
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
                <a href={portalLink.href} rel="noopener noreferrer" style={{ color: '#475569', fontWeight: 600, textDecoration: 'none' }}>
                  ← Kembali ke Web Profil
                </a>
              ) : (
                <Link to={portalLink.href} style={{ color: '#475569', fontWeight: 600, textDecoration: 'none' }}>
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
