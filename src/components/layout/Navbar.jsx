/* ============================================================
   Navbar — Navigasi publik (header utama website)
   Kontrak 3 zona: [Logo & Nama Sekolah] — [4 Link Navigasi] — [CTA PPDB]
   Tidak menyediakan tombol portal/login demi keamanan akses internal.
   ============================================================ */

import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { SCHOOL_INFO } from '../../config/constants';
import SmkLogoEmblem from '../shared/SmkLogoEmblem';

const NAV_LINKS = [
  { label: 'Beranda', path: '/' },
  { label: 'Profil', path: '/profil' },
  { label: 'Kejuruan', path: '/kejuruan' },
  { label: 'Berita', path: '/berita' },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 'var(--z-navbar)',
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid #E2E8F0',
        height: 'var(--navbar-height)',
      }}
    >
      <div
        style={{
          maxWidth: 'var(--max-content-width)',
          margin: '0 auto',
          padding: '0 clamp(1rem, 3.5vw, 1.5rem)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'clamp(0.75rem, 2.5vw, 2rem)',
          height: '100%',
        }}
      >
        {/* Zona 1: Logo Resmi & Nama Sekolah (1 baris bersih tanpa subjudul) */}
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            textDecoration: 'none',
            color: '#0F172A',
            minWidth: 0,
            flexShrink: 1,
          }}
        >
          <SmkLogoEmblem size="sm" surface="light" />
          <span
            style={{
              fontWeight: 700,
              fontSize: 'clamp(0.84rem, 3.1vw, 0.98rem)',
              letterSpacing: '-0.02em',
              color: '#0F172A',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {SCHOOL_INFO.name}
          </span>
        </Link>

        {/* Zona 2: 4 Link Navigasi Teks Satu Baris */}
        <div
          className="desktop-nav"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => `nav-desktop-link ${isActive ? 'active' : ''}`}
              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Zona 3: 1 Aksi Utama Publik (PPDB) */}
        <div className="desktop-nav" style={{ flexShrink: 0 }}>
          <Link
            to="/ppdb"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '40px',
              padding: '0 18px',
              borderRadius: '10px',
              background: '#1D4ED8',
              color: '#FFFFFF',
              fontSize: '0.85rem',
              fontWeight: 600,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              transition: 'background-color 180ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#1E40AF';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#1D4ED8';
            }}
          >
            Daftar PPDB
          </Link>
        </div>

        {/* Mobile Hamburger — Center-Anchored Symmetric Morph to X */}
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          style={{
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            width: '44px',
            height: '44px',
            padding: 0,
            flexShrink: 0,
            background: 'transparent',
            border: 'none',
            borderRadius: '10px',
            cursor: 'pointer',
          }}
          aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={mobileMenuOpen}
        >
          <span
            aria-hidden="true"
            style={{
              position: 'relative',
              display: 'block',
              width: '20px',
              height: '20px',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: '50%',
                width: '20px',
                height: '2px',
                marginTop: '-1px',
                background: '#0F172A',
                borderRadius: '2px',
                transformOrigin: 'center',
                transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 160ms ease',
                transform: mobileMenuOpen ? 'translateY(0) rotate(45deg)' : 'translateY(-6px)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: '50%',
                width: '20px',
                height: '2px',
                marginTop: '-1px',
                background: '#0F172A',
                borderRadius: '2px',
                transformOrigin: 'center',
                transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 160ms ease',
                opacity: mobileMenuOpen ? 0 : 1,
                transform: mobileMenuOpen ? 'scaleX(0)' : 'scaleX(1)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: '50%',
                width: '20px',
                height: '2px',
                marginTop: '-1px',
                background: '#0F172A',
                borderRadius: '2px',
                transformOrigin: 'center',
                transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 160ms ease',
                transform: mobileMenuOpen ? 'translateY(0) rotate(-45deg)' : 'translateY(6px)',
              }}
            />
          </span>
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div
          className="mobile-menu"
          style={{
            position: 'absolute',
            top: 'var(--navbar-height)',
            left: 0,
            right: 0,
            background: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
            padding: '12px 24px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            animation: 'fadeInDown 180ms ease',
            boxShadow: '0 14px 32px rgba(15, 23, 42, 0.08)',
          }}
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) => `nav-mobile-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/ppdb"
            onClick={() => setMobileMenuOpen(false)}
            style={{
              marginTop: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '44px',
              borderRadius: '10px',
              background: '#1D4ED8',
              color: '#FFFFFF',
              fontWeight: 600,
              fontSize: '0.9rem',
              textDecoration: 'none',
            }}
          >
            Daftar PPDB
          </Link>
        </div>
      )}

      <style>{`
        @media (max-width: 820px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </nav>
  );
}
