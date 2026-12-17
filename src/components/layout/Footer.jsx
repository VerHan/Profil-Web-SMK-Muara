/* Footer — Tampil di halaman publik */

import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SCHOOL_INFO } from '../../config/constants';
import SmkLogoEmblem from '../shared/SmkLogoEmblem';

const SECRET_TAP_TARGET = 5;
const SECRET_TAP_WINDOW_MS = 3500;

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const navigate = useNavigate();
  const tapStateRef = useRef({ count: 0, firstTapAt: 0 });

  const handleSecretPortalTap = () => {
    const now = Date.now();
    const state = tapStateRef.current;
    if (!state.firstTapAt || now - state.firstTapAt > SECRET_TAP_WINDOW_MS) {
      tapStateRef.current = { count: 1, firstTapAt: now };
      return;
    }
    const nextCount = state.count + 1;
    if (nextCount >= SECRET_TAP_TARGET) {
      tapStateRef.current = { count: 0, firstTapAt: 0 };
      navigate('/portal-admin/login');
    } else {
      tapStateRef.current = { count: nextCount, firstTapAt: state.firstTapAt };
    }
  };

  return (
    <footer style={{
      background: '#0F254A',
      color: 'rgba(255, 255, 255, 0.82)',
      padding: 'var(--space-12) clamp(1rem, 4vw, 1.5rem) var(--space-6)',
    }}>
      <div style={{
        maxWidth: 'var(--max-content-width)',
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
        gap: 'var(--space-8)',
      }}>
        {/* Kolom 1: Info Sekolah */}
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-4)',
          }}>
            <SmkLogoEmblem size={42} surface="dark" />
            <span style={{
              fontWeight: 'var(--font-weight-bold)',
              fontSize: 'var(--font-size-base)',
              color: 'white',
            }}>
              {SCHOOL_INFO.name}
            </span>
          </div>
          <p style={{ fontSize: 'var(--font-size-sm)', lineHeight: 1.7, color: '#CBD5E1' }}>
            {SCHOOL_INFO.description}
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-2)', color: '#94A3B8' }}>
            {SCHOOL_INFO.address}
          </p>
        </div>

        {/* Kolom 2: Link Cepat */}
        <div>
          <h4 style={{
            color: 'white',
            fontWeight: 'var(--font-weight-semibold)',
            fontSize: 'var(--font-size-sm)',
            marginBottom: 'var(--space-4)',
          }}>
            Navigasi
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {[
              { label: 'Beranda', path: '/' },
              { label: 'Profil Sekolah', path: '/profil' },
              { label: 'Kejuruan', path: '/kejuruan' },
              { label: 'Berita', path: '/berita' },
              { label: 'Pendaftaran PPDB', path: '/ppdb' },
            ].map(link => (
              <Link
                key={link.path}
                to={link.path}
                style={{
                  color: 'rgba(255,255,255,0.72)',
                  fontSize: 'var(--font-size-sm)',
                  transition: 'color var(--transition-fast)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'white'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.72)'; }}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Kolom 3: Kontak */}
        <div>
          <h4 style={{
            color: 'white',
            fontWeight: 'var(--font-weight-semibold)',
            fontSize: 'var(--font-size-sm)',
            marginBottom: 'var(--space-4)',
          }}>
            Kontak Sekolah
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)', color: '#CBD5E1' }}>
            <p style={{ margin: 0 }}>{SCHOOL_INFO.phone}</p>
            <p style={{ margin: 0 }}>{SCHOOL_INFO.email}</p>
            <p style={{ margin: 0 }}>{SCHOOL_INFO.website}</p>
          </div>
        </div>
      </div>

      {/* Copyright (memuat pemicu rahasia 5x klik untuk Portal Control Unit Admin Web Profil) */}
      <div style={{
        borderTop: '1px solid rgba(255,255,255,0.1)',
        marginTop: 'var(--space-8)',
        paddingTop: 'var(--space-6)',
        textAlign: 'center',
        fontSize: 'var(--font-size-xs)',
        color: 'rgba(255,255,255,0.5)',
      }}>
        <span
          onClick={handleSecretPortalTap}
          style={{ userSelect: 'none', WebkitUserSelect: 'none', cursor: 'default' }}
        >
          © {currentYear} {SCHOOL_INFO.name}. Hak Cipta Dilindungi.
        </span>
      </div>
    </footer>
  );
}
