/* ============================================================
   verifierExcelExport.js — Excel (.xlsx) Exporter with Scans
   Builds a formatted Excel workbook using ExcelJS (dynamically
   imported on click) with pinned Name/Reg columns, AutoFilter,
   currency formats, Drive link hyperlinks, optional NIK/NISN
   text-formatted cells (@), and embedded per-row scan images.
   ============================================================ */

import {
  computePaymentSummary,
  getPaymentStatusLabel,
  isValidSafeScanRef,
} from './verifierLogic';
import { sanitizeSpreadsheetCell } from './csvExport';

export const EXCEL_SCAN_COLUMNS = [
  { key: 'ijazahSkl', header: 'Scan Ijazah / SKL' },
  { key: 'kk', header: 'Scan KK' },
  { key: 'akte', header: 'Scan Akta' },
  { key: 'ktpOrtu', header: 'Scan KTP Wali' },
  { key: 'kip', header: 'Scan KIP' },
];

const SAFE_DATA_IMG_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_EMBED_PX = 720;
const JPEG_QUALITY = 0.78;

// Cell box sizing for embedded thumbnails (px approximations in Excel)
const SCAN_COL_WIDTH_CHARS = 24;
const SCAN_COL_PX = Math.round(SCAN_COL_WIDTH_CHARS * 7.2); // ~173 px
const IMAGE_ROW_HEIGHT_PT = 96;
const IMAGE_ROW_PX = Math.round((IMAGE_ROW_HEIGHT_PT * 96) / 72); // 128 px
const THUMB_MAX_W = 152;
const THUMB_MAX_H = 110;

function fitImageInBox(srcW, srcH, maxW, maxH) {
  const safeW = Math.max(1, Number(srcW) || 1);
  const safeH = Math.max(1, Number(srcH) || 1);
  const ratio = Math.min(maxW / safeW, maxH / safeH, 1);
  const w = Math.max(12, Math.round(safeW * ratio));
  const h = Math.max(12, Math.round(safeH * ratio));
  return { width: w, height: h };
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal membaca gambar scan.'));
    img.src = src;
  });
}

async function prepareScanImageForExcel(dataUrl) {
  const clean = String(dataUrl || '').trim();
  if (!clean || !SAFE_DATA_IMG_RE.test(clean)) return null;

  try {
    const img = await loadImageElement(clean);
    const natW = img.naturalWidth || 1;
    const natH = img.naturalHeight || 1;
    const scale = Math.min(1, MAX_EMBED_PX / Math.max(natW, natH));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // White background so transparent PNG scans remain crisp in Excel
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const base64 = outDataUrl.split(',')[1] || '';
    if (!base64) return null;

    return {
      base64,
      extension: 'jpeg',
      width: targetW,
      height: targetH,
    };
  } catch {
    return null;
  }
}

async function fetchStudentDetailsInBatches(
  records,
  fetchDocsFn,
  fetchIdentityFn,
  includeSensitiveIds,
  onProgress,
  concurrency = 4
) {
  const docMapsByReg = new Map();
  const identityByReg = new Map();
  const total = records.length;
  let done = 0;
  let failedCount = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < total) {
      const idx = cursor;
      cursor += 1;
      const rec = records[idx];
      try {
        const [docMap, identity] = await Promise.all([
          fetchDocsFn(rec.regNumber),
          includeSensitiveIds && fetchIdentityFn
            ? fetchIdentityFn(rec.regNumber)
            : Promise.resolve(null),
        ]);
        docMapsByReg.set(rec.regNumber, docMap || {});
        if (identity) {
          identityByReg.set(rec.regNumber, identity);
        }
      } catch {
        failedCount += 1;
        docMapsByReg.set(rec.regNumber, {});
      } finally {
        done += 1;
        if (onProgress) {
          onProgress({
            stage: 'fetch',
            done,
            total,
            label: `Mengambil data & berkas scan (${done}/${total} siswa)...`,
          });
        }
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, total) }, () => worker());
  await Promise.all(workers);

  return { docMapsByReg, identityByReg, failedCount };
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates and downloads an Excel (.xlsx) file containing all filtered
 * verification records along with embedded scan images per student row.
 */
