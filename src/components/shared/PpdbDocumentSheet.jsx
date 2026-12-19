/* ============================================================
   PpdbDocumentSheet.jsx — Unified Official A4 Printable PPDB
   Packet Preview (Shared across Public Success, QR Scan Page,
   and Admin Counter Reprint Modal). Minimalist & Institutional.
   ============================================================ */

import { useEffect, useState } from 'react';
import { SCHOOL_INFO } from '../../config/constants';
import {
  buildPpdbQrPayload,
  formatIndonesianDate,
  formatRupiah,
  generatePpdbQrDataUrl,
} from '../../utils/ppdbPacketPdf';

const SCHOOL_LOGO_SRC = '/assets/aistudio/Cara_Presentasi_cd09584d.png';

export default function PpdbDocumentSheet({
  record,
  feeBreakdown,
  ppdbMeta,
  packetToken = null,
  isCopy = false,
}) {
  const [qrUrl, setQrUrl] = useState(null);

  useEffect(() => {
    let active = true;
    const payload = buildPpdbQrPayload(record, packetToken);
    generatePpdbQrDataUrl(payload).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [record, packetToken]);

  if (!record) return null;

  const feeItems = Array.isArray(feeBreakdown?.items) ? feeBreakdown.items : [];
  const totalAmount =
    feeBreakdown?.totalAmount ?? feeItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const requirements = Array.isArray(ppdbMeta?.ppdbRequirements) ? ppdbMeta.ppdbRequirements : [];

  return (
    <div
      className="ppdb-print-sheet"
      style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        padding: 'clamp(1.25rem, 3.5vw, 2.25rem)',
        color: '#0F172A',
        textAlign: 'left',
      }}
    >
      {/* Kop Resmi Sekolah */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          paddingBottom: '16px',
          borderBottom: '2px solid #1D4ED8',
          marginBottom: '20px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img
            src={SCHOOL_LOGO_SRC}
            alt={`Logo ${SCHOOL_INFO.name}`}
            style={{
              width: '52px',
              height: '52px',
              objectFit: 'contain',
              borderRadius: '8px',
              flexShrink: 0,
            }}
          />
          <div>
            <div
              style={{
                fontSize: '1.05rem',
                fontWeight: 800,
                color: '#0F254A',
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
              }}
            >
              {SCHOOL_INFO.name.toUpperCase()}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
              NPSN {SCHOOL_INFO.npsn || '20360584'} · {SCHOOL_INFO.address}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
              Telp. {SCHOOL_INFO.phone} · WA Panitia: {ppdbMeta?.ppdbContactWhatsapp || SCHOOL_INFO.phone}
            </div>
          </div>
        </div>
        {isCopy && (
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#1D4ED8',
              letterSpacing: '0.06em',
              border: '1px solid #BFDBFE',
              background: '#EFF6FF',
              padding: '4px 10px',
              borderRadius: '6px',
            }}
          >
            SALINAN PANITIA
          </div>
        )}
      </div>

      {/* Judul Dokumen */}
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <div
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#1D4ED8',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          Tahun Ajaran {ppdbMeta?.ppdbYear || '2026/2027'}
        </div>
        <h3
          style={{
            margin: '4px 0 0',
            fontSize: '1.1rem',
            fontWeight: 800,
            color: '#0F172A',
            letterSpacing: '-0.02em',
          }}
        >
          Bukti Pendaftaran, Surat Penerimaan & Rincian Biaya PPDB
        </h3>
      </div>

      {/* Bagian 1: Identitas Pendaftaran & QR Code */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '20px',
          alignItems: 'center',
          background: '#F8FAFC',
          border: '1px solid #DBEAFE',
          borderRadius: '12px',
          padding: '18px',
          marginBottom: '22px',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#1D4ED8',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            Nomor Pendaftaran Resmi
          </div>
          <div
            style={{
              fontSize: '1.45rem',
              fontWeight: 800,
              color: '#0F254A',
              fontFamily: 'monospace',
              fontVariantNumeric: 'tabular-nums',
              margin: '4px 0 12px',
            }}
          >
            {record.regNumber}
          </div>

          <dl
            style={{
              margin: 0,
              display: 'grid',
              gridTemplateColumns: '120px 1fr',
              rowGap: '6px',
              columnGap: '8px',
              fontSize: '0.84rem',
            }}
          >
            <dt style={{ color: '#64748B' }}>Nama Lengkap</dt>
            <dd style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>{record.name}</dd>

            <dt style={{ color: '#64748B' }}>Jurusan</dt>
            <dd style={{ margin: 0, fontWeight: 700, color: '#1D4ED8' }}>
              {record.majorChoice}
              {record.majorName ? ` — ${record.majorName}` : ''}
            </dd>

            <dt style={{ color: '#64748B' }}>Jalur / Sumber</dt>
            <dd style={{ margin: 0, color: '#0F172A' }}>
              {record.track} · {record.source || 'Online'}
            </dd>

            <dt style={{ color: '#64748B' }}>Asal Sekolah</dt>
            <dd style={{ margin: 0, color: '#0F172A' }}>{record.schoolOrigin}</dd>

            <dt style={{ color: '#64748B' }}>WA Siswa</dt>
            <dd style={{ margin: 0, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
              {record.phoneStudent}
            </dd>

            {(record.fatherName || record.motherName || record.guardianJob) && (
              <>
                <dt style={{ color: '#64748B' }}>Orang Tua / Wali</dt>
                <dd style={{ margin: 0, color: '#0F172A' }}>
                  {[
                    record.fatherName ? `Ayah: ${record.fatherName}` : '',
                    record.motherName ? `Ibu: ${record.motherName}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  {record.guardianJob ? ` (${record.guardianJob})` : ''}
                </dd>
              </>
            )}

            {record.track === 'Prestasi' && (record.achievementTitle || record.achievementLevel) && (
              <>
                <dt style={{ color: '#64748B' }}>Prestasi</dt>
                <dd style={{ margin: 0, color: '#0F172A' }}>
                  {record.achievementLevel ? `[${record.achievementLevel}] ` : ''}
                  {record.achievementTitle || '-'}
                  {record.achievementProof ? ` · Bukti: ${record.achievementProof}` : ''}
                </dd>
              </>
            )}

            <dt style={{ color: '#64748B' }}>Tanggal Daftar</dt>
            <dd style={{ margin: 0, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
              {formatIndonesianDate(record.timestamp)}
            </dd>
          </dl>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DBEAFE',
              borderRadius: '10px',
              padding: '10px',
            }}
          >
            {qrUrl ? (
              <img
                src={qrUrl}
                alt={`QR Verifikasi ${record.regNumber}`}
                style={{ width: '132px', height: '132px', display: 'block' }}
              />
            ) : (
              <div style={{ width: '132px', height: '132px', background: '#F1F5F9' }} />
            )}
          </div>
          <div
            style={{
              fontSize: '0.72rem',
              color: '#64748B',
              marginTop: '8px',
              textAlign: 'center',
              maxWidth: '160px',
              lineHeight: 1.4,
            }}
          >
            {packetToken
              ? 'Scan QR ini di HP lain untuk mengunduh berkas PDF (berlaku 30 menit)'
              : 'QR Verifikasi Pendaftaran PPDB'}
          </div>
        </div>
      </div>

      {/* Bagian 2: Surat Keterangan Penerimaan & Syarat Daftar Ulang */}
      <div style={{ marginBottom: '22px' }}>
        <h4
          style={{
            margin: '0 0 8px',
            fontSize: '0.9rem',
            fontWeight: 800,
            color: '#0F254A',
            letterSpacing: '0.01em',
          }}
        >
          A. Surat Keterangan Penerimaan & Syarat Daftar Ulang
        </h4>
        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', lineHeight: 1.65, color: '#334155' }}>
          Berdasarkan data pendaftaran yang telah masuk ke sistem kami, calon peserta didik atas nama{' '}
          <strong>{record.name}</strong> ({record.regNumber}) asal sekolah{' '}
          <strong>{record.schoolOrigin}</strong> —{' '}
          {ppdbMeta?.ppdbAcceptanceNote ||
            'dinyatakan telah terdaftar sebagai Calon Peserta Didik Baru SMK Muhammadiyah 04 Bangsri.'}
        </p>

        {requirements.length > 0 && (
          <div
            style={{
              borderLeft: '3px solid #1D4ED8',
              paddingLeft: '14px',
              fontSize: '0.84rem',
              color: '#334155',
            }}
          >
            <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
              Kelengkapan berkas yang dibawa saat daftar ulang ke sekolah:
            </div>
            <ol style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '4px', lineHeight: 1.55 }}>
              {requirements.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Bagian 3: Rincian Pembiayaan Jurusan */}
      <div>
        <h4
          style={{
            margin: '0 0 10px',
            fontSize: '0.9rem',
            fontWeight: 800,
            color: '#0F254A',
            letterSpacing: '0.01em',
          }}
        >
          B. Rincian Pembiayaan Program Keahlian ({feeBreakdown?.majorCode || record.majorChoice}
          {feeBreakdown?.majorName ? ` — ${feeBreakdown.majorName}` : ''})
        </h4>

        <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ background: '#EFF6FF', borderBottom: '1px solid #DBEAFE', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px', color: '#1E40AF', fontWeight: 700, width: '36px' }}>No</th>
                <th style={{ padding: '10px 12px', color: '#1E40AF', fontWeight: 700 }}>Komponen Pembiayaan</th>
                <th style={{ padding: '10px 12px', color: '#1E40AF', fontWeight: 700 }}>Keterangan</th>
                <th style={{ padding: '10px 12px', color: '#1E40AF', fontWeight: 700, textAlign: 'right' }}>Nominal</th>
              </tr>
            </thead>
            <tbody>
              {feeItems.map((item, idx) => (
                <tr key={item.id || idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '9px 12px', color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>
                    {idx + 1}
                  </td>
                  <td style={{ padding: '9px 12px', fontWeight: 600, color: '#0F172A' }}>{item.label}</td>
                  <td style={{ padding: '9px 12px', color: '#64748B' }}>{item.note || '—'}</td>
                  <td
                    style={{
                      padding: '9px 12px',
                      textAlign: 'right',
                      fontWeight: 700,
                      color: '#0F172A',
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatRupiah(item.amount)}
                  </td>
                </tr>
              ))}
              <tr style={{ background: '#F8FAFC', borderTop: '1.5px solid #1D4ED8' }}>
                <td colSpan={3} style={{ padding: '11px 12px', fontWeight: 800, color: '#0F254A' }}>
                  Total Estimasi Pembiayaan
                </td>
                <td
                  style={{
                    padding: '11px 12px',
                    textAlign: 'right',
                    fontWeight: 800,
                    color: '#1D4ED8',
                    fontSize: '0.94rem',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatRupiah(totalAmount)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {feeBreakdown?.paymentNote && (
          <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: '#475569', lineHeight: 1.55 }}>
            Catatan: {feeBreakdown.paymentNote}
          </p>
        )}
      </div>

      {/* Footer Tanda Tangan */}
      <div
        style={{
          marginTop: '24px',
          paddingTop: '16px',
          borderTop: '1px solid #E2E8F0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '16px',
          fontSize: '0.78rem',
          color: '#64748B',
        }}
      >
        <div>
          Diterbitkan secara elektronik oleh sistem PPDB {SCHOOL_INFO.name}.
        </div>
        <div style={{ textAlign: 'right', color: '#0F172A' }}>
          <div>Bangsri, {formatIndonesianDate(record.timestamp)}</div>
          <div style={{ fontWeight: 700, marginTop: '24px' }}>Panitia PPDB {SCHOOL_INFO.name}</div>
        </div>
      </div>
    </div>
  );
}
