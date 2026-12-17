/* ============================================================
   PortalControlUnitPage.jsx — Control Unit Khusus Web Profil & SPMB
   Ruang kendali tersendiri (berbeda dari Dashboard Admin SIA)
   untuk mengelola:
   1. Ringkasan Portal (Antrean berita, status SPMB, pendaftar terbaru)
   2. Antrean & Manajemen Berita Publik (approve, revisi, pin, arsip)
   3. Cek & Kelola Data SPMB / PPDB (pencarian nama/nomor, loket offline, cetak ulang QR/PDF)
   4. Pengaturan SPMB & Rincian Biaya per Jurusan
   ============================================================ */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { getEditorialQueue, getPPDBConfig, getPPDBList } from '../../services/api';
import { SCHOOL_INFO } from '../../config/constants';
import { getPublicPortalHref } from '../../config/appLinks';
import SmkLogoEmblem from '../../components/shared/SmkLogoEmblem';
import PortalEditorialQueuePanel from '../../components/portal/PortalEditorialQueuePanel';
import ManajemenPPDBPage from '../dashboard/ManajemenPPDBPage';
import PpdbFeeSettingsPanel from '../../components/dashboard/PpdbFeeSettingsPanel';

const CONTROL_TABS = [
  { key: 'ringkasan', label: 'Ringkasan Portal' },
  { key: 'berita', label: 'Antrean & Berita' },
  { key: 'spmb', label: 'Cek Data SPMB / PPDB' },
  { key: 'pengaturan', label: 'Biaya & Pengaturan SPMB' },
];

