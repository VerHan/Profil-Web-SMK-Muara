/* ============================================================
   ppdbPacketPdf.js — 100% Client-Side Official PPDB PDF & QR
   Generator (0% Server CPU Load). Generates a real A4 .pdf file
   containing: (1) Bukti Pendaftaran & QR, (2) Surat Penerimaan
   & Syarat Daftar Ulang, (3) Rincian Pembiayaan Jurusan.
   ============================================================ */

import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { SCHOOL_INFO } from '../config/constants';
import { buildPpdbChecklistRows } from './verifierLogic';

const SCHOOL_LOGO_URL = '/assets/aistudio/Cara_Presentasi_cd09584d.png';

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return `Rp ${num.toLocaleString('id-ID')}`;
}

export function formatIndonesianDate(isoString) {
  try {
    const d = isoString ? new Date(isoString) : new Date();
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }).format(d);
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

export function buildPpdbQrUrl(packetToken) {
  if (!packetToken || typeof window === 'undefined') return '';
  return `${window.location.origin}/ppdb/berkas?token=${encodeURIComponent(packetToken)}`;
}

export function buildPpdbQrPayload(record, packetToken) {
  if (packetToken) {
    const url = buildPpdbQrUrl(packetToken);
    if (url) return url;
  }
  return `PPDB ${SCHOOL_INFO.shortName || 'SMK MU4RA'} | ${record?.regNumber || '-'} | ${record?.name || '-'} | ${record?.majorChoice || '-'}`;
}

