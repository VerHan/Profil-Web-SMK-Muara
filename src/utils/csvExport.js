/* ============================================================
   csvExport.js — Safe RFC-4180 CSV Exporter (Excel-Compatible)
   Replaces vulnerable xlsx dependency and neutralizes spreadsheet
   formula injection on untrusted user-supplied text cells.
   ============================================================ */

const FORMULA_PREFIX_REGEX = /^[\s]*[=+\-@\t\r]/;

export function sanitizeSpreadsheetCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  const str = String(value).replace(/\r\n|\r|\n/g, ' ');
  if (str === '-') return '-';
  if (FORMULA_PREFIX_REGEX.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCsvField(value) {
  const safe = sanitizeSpreadsheetCell(value);
  if (safe.includes('"') || safe.includes(',') || safe.includes(';')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildSafeCsvContent(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.map(escapeCsvField).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvField(row[h])).join(','));
  }
  // UTF-8 BOM ensures Excel opens Indonesian characters cleanly
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function downloadSafeCsv(rows, filename) {
  const csv = buildSafeCsvContent(rows);
  if (!csv) return false;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}
