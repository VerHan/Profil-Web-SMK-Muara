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
import { buildPpdbChecklistRows } from '../../utils/verifierLogic';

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
  const checklistRows = buildPpdbChecklistRows(ppdbMeta?.ppdbRequirements);

  const sectionTitleStyle = {
    margin: '0 0 10px',
    padding: '7px 12px',
    borderRadius: '6px',
    background: '#F1F5F9',
    borderLeft: '3.5px solid #0F254A',
    fontSize: '0.86rem',
    fontWeight: 800,
    color: '#0F254A',
    letterSpacing: '0.02em',
    textTransform: 'uppercase',
  };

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

      {/* Bagian I: Identitas Pendaftaran & QR Code */}
      <div style={{ marginBottom: '20px' }}>
        <h4 style={sectionTitleStyle}>I. Identitas &amp; Bukti Pendaftaran</h4>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '20px',
            alignItems: 'center',
            background: '#F8FAFC',
            border: '1px solid #DBEAFE',
            borderRadius: '10px',
            padding: '16px',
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
      </div>

      {/* Bagian II: Surat Keterangan Penerimaan */}
      <div style={{ marginBottom: '20px' }}>
        <h4 style={sectionTitleStyle}>II. Surat Keterangan Penerimaan</h4>
        <p
          style={{
            margin: 0,
            padding: '12px 14px',
            border: '1px solid #E2E8F0',
            borderRadius: '8px',
            background: '#FFFFFF',
            fontSize: '0.85rem',
            lineHeight: 1.65,
            color: '#334155',
          }}
        >
          Berdasarkan data pendaftaran yang telah masuk ke sistem kami, calon peserta didik atas nama{' '}
          <strong>{record.name}</strong> ({record.regNumber}) asal sekolah{' '}
          <strong>{record.schoolOrigin}</strong> —{' '}
          {ppdbMeta?.ppdbAcceptanceNote ||
            'dinyatakan telah terdaftar sebagai Calon Peserta Didik Baru SMK Muhammadiyah 04 Bangsri. Harap segera melakukan daftar ulang ke Sekretariat PPDB Sekolah dengan membawa kelengkapan berkas pada tabel di bawah ini.'}
        </p>
      </div>

      {/* Bagian III: Checklist Kelengkapan Berkas (Tabel Admin) */}
      <div style={{ marginBottom: '20px' }}>
        <h4 style={sectionTitleStyle}>III. Checklist Kelengkapan Berkas (Verifikasi Loket)</h4>
        <p style={{ margin: '0 0 8px', fontSize: '0.79rem', color: '#475569' }}>
          Bawa berkas fisik berikut saat verifikasi ke sekolah. Kolom centang diisi oleh panitia/admin saat berkas diterima:
        </p>
        <div style={{ overflowX: 'auto', border: '1px solid #CBD5E1', borderRadius: '8px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: '#EFF6FF', borderBottom: '1px solid #BFDBFE', textAlign: 'left' }}>
                <th style={{ padding: '8px 8px', color: '#1E40AF', fontWeight: 700, width: '36px', textAlign: 'center', borderRight: '1px solid #DBEAFE' }}>
                  No
                </th>
                <th style={{ padding: '8px 10px', color: '#1E40AF', fontWeight: 700, borderRight: '1px solid #DBEAFE' }}>
                  Berkas Persyaratan
                </th>
                <th style={{ padding: '8px 8px', color: '#1E40AF', fontWeight: 700, width: '74px', textAlign: 'center', borderRight: '1px solid #DBEAFE' }}>
                  Sifat
                </th>
                <th style={{ padding: '8px 8px', color: '#1E40AF', fontWeight: 700, width: '72px', textAlign: 'center', borderRight: '1px solid #DBEAFE' }}>
                  Cek Ada
                </th>
                <th style={{ padding: '8px 10px', color: '#1E40AF', fontWeight: 700, width: '150px' }}>
                  Keterangan / Paraf
                </th>
              </tr>
            </thead>
            <tbody>
              {checklistRows.map((item, idx) => (
                <tr
                  key={item.key}
                  style={{
                    borderBottom: idx === checklistRows.length - 1 ? 'none' : '1px solid #E2E8F0',
                    background: idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF',
                  }}
                >
                  <td
                    style={{
                      padding: '8px 8px',
                      textAlign: 'center',
                      color: '#64748B',
                      fontVariantNumeric: 'tabular-nums',
                      borderRight: '1px solid #E2E8F0',
                    }}
                  >
                    {idx + 1}
                  </td>
                  <td
                    style={{
                      padding: '8px 10px',
                      color: '#0F172A',
                      fontWeight: 500,
                      lineHeight: 1.4,
                      borderRight: '1px solid #E2E8F0',
                    }}
                  >
                    {item.label}
                  </td>
                  <td
                    style={{
                      padding: '8px 6px',
                      textAlign: 'center',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      color: item.optional ? '#64748B' : '#0F254A',
                      borderRight: '1px solid #E2E8F0',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.optional ? 'Opsional' : 'Wajib'}
                  </td>
                  <td
                    style={{
                      padding: '8px 6px',
                      textAlign: 'center',
                      borderRight: '1px solid #E2E8F0',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-block',
                        width: '16px',
                        height: '16px',
                        border: '1.6px solid #334155',
                        borderRadius: '3px',
                        background: '#FFFFFF',
                        verticalAlign: 'middle',
                      }}
                    />
                  </td>
                  <td style={{ padding: '8px 10px', color: '#94A3B8', fontSize: '0.74rem' }} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div
          style={{
            marginTop: '7px',
            fontSize: '0.76rem',
            color: '#475569',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <span>Tanggal Verifikasi: ____ / ____ / 20____</span>
          <span>Nama / Paraf Petugas: ________________________</span>
        </div>
      </div>

      {/* Bagian IV: Rincian Pembiayaan Jurusan */}
      <div>
        <h4 style={sectionTitleStyle}>
          IV. Rincian Pembiayaan Program Keahlian ({feeBreakdown?.majorCode || record.majorChoice}
          {feeBreakdown?.majorName ? ` — ${feeBreakdown.majorName}` : ''})
        </h4>

        <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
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