export default function PortalControlUnitPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ringkasan');

  const { data: queueData } = useQuery({
    queryKey: ['portal-editorial-queue'],
    queryFn: () => getEditorialQueue({ status: 'all', visibility: 'all' }),
  });

  const { data: ppdbList = [] } = useQuery({
    queryKey: ['ppdb-list'],
    queryFn: () => getPPDBList(),
  });

  const { data: ppdbConfigRes } = useQuery({
    queryKey: ['ppdb-admin-config'],
    queryFn: getPPDBConfig,
  });

  const ppdbCfg = ppdbConfigRes?.data || ppdbConfigRes || {};
  const counts = queueData?.counts || {};
  const pendingArticles = (queueData?.items || []).filter((i) => i.status === 'menunggu_review');

  const spmbPending = ppdbList.filter((p) => p.status === 'Menunggu Verifikasi').length;
  const spmbAccepted = ppdbList.filter((p) => p.status === 'Diterima').length;
  const spmbOffline = ppdbList.filter((p) => p.source === 'Offline').length;

  const portalLink = getPublicPortalHref('/?view=public');

  const handleSignOut = async () => {
    await logout();
    if (portalLink.hasLink && portalLink.isExternal) {
      window.location.assign(portalLink.href);
      return;
    }
    navigate(portalLink.hasLink ? portalLink.href : '/portal-admin/login', { replace: true });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#0F172A' }}>
      {/* Dedicated Console Top Bar (Distinct from SIA Admin Sidebar) */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: '#0F254A',
          color: '#FFFFFF',
          borderBottom: '3px solid #1D4ED8',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '12px clamp(1rem, 3.5vw, 1.5rem)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <SmkLogoEmblem size={36} surface="dark" />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: '#93C5FD',
                }}
              >
                Portal Control Unit
              </div>
              <div
                style={{
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {SCHOOL_INFO.name}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.78rem',
                color: '#CBD5E1',
                paddingRight: '6px',
              }}
            >
              {user?.name || 'Admin Portal'}
            </span>
            {portalLink.hasLink && (
              portalLink.isExternal ? (
                <a
                  href={portalLink.href}
                  rel="noopener noreferrer"
                  style={{
                    padding: '7px 12px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: '#FFFFFF',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Lihat Web Profil
                </a>
              ) : (
                <Link
                  to={portalLink.href}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: '#FFFFFF',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Lihat Web Profil
                </Link>
              )
            )}
            <button
              type="button"
              onClick={handleSignOut}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                background: '#1E293B',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#F8FAFC',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Keluar
            </button>
          </div>
        </div>

        {/* Focused 4-Tab Control Strip */}
        <div style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
          <div
            style={{
              maxWidth: '1200px',
              margin: '0 auto',
              padding: '0 clamp(0.75rem, 3vw, 1.5rem)',
              display: 'flex',
              gap: '4px',
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {CONTROL_TABS.map((tab) => {
              const active = activeTab === tab.key;
              const badgeCount =
                tab.key === 'berita'
                  ? counts.menunggu_review || 0
                  : tab.key === 'spmb'
                    ? spmbPending
                    : 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: active ? '3px solid #1D4ED8' : '3px solid transparent',
                    color: active ? '#1D4ED8' : '#475569',
                    fontSize: '0.86rem',
                    fontWeight: active ? 700 : 600,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>{tab.label}</span>
                  {badgeCount > 0 && (
                    <span
                      style={{
                        minWidth: '20px',
                        height: '20px',
                        padding: '0 6px',
                        borderRadius: '6px',
                        background: tab.key === 'berita' ? '#D97706' : '#1D4ED8',
                        color: '#FFFFFF',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Control Workspace */}
      <main
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: 'clamp(1.25rem, 3vw, 2rem) clamp(1rem, 3.5vw, 1.5rem) 4rem',
        }}
      >
        {/* TAB 1: RINGKASAN PORTAL */}
        {activeTab === 'ringkasan' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.35rem, 2.8vw, 1.75rem)', fontWeight: 800, color: '#0F254A' }}>
                Ringkasan Kendali Web Profil & SPMB
              </h1>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569' }}>
                Pantau kiriman berita dari guru serta pendaftaran siswa baru (SPMB / PPDB) dari satu tempat tanpa masuk ke menu akademik SIA.
              </p>
            </div>

            {/* 4 Clean KPI Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                gap: '14px',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('berita')}
                style={{
                  textAlign: 'left',
                  padding: '20px',
                  borderRadius: '14px',
                  background: '#FFFFFF',
                  border: (counts.menunggu_review || 0) > 0 ? '1.5px solid #F59E0B' : '1px solid #E2E8F0',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#B45309', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Antrean Review Berita
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0F254A', margin: '6px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
                  {counts.menunggu_review || 0}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  Kiriman guru menunggu persetujuan tayang
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('berita')}
                style={{
                  textAlign: 'left',
                  padding: '20px',
                  borderRadius: '14px',
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#1D4ED8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Berita Publik Tayang
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0F254A', margin: '6px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
                  {counts.publik_tayang || 0}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  Aktif tampil di Website Profil sekolah
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('spmb')}
                style={{
                  textAlign: 'left',
                  padding: '20px',
                  borderRadius: '14px',
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Total Pendaftar SPMB
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0F254A', margin: '6px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
                  {ppdbList.length}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  {spmbAccepted} diterima · {spmbPending} tunggu verifikasi · {spmbOffline} loket offline
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pengaturan')}
                style={{
                  textAlign: 'left',
                  padding: '20px',
                  borderRadius: '14px',
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Status Portal SPMB
                </div>
                <div
                  style={{
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    color: ppdbCfg.ppdbOpen === false ? '#B91C1C' : '#047857',
                    margin: '10px 0 6px',
                  }}
                >
                  {ppdbCfg.ppdbOpen === false ? 'Ditutup' : 'Dibuka'}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  Tahun Ajaran {ppdbCfg.ppdbYear || '2026/2027'}
                </div>
              </button>
            </div>

            {/* Two Preview Panels: Pending News + Latest SPMB */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                gap: '18px',
              }}
            >
              {/* Pending Editorial Queue Preview */}
              <section
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0F254A' }}>
                    Antrean Berita Menunggu Review
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('berita')}
                    style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1D4ED8', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Buka Semua →
                  </button>
                </div>

                {pendingArticles.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748B', padding: '12px 0' }}>
                    Semua kiriman guru sudah ditinjau. Tidak ada antrean tertunda.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {pendingArticles.slice(0, 4).map((art) => (
                      <div
                        key={art.id}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          background: '#FFFBEB',
                          border: '1px solid #FDE68A',
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B45309', marginBottom: '3px' }}>
                          {art.category} {art.majorTag && art.majorTag !== 'Umum' ? `· ${art.majorTag}` : ''}
                        </div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.35 }}>
                          {art.title}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '4px' }}>
                          Oleh {art.author} · {art.date}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Latest SPMB Registrants Preview */}
              <section
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0F254A' }}>
                    Pendaftar SPMB / PPDB Terbaru
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('spmb')}
                    style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1D4ED8', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Kelola SPMB →
                  </button>
                </div>

                {ppdbList.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748B', padding: '12px 0' }}>
                    Belum ada pendaftar masuk pada tahun ajaran ini.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {ppdbList.slice(0, 5).map((reg) => (
                      <div
                        key={reg.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '10px',
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0F172A' }}>
                            {reg.name}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>
                            {reg.regNumber} · {reg.majorChoice} · {reg.source || 'Online'}
                          </div>
                        </div>
                        <span
                          style={{
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            background: reg.status === 'Diterima' ? '#ECFDF5' : '#EFF6FF',
                            color: reg.status === 'Diterima' ? '#047857' : '#1D4ED8',
                          }}
                        >
                          {reg.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: ANTREAN & MANAJEMEN BERITA */}
        {activeTab === 'berita' && <PortalEditorialQueuePanel />}

        {/* TAB 3: CEK & KELOLA DATA SPMB / PPDB */}
        {activeTab === 'spmb' && <ManajemenPPDBPage />}

        {/* TAB 4: PENGATURAN SPMB & BIAYA JURUSAN */}
        {activeTab === 'pengaturan' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {user?.role !== 'admin' && (
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  color: '#92400E',
                  fontSize: '0.85rem',
                }}
              >
                Anda masuk sebagai Staff. Perubahan permanen rincian biaya dan buka/tutup pendaftaran hanya dapat disimpan oleh akun <strong>Admin</strong>.
              </div>
            )}
            <PpdbFeeSettingsPanel />
          </div>
        )}
      </main>
    </div>
  );
}