export async function exportVerifierExcelWithScans(
  records,
  fetchDocsFn,
  onProgress,
  { fetchIdentityFn = null, includeSensitiveIds = true } = {}
) {
  const list = Array.isArray(records) ? records : [];
  if (list.length === 0) {
    throw new Error('Tidak ada data siswa untuk diekspor.');
  }

  if (onProgress) {
    onProgress({ stage: 'init', done: 0, total: list.length, label: 'Menyiapkan modul Excel...' });
  }

  const [excelModule, { docMapsByReg, identityByReg, failedCount }] = await Promise.all([
    import('exceljs'),
    fetchStudentDetailsInBatches(
      list,
      fetchDocsFn,
      fetchIdentityFn,
      includeSensitiveIds,
      onProgress,
      4
    ),
  ]);
  const ExcelJS = excelModule?.default?.Workbook ? excelModule.default : excelModule;
  if (!ExcelJS?.Workbook) {
    throw new Error('Modul Excel gagal dimuat. Coba muat ulang halaman.');
  }

  if (onProgress) {
    onProgress({
      stage: 'build',
      done: list.length,
      total: list.length,
      label: 'Menyusun tabel & gambar scan...',
    });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Verifikasi PPDB SMK Muhammadiyah 04 Bangsri';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Rekap PPDB', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 1 }],
  });

  const columns = [
    { header: 'No.', key: 'no', width: 6 },
    { header: 'No. Daftar', key: 'regNumber', width: 18 },
    { header: 'Nama Siswa', key: 'name', width: 28 },
    { header: 'Jurusan', key: 'majorChoice', width: 9 },
    { header: 'Asal Sekolah', key: 'schoolOrigin', width: 24 },
    { header: 'Status Berkas', key: 'completenessLabel', width: 15 },
    { header: 'Kekurangan', key: 'missingLabel', width: 26 },
    { header: 'Ijazah', key: 'chkIjazah', width: 8 },
    { header: 'KK', key: 'chkKk', width: 7 },
    { header: 'Akta', key: 'chkAkte', width: 7 },
    { header: 'KTP Wali', key: 'chkKtp', width: 9 },
    { header: 'KIP', key: 'chkKip', width: 7 },
    { header: 'NISN', key: 'nisnCol', width: includeSensitiveIds ? 15 : 8 },
    { header: 'NIK', key: 'nikCol', width: includeSensitiveIds ? 20 : 8 },
    { header: 'Setoran (Rp)', key: 'paidTotal', width: 15 },
    { header: 'Total Biaya (Rp)', key: 'feeTotal', width: 16 },
    { header: 'Sisa (Rp)', key: 'remaining', width: 14 },
    { header: 'Status Bayar', key: 'paymentStatus', width: 13 },
    { header: 'WA Siswa', key: 'phoneStudent', width: 16 },
    { header: 'WA Ortu', key: 'phoneParent', width: 16 },
    { header: 'Lokasi Map', key: 'mapLocation', width: 14 },
    { header: 'Catatan', key: 'notes', width: 24 },
    ...EXCEL_SCAN_COLUMNS.map((s) => ({
      header: s.header,
      key: `scan_${s.key}`,
      width: SCAN_COL_WIDTH_CHARS,
    })),
  ];

  sheet.columns = columns;

  const thinBorder = {
    top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  };

  // Style Header Row
  const headerRow = sheet.getRow(1);
  headerRow.height = 30;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F254A' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = thinBorder;
  });

  // Enable AutoFilter across all columns
  const lastColLetter = sheet.getColumn(columns.length).letter;
  sheet.autoFilter = `A1:${lastColLetter}1`;

  const firstScanColIdx1 = columns.length - EXCEL_SCAN_COLUMNS.length + 1;
  let embeddedImageCount = 0;
  let driveLinkCount = 0;

  for (let i = 0; i < list.length; i += 1) {
    const rec = list[i];
    const pay = computePaymentSummary(rec.feeTotal, rec.paidTotal);
    const docs = docMapsByReg.get(rec.regNumber) || {};
    const identity = identityByReg.get(rec.regNumber) || {};
    const rawNisn = String(identity.nisn || '').trim();
    const rawNik = String(identity.nik || '').trim();

    const mark = (flag) => (flag ? '✓' : '—');
    const rowData = {
      no: i + 1,
      regNumber: sanitizeSpreadsheetCell(rec.regNumber || '-'),
      name: sanitizeSpreadsheetCell(rec.name || '-'),
      majorChoice: sanitizeSpreadsheetCell(rec.majorChoice || '-'),
      schoolOrigin: sanitizeSpreadsheetCell(rec.schoolOrigin || '-'),
      completenessLabel: rec.completenessStatus === 'lengkap' ? 'Lengkap' : 'Belum Lengkap',
      missingLabel:
        Array.isArray(rec.missingItems) && rec.missingItems.length > 0
          ? sanitizeSpreadsheetCell(rec.missingItems.join(', '))
          : '-',
      chkIjazah: mark(rec.checklist?.ijazahSkl === 'ada'),
      chkKk: mark(rec.checklist?.kk === 'ada'),
      chkAkte: mark(rec.checklist?.akte === 'ada'),
      chkKtp: mark(rec.checklist?.ktpOrtu === 'ada'),
      chkKip: mark(rec.checklist?.kip === 'ada'),
      nisnCol: includeSensitiveIds ? (rawNisn || '—') : mark(Boolean(rec.hasNisn)),
      nikCol: includeSensitiveIds ? (rawNik || '—') : mark(Boolean(rec.hasNik)),
      paidTotal: pay.paidTotal,
      feeTotal: pay.feeTotal,
      remaining: pay.remaining,
      paymentStatus: getPaymentStatusLabel(pay.status),
      phoneStudent: sanitizeSpreadsheetCell(rec.phoneStudent || '-'),
      phoneParent: sanitizeSpreadsheetCell(rec.phoneParent || '-'),
      mapLocation: sanitizeSpreadsheetCell(rec.mapLocation || '-'),
      notes: sanitizeSpreadsheetCell(rec.notes || ''),
    };

    const row = sheet.addRow(rowData);
    const rowNumber = row.number;
    const isEven = i % 2 === 1;
    const rowBg = isEven ? 'FFF8FAFC' : 'FFFFFFFF';

    row.eachCell({ includeEmpty: true }, (cell, colNum) => {
      cell.border = thinBorder;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

      if (colNum === 1 || colNum === 4 || (colNum >= 8 && colNum <= 14) || colNum === 18) {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      }
      if (colNum === 3) {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      }
      if (colNum === 6) {
        const isDone = rec.completenessStatus === 'lengkap';
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: isDone ? 'FF15803D' : 'FFB45309' },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      }
      if (colNum >= 8 && colNum <= 12) {
        const isCheck = cell.value === '✓';
        cell.font = {
          name: 'Calibri',
          size: 11,
          bold: isCheck,
          color: { argb: isCheck ? 'FF15803D' : 'FF94A3B8' },
        };
      }
      if (colNum === 13 || colNum === 14) {
        if (includeSensitiveIds) {
          // Force text format so Excel never converts 16-digit NIK to scientific notation
          cell.numFmt = '@';
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          cell.font = {
            name: 'Calibri',
            size: 10,
            color: { argb: cell.value === '—' ? 'FF94A3B8' : 'FF0F172A' },
          };
        } else {
          const isCheck = cell.value === '✓';
          cell.font = {
            name: 'Calibri',
            size: 11,
            bold: isCheck,
            color: { argb: isCheck ? 'FF15803D' : 'FF94A3B8' },
          };
        }
      }
      if (colNum >= 15 && colNum <= 17) {
        cell.numFmt = '#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        if (colNum === 15 && pay.paidTotal > 0) {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF15803D' } };
        }
      }
      if (colNum === 19 || colNum === 20) {
        cell.numFmt = '@';
      }
    });

    let rowHasImage = false;
    for (let s = 0; s < EXCEL_SCAN_COLUMNS.length; s += 1) {
      const scanMeta = EXCEL_SCAN_COLUMNS[s];
      const colNum = firstScanColIdx1 + s;
      const cell = row.getCell(colNum);
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      const docEntry = docs[scanMeta.key] || {};
      const scanDataUrl = String(docEntry.scanDataUrl || '').trim();
      const rawRef = String(docEntry.scanRef || '').trim();
      const safeRef = rawRef && isValidSafeScanRef(rawRef) ? rawRef : '';

      if (scanDataUrl) {
        const prepared = await prepareScanImageForExcel(scanDataUrl);
        if (prepared) {
          rowHasImage = true;
          embeddedImageCount += 1;
          const imgId = workbook.addImage({
            base64: prepared.base64,
            extension: prepared.extension,
          });
          const fit = fitImageInBox(prepared.width, prepared.height, THUMB_MAX_W, THUMB_MAX_H);
          const colOffset = Math.max(0.03, (SCAN_COL_PX - fit.width) / (2 * SCAN_COL_PX));
          const rowOffset = Math.max(0.04, (IMAGE_ROW_PX - fit.height) / (2 * IMAGE_ROW_PX));

          sheet.addImage(imgId, {
            tl: { col: colNum - 1 + colOffset, row: rowNumber - 1 + rowOffset },
            ext: { width: fit.width, height: fit.height },
            editAs: 'oneCell',
          });

          if (safeRef) {
            cell.note = `Link Drive: ${safeRef}`;
          }
          continue;
        }
      }

      if (safeRef) {
        driveLinkCount += 1;
        cell.value = { text: 'Buka Link Drive', hyperlink: safeRef };
        cell.font = {
          name: 'Calibri',
          size: 10,
          color: { argb: 'FF1D4ED8' },
          underline: true,
        };
      } else {
        cell.value = '—';
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF94A3B8' } };
      }
    }

    row.height = rowHasImage ? IMAGE_ROW_HEIGHT_PT : 24;
  }

  if (onProgress) {
    onProgress({
      stage: 'save',
      done: list.length,
      total: list.length,
      label: 'Membuat file Excel (.xlsx)...',
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const today = new Date().toISOString().slice(0, 10);
  const filename = `rekap-verifikasi-ppdb-scan-${today}.xlsx`;
  triggerBlobDownload(blob, filename);

  return {
    filename,
    studentCount: list.length,
    embeddedImageCount,
    driveLinkCount,
    failedCount,
    includeSensitiveIds,
  };
}
