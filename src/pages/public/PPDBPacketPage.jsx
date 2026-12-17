/* ============================================================
   PPDBPacketPage.jsx — Halaman Tujuan Scan Barcode QR (/ppdb/berkas)
   Memverifikasi token unduhan 30 menit secara stateless, otomatis
   mengunduh file PDF resmi ke HP, dan menampilkan pesan ramah jika
   tautan sudah kedaluwarsa demi menjaga privasi siswa.
   ============================================================ */

import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getPPDBPacketByToken } from '../../services/api';
import {
  buildCommitteeWhatsappUrl,
  buildWhatsappReminderUrl,
  downloadPpdbPacketPdf,
} from '../../utils/ppdbPacketPdf';
import PpdbDocumentSheet from '../../components/shared/PpdbDocumentSheet';

export default function PPDBPacketPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [state, setState] = useState({
    loading: true,
    error: '',
    expired: false,
    contactWa: '',
    packet: null,
  });
  const [downloading, setDownloading] = useState(false);
  const [autoDownloaded, setAutoDownloaded] = useState(false);
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    let active = true;
    if (!token) {
      setState({
        loading: false,
        error: 'Tautan berkas pendaftaran tidak lengkap. Silakan hubungi Panitia PPDB di sekolah.',
        expired: false,
        contactWa: '',
        packet: null,
      });
      return undefined;
    }

    getPPDBPacketByToken(token).then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setState({
          loading: false,
          error: '',
          expired: false,
          contactWa: res.ppdbMeta?.ppdbContactWhatsapp || '',
          packet: {
            record: res.data,
            feeBreakdown: res.feeBreakdown,
            ppdbMeta: res.ppdbMeta,
            expiresAt: res.expiresAt,
          },
        });
      } else {
        setState({
          loading: false,
          error: res.error || 'Tautan barcode tidak valid atau sudah kedaluwarsa.',
          expired: Boolean(res.expired),
          contactWa: res.ppdbContactWhatsapp || '',
          packet: null,
        });
      }
    });

    return () => {
      active = false;
    };
  }, [token]);

  // Auto-download PDF once after verified load (graceful fallback if mobile browser blocks)
  useEffect(() => {
    if (!state.packet || autoTriggeredRef.current) return undefined;
    autoTriggeredRef.current = true;
    const timer = setTimeout(async () => {
      try {
        setDownloading(true);
        await downloadPpdbPacketPdf({
          record: state.packet.record,
          feeBreakdown: state.packet.feeBreakdown,
          ppdbMeta: state.packet.ppdbMeta,
          packetToken: token,
        });
        setAutoDownloaded(true);
      } catch {
        /* Fallback manual download button remains available */
      } finally {
        setDownloading(false);
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [state.packet, token]);

  const handleManualDownload = async () => {
    if (!state.packet || downloading) return;
    setDownloading(true);
    try {
      await downloadPpdbPacketPdf({
        record: state.packet.record,
        feeBreakdown: state.packet.feeBreakdown,
        ppdbMeta: state.packet.ppdbMeta,
        packetToken: token,
      });
      setAutoDownloaded(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div style={{ background: '#F8FAFC', minHeight: '100vh', padding: 'clamp(2rem, 5vw, 3.5rem) 16px 4rem' }}>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>
        {state.loading ? (
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '48px 24px',
              textAlign: 'center',
              color: '#475569',
              fontSize: '0.95rem',
            }}
          >
            Memverifikasi tautan berkas pendaftaran...
          </div>
        ) : state.error || !state.packet ? (
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '16px',
              padding: 'clamp(2rem, 4vw, 3rem)',
              maxWidth: '580px',
              margin: '0 auto',
            }}
          >
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: state.expired ? '#B45309' : '#DC2626',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              {state.expired ? 'Tautan Unduhan Kedaluwarsa' : 'Tautan Tidak Valid'}
            </div>
            <h1
              style={{
                margin: '0 0 12px',
                fontSize: '1.45rem',
                fontWeight: 800,
                color: '#0F172A',
                letterSpacing: '-0.02em',
              }}
            >
              Berkas Tetap Aman di Sekolah
            </h1>
            <p style={{ margin: '0 0 22px', fontSize: '0.94rem', lineHeight: 1.65, color: '#475569' }}>
              {state.error}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {state.contactWa && (
                <a
                  href={buildCommitteeWhatsappUrl(
                    state.contactWa,
                    'Halo Panitia PPDB SMK Muhammadiyah 04 Bangsri, saya ingin meminta salinan cetak ulang bukti pendaftaran PPDB.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '46px',
                    padding: '0 20px',
                    borderRadius: '10px',
                    background: '#1D4ED8',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                  }}
                >
                  Hubungi Panitia PPDB
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate('/ppdb')}
                style={{
                  minHeight: '46px',
                  padding: '0 20px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#0F172A',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                Ke Halaman PPDB
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Action Bar (hidden on print) */}
            <div
              className="ppdb-no-print"
              style={{
                background: '#FFFFFF',
                border: '1px solid #DBEAFE',
                borderRadius: '14px',
                padding: '18px 20px',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1D4ED8' }}>
                    Unduhan Berkas Resmi PPDB
                  </div>
                  <div style={{ fontSize: '0.88rem', color: '#475569', marginTop: '2px' }}>
                    {autoDownloaded
                      ? 'Berkas PDF telah diunduh otomatis. Cek folder Download di perangkat kamu, atau klik tombol di samping untuk mengunduh ulang.'
                      : 'Simpan berkas PDF resmi ini sekarang sebelum tautan kedaluwarsa.'}
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={handleManualDownload}
                    disabled={downloading}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      minHeight: '44px',
                      padding: '0 18px',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#1D4ED8',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      cursor: downloading ? 'wait' : 'pointer',
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    {downloading ? 'Menyiapkan PDF...' : 'Unduh Berkas PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      minHeight: '44px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="6 9 6 2 18 2 18 9" />
                      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                      <rect x="6" y="14" width="12" height="8" />
                    </svg>
                    Cetak
                  </button>
                  <a
                    href={buildWhatsappReminderUrl(state.packet)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      minHeight: '44px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      textDecoration: 'none',
                    }}
                  >
                    Simpan ke WhatsApp
                  </a>
                </div>
              </div>
            </div>

            <PpdbDocumentSheet
              record={state.packet.record}
              feeBreakdown={state.packet.feeBreakdown}
              ppdbMeta={state.packet.ppdbMeta}
              packetToken={token}
            />
          </>
        )}
      </div>
    </div>
  );
}