export function buildWhatsappReminderUrl({ record, ppdbMeta, feeBreakdown }) {
  const totalText = feeBreakdown ? formatRupiah(feeBreakdown.totalAmount) : '-';
  const lines = [
    `Catatan Pendaftaran PPDB ${SCHOOL_INFO.name} (${ppdbMeta?.ppdbYear || '2026/2027'})`,
    `--------------------------------`,
    `No. Pendaftaran : ${record?.regNumber || '-'}`,
    `Nama Siswa      : ${record?.name || '-'}`,
    `Jurusan         : ${record?.majorChoice || '-'}${record?.majorName ? ` (${record.majorName})` : ''}`,
    `Jalur           : ${record?.track || 'Reguler'}`,
    `Asal Sekolah    : ${record?.schoolOrigin || '-'}`,
    `Estimasi Biaya  : ${totalText}`,
    `--------------------------------`,
    `Simpan pesan ini sebagai pengingat saat daftar ulang di sekolah.`,
  ];
  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildCommitteeWhatsappUrl(phoneRaw, presetText = '') {
  const digits = String(phoneRaw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const query = presetText ? `?text=${encodeURIComponent(presetText)}` : '';
  return `https://wa.me/${intl}${query}`;
}

export async function generatePpdbQrDataUrl(text) {
  try {
    return await QRCode.toDataURL(String(text || 'PPDB'), {
      width: 220,
      margin: 1,
      color: {
        dark: '#0F254A',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    });
  } catch {
    return null;
  }
}

function loadImageAsDataUrl(src) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 120;
        canvas.height = img.naturalHeight || 120;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function sanitizeFileSlug(text) {
  return String(text || 'Siswa')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'Siswa';
}

/**
 * Generates and triggers browser download of an official A4 PPDB PDF packet.
 * Runs 100% in the browser (0 server CPU load).
 */
export async function downloadPpdbPacketPdf({
  record,
  feeBreakdown,
  ppdbMeta,
  packetToken = null,
  isCopy = false,
}) {
  if (!record) return false;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;

  const [logoDataUrl, qrDataUrl] = await Promise.all([
    loadImageAsDataUrl(SCHOOL_LOGO_URL),
    generatePpdbQrDataUrl(buildPpdbQrPayload(record, packetToken)),
  ]);

  let y = 14;

  // --- KOP SURAT RESMI ---
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'JPEG', marginX, y, 16, 16);
    } catch {
      /* ignore image error */
    }
  }

  const headerTextX = logoDataUrl ? marginX + 20 : marginX;
  doc.setTextColor(15, 37, 74); // Navy #0F254A
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(SCHOOL_INFO.name.toUpperCase(), headerTextX, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `NPSN: ${SCHOOL_INFO.npsn || '20360584'}  |  ${SCHOOL_INFO.address}`,
    headerTextX,
    y + 10.5
  );
  doc.text(
    `Telp: ${SCHOOL_INFO.phone}  |  WA Panitia: ${ppdbMeta?.ppdbContactWhatsapp || SCHOOL_INFO.phone}`,
    headerTextX,
    y + 14.8
  );

  if (isCopy) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(29, 78, 216);
    doc.text('SALINAN PANITIA', pageWidth - marginX, y + 5, { align: 'right' });
  }

  y += 17;
  doc.setDrawColor(29, 78, 216);
  doc.setLineWidth(0.7);
  doc.line(marginX, y, pageWidth - marginX, y);
  doc.setDrawColor(219, 234, 254);
  doc.setLineWidth(0.3);
  doc.line(marginX, y + 1.0, pageWidth - marginX, y + 1.0);

  y += 5.5;

  // --- JUDUL DOKUMEN ---
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.8);
  doc.text(
    `BUKTI PENDAFTARAN & SURAT PENERIMAAN PPDB ${ppdbMeta?.ppdbYear || '2026/2027'}`,
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  y += 6;

  const parentSummaryParts = [
    record.fatherName ? `Ayah: ${record.fatherName}` : '',
    record.motherName ? `Ibu: ${record.motherName}` : '',
  ].filter(Boolean);
  const parentSummary =
    parentSummaryParts.length > 0
      ? `${parentSummaryParts.join(' / ')}${record.guardianJob ? ` (${record.guardianJob})` : ''}`
      : record.guardianJob || '';

  const achievementSummary =
    record.track === 'Prestasi' && (record.achievementTitle || record.achievementLevel)
      ? `${record.achievementLevel ? `[${record.achievementLevel}] ` : ''}${record.achievementTitle || '-'}`
      : '';

  const metaRows = [
    ['Nama Lengkap', record.name || '-'],
    ['Program Keahlian', `${record.majorChoice || '-'}${record.majorName ? ` — ${record.majorName}` : ''}`],
    ['Jalur / Sumber', `${record.track || 'Reguler'} (${record.source || 'Online'})`],
    ['Asal Sekolah', record.schoolOrigin || '-'],
    ...(parentSummary ? [['Orang Tua / Wali', parentSummary]] : []),
    ...(achievementSummary ? [['Prestasi', achievementSummary]] : []),
    ['No. WA Siswa / Ortu', `${record.phoneStudent || '-'} / ${record.phoneParent || '-'}`],
    ['Tanggal Daftar', formatIndonesianDate(record.timestamp)],
  ];

  y += 3.5;

  const drawSectionBanner = (titleText) => {
    if (y > 265) {
      doc.addPage();
      y = 14;
    }
    doc.setFillColor(241, 245, 249);
    doc.rect(marginX, y, contentWidth, 5.8, 'F');
    doc.setFillColor(15, 37, 74);
    doc.rect(marginX, y, 1.4, 5.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 37, 74);
    doc.text(titleText, marginX + 3.8, y + 4.1);
    y += 7.5;
  };

  // --- BAGIAN I: IDENTITAS & BUKTI PENDAFTARAN ---
  drawSectionBanner('I. IDENTITAS & BUKTI PENDAFTARAN');

  const cardTop = y - 0.8;
  const cardHeight = Math.max(40, 17 + metaRows.length * 3.85 + 2);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(219, 234, 254);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, cardTop, contentWidth, cardHeight, 2, 2, 'FD');

  const qrSize = 27;
  const qrX = pageWidth - marginX - qrSize - 5;
  const qrY = cardTop + Math.max(4, (cardHeight - qrSize - 5) / 2);
  if (qrDataUrl) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(qrX - 1.5, qrY - 1.5, qrSize + 3, qrSize + 3, 1.5, 1.5, 'F');
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    } catch {
      /* ignore */
    }
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('QR Verifikasi PPDB', qrX + qrSize / 2, qrY + qrSize + 4.2, { align: 'center' });

  const infoX = marginX + 5;
  const labelW = 34;
  const valueMaxW = contentWidth - qrSize - labelW - 15;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(29, 78, 216);
  doc.text('NOMOR PENDAFTARAN', infoX, cardTop + 5.2);
  doc.setFontSize(11.6);
  doc.setTextColor(15, 37, 74);
  doc.text(String(record.regNumber || '-'), infoX, cardTop + 10.2);

  let rowY = cardTop + 15.2;
  doc.setFontSize(7.8);
  for (const [label, val] of metaRows) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(label, infoX, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    const valLines = doc.splitTextToSize(`: ${String(val || '-')}`, valueMaxW);
    doc.text(valLines[0] || ':', infoX + labelW, rowY);
    rowY += 3.85;
  }

  y = cardTop + cardHeight + 4;

  // --- BAGIAN II: SURAT KETERANGAN PENERIMAAN ---
  drawSectionBanner('II. SURAT KETERANGAN PENERIMAAN');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.9);
  doc.setTextColor(51, 65, 85);
  const acceptanceBody =
    ppdbMeta?.ppdbAcceptanceNote ||
    'Dinyatakan telah terdaftar sebagai Calon Peserta Didik Baru SMK Muhammadiyah 04 Bangsri. Harap segera melakukan daftar ulang ke Sekretariat PPDB Sekolah dengan membawa kelengkapan berkas pada tabel di bawah ini.';
  const accLines = doc.splitTextToSize(
    `Berdasarkan formulir pendaftaran yang telah diterima, calon peserta didik atas nama ${record.name || '-'} (${record.regNumber || '-'}) dari ${record.schoolOrigin || '-'} — ${acceptanceBody}`,
    contentWidth - 6
  );
  const accBoxH = accLines.length * 3.55 + 4;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(255, 255, 255);
  doc.rect(marginX, y - 0.8, contentWidth, accBoxH, 'FD');
  doc.text(accLines, marginX + 3, y + 2.8);
  y += accBoxH + 3.2;

  // --- BAGIAN III: TABEL CHECKLIST KELENGKAPAN BERKAS (VERIFIKASI LOKET) ---
  drawSectionBanner('III. CHECKLIST KELENGKAPAN BERKAS (VERIFIKASI LOKET)');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(71, 85, 105);
  doc.text('Bawa berkas fisik berikut saat verifikasi ke sekolah. Kolom Cek Ada diisi panitia/admin:', marginX, y);
  y += 3;

  const checklistRows = buildPpdbChecklistRows(ppdbMeta?.ppdbRequirements);
  const colNoW = 9;
  const colStatusW = 19;
  const colCheckW = 16;
  const colNoteW = 36;
  const colNameW = contentWidth - colNoW - colStatusW - colCheckW - colNoteW;

  const xNo = marginX;
  const xName = xNo + colNoW;
  const xStatus = xName + colNameW;
  const xCheck = xStatus + colStatusW;
  const xNote = xCheck + colCheckW;

  // Checklist Table Header
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.setLineWidth(0.25);
  doc.rect(marginX, y, contentWidth, 6.4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 64, 175);
  doc.text('No', xNo + colNoW / 2, y + 4.0, { align: 'center' });
  doc.text('Berkas Persyaratan', xName + 2.5, y + 4.0);
  doc.text('Sifat', xStatus + colStatusW / 2, y + 4.0, { align: 'center' });
  doc.text('Cek Ada', xCheck + colCheckW / 2, y + 4.0, { align: 'center' });
  doc.text('Keterangan / Paraf', xNote + 2.5, y + 4.0);
  y += 5.8;

  checklistRows.forEach((item, idx) => {
    const labelLines = doc.splitTextToSize(String(item.label || '-'), colNameW - 5);
    const rowH = Math.max(5.8, labelLines.length * 3.2 + 2.6);
    if (y + rowH > 272) {
      doc.addPage();
      y = 14;
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y, contentWidth, rowH, 'F');
    }
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.rect(xNo, y, colNoW, rowH);
    doc.rect(xName, y, colNameW, rowH);
    doc.rect(xStatus, y, colStatusW, rowH);
    doc.rect(xCheck, y, colCheckW, rowH);
    doc.rect(xNote, y, colNoteW, rowH);

    const midY = y + rowH / 2 + 0.9;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(String(idx + 1), xNo + colNoW / 2, midY, { align: 'center' });

    doc.setTextColor(15, 23, 42);
    doc.text(labelLines, xName + 2.5, y + 3.6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(item.optional ? 100 : 15, item.optional ? 116 : 37, item.optional ? 139 : 74);
    doc.text(item.optional ? 'Opsional' : 'Wajib', xStatus + colStatusW / 2, midY, { align: 'center' });

    // Draw crisp printable checkbox square for desk admin
    const boxSize = 3.6;
    doc.setDrawColor(51, 65, 85);
    doc.setLineWidth(0.32);
    doc.rect(xCheck + (colCheckW - boxSize) / 2, y + (rowH - boxSize) / 2, boxSize, boxSize);

    y += rowH;
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(71, 85, 105);
  doc.text('Tanggal Verifikasi: ____ / ____ / 20____      |      Nama / Paraf Petugas: ___________________________', marginX, y + 3.8);
  y += 7.5;

  // --- BAGIAN IV: RINCIAN PEMBIAYAAN JURUSAN ---
  const majorLabel = feeBreakdown
    ? `${feeBreakdown.majorCode} — ${feeBreakdown.majorName}`
    : `${record.majorChoice || '-'}`;
  drawSectionBanner(`IV. RINCIAN PEMBIAYAAN PROGRAM KEAHLIAN (${majorLabel})`);
  y -= 1;

  // Table header
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(219, 234, 254);
  doc.rect(marginX, y, contentWidth, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(30, 64, 175);
  doc.text('No', marginX + 3, y + 4.1);
  doc.text('Komponen Pembiayaan', marginX + 12, y + 4.1);
  doc.text('Keterangan', marginX + 104, y + 4.1);
  doc.text('Nominal', pageWidth - marginX - 3, y + 4.1, { align: 'right' });
  y += 6;

  const feeItems = Array.isArray(feeBreakdown?.items) ? feeBreakdown.items : [];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.9);
  feeItems.forEach((item, idx) => {
    if (y > 265) {
      doc.addPage();
      y = 16;
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y + 5.6, pageWidth - marginX, y + 5.6);
    doc.setTextColor(71, 85, 105);
    doc.text(String(idx + 1), marginX + 3, y + 3.9);
    doc.setTextColor(15, 23, 42);
    doc.text(String(item.label || '-').slice(0, 52), marginX + 12, y + 3.9);
    doc.setTextColor(100, 116, 139);
    doc.text(String(item.note || '-').slice(0, 26), marginX + 104, y + 3.9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(formatRupiah(item.amount), pageWidth - marginX - 3, y + 3.9, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 5.6;
  });

  // Total row
  const totalAmount = feeBreakdown?.totalAmount ?? feeItems.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(29, 78, 216);
  doc.rect(marginX, y, contentWidth, 6.8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(15, 37, 74);
  doc.text('TOTAL ESTIMASI PEMBIAYAAN', marginX + 12, y + 4.6);
  doc.setTextColor(29, 78, 216);
  doc.text(formatRupiah(totalAmount), pageWidth - marginX - 3, y + 4.6, { align: 'right' });
  y += 9.5;

  if (feeBreakdown?.paymentNote) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const noteLines = doc.splitTextToSize(`Catatan: ${feeBreakdown.paymentNote}`, contentWidth);
    doc.text(noteLines, marginX, y);
    y += noteLines.length * 3.4 + 3;
  }

  // --- BLOK TANDA TANGAN ---
  if (y > 260) {
    doc.addPage();
    y = 20;
  }
  const signY = Math.max(y + 2, 254);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Bangsri, ${formatIndonesianDate(record.timestamp)}`, pageWidth - marginX - 52, signY);
  doc.text('Panitia PPDB', pageWidth - marginX - 52, signY + 4.0);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(SCHOOL_INFO.name, pageWidth - marginX - 52, signY + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Dokumen ini diterbitkan secara elektronik oleh sistem PPDB SMK Muhammadiyah 04 Bangsri.',
    marginX,
    287
  );

  const fileName = `Bukti_PPDB_${String(record.regNumber || 'SMK').replace(/[^a-zA-Z0-9_-]/g, '')}_${sanitizeFileSlug(record.name)}.pdf`;
  doc.save(fileName);
  return true;
}
