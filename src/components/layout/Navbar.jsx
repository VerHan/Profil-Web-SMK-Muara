/* ============================================================
   Navbar — Navigasi publik (header utama website)
   Kontrak 3 zona: [Logo & Nama Sekolah] — [4 Link Navigasi] — [CTA PPDB]
   Tidak menyediakan tombol portal/login demi keamanan akses internal.
   ============================================================ */

import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { SCHOOL_INFO } from '../../config/constants';
import { KEJURUAN_NAV_ITEMS } from '../../data/kejuruanDetails';
import SmkLogoEmblem from '../shared/SmkLogoEmblem';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [kejuruanOpen, setKejuruanOpen] = useState(false);
  const [mobileKejuruanOpen, setMobileKejuruanOpen] = useState(false);
  const dropdownRef = useRef(null);
  const closeTimerRef = useRef(null);
  const location = useLocation();
  const isKejuruanActive = location.pathname.startsWith('/kejuruan');

  useEffect(() => {
    setKejuruanOpen(false);
    setMobileMenuOpen(false);
    setMobileKejuruanOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setKejuruanOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setKejuruanOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const openDropdown = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    setKejuruanOpen(true);
  };

  const scheduleCloseDropdown = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setKejuruanOpen(false), 140);
  };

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

        {/* Zona 2: 4 Link Navigasi Teks Satu Baris + Dropdown Kejuruan */}
        <div
          className="desktop-nav"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-desktop-link ${isActive ? 'active' : ''}`}
            style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Beranda
          </NavLink>

          <NavLink
            to="/profil"
            className={({ isActive }) => `nav-desktop-link ${isActive ? 'active' : ''}`}
            style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Profil
          </NavLink>

          {/* Dropdown Menu Kejuruan: TKR, TSM, DKV, TITL */}
          <div
            ref={dropdownRef}
            style={{ position: 'relative', flexShrink: 0 }}
            onMouseEnter={openDropdown}
            onMouseLeave={scheduleCloseDropdown}
          >
            <button
              type="button"
              onClick={() => setKejuruanOpen((prev) => !prev)}
              className={`nav-desktop-link ${isKejuruanActive ? 'active' : ''}`}
              aria-haspopup="menu"
              aria-expanded={kejuruanOpen}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <span>Kejuruan</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{
                  transform: kejuruanOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 160ms ease',
                }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {kejuruanOpen && (
              <div
                role="menu"
                aria-label="Daftar Program Keahlian"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: '280px',
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.16)',
                  padding: '8px',
                  zIndex: 60,
                }}
              >
                {KEJURUAN_NAV_ITEMS.map((item) => {
                  const isCurrent = location.pathname === item.path;
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      role="menuitem"
                      onClick={() => setKejuruanOpen(false)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        padding: '10px 12px',
                        borderRadius: '9px',
                        textDecoration: 'none',
                        background: isCurrent ? '#EFF6FF' : 'transparent',
                        transition: 'background 150ms ease',
                      }}
                      onMouseEnter={(e) => {
                        if (!isCurrent) e.currentTarget.style.background = '#F8FAFC';
                      }}
                      onMouseLeave={(e) => {
                        if (!isCurrent) e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.88rem',
                          fontWeight: 700,
                          color: isCurrent ? '#1D4ED8' : '#0F254A',
                          lineHeight: 1.25,
                        }}
                      >
                        {item.shortName}
                      </span>
                      <span
                        style={{
                          fontSize: '0.78rem',
                          color: '#64748B',
                          lineHeight: 1.3,
                        }}
                      >
                        {item.name}
                      </span>
                    </Link>
                  );
                })}
                <div
                  style={{
                    marginTop: '6px',
                    paddingTop: '6px',
                    borderTop: '1px solid #F1F5F9',
                  }}
                >
                  <Link
                    to="/kejuruan"
                    role="menuitem"
                    onClick={() => setKejuruanOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: '9px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: '#1D4ED8',
                      textDecoration: 'none',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#EFF6FF';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span>Lihat Semua Program Keahlian</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          <NavLink
            to="/berita"
            className={({ isActive }) => `nav-desktop-link ${isActive ? 'active' : ''}`}
            style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Berita
          </NavLink>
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
          <NavLink
            to="/"
            end
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) => `nav-mobile-link ${isActive ? 'active' : ''}`}
          >
            Beranda
          </NavLink>
          <NavLink
            to="/profil"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) => `nav-mobile-link ${isActive ? 'active' : ''}`}
          >
            Profil
          </NavLink>

          {/* Accordion Kejuruan Mobile */}
          <div>
            <button
              type="button"
              onClick={() => setMobileKejuruanOpen((prev) => !prev)}
              aria-expanded={mobileKejuruanOpen}
              className={`nav-mobile-link ${isKejuruanActive ? 'active' : ''}`}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                textAlign: 'left',
              }}
            >
              <span>Kejuruan</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{
                  transform: mobileKejuruanOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 160ms ease',
                }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {mobileKejuruanOpen && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  paddingLeft: '14px',
                  marginTop: '4px',
                  marginBottom: '4px',
                  borderLeft: '1.5px solid #DBEAFE',
                }}
              >
                {KEJURUAN_NAV_ITEMS.map((item) => (
                  <Link
                    key={item.id}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1px',
                      background: location.pathname === item.path ? '#EFF6FF' : 'transparent',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        color: location.pathname === item.path ? '#1D4ED8' : '#0F254A',
                      }}
                    >
                      {item.shortName}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{item.name}</span>
                  </Link>
                ))}
                <Link
                  to="/kejuruan"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    padding: '9px 12px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#1D4ED8',
                    textDecoration: 'none',
                  }}
                >
                  Lihat Semua Jurusan →
                </Link>
              </div>
            )}
          </div>

          <NavLink
            to="/berita"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) => `nav-mobile-link ${isActive ? 'active' : ''}`}
          >
            Berita
          </NavLink>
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
