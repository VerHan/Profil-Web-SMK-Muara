/* ============================================================
   verifierLogic.js — Pure Logic & Validation for Verifikator PPDB
   Framework-free helpers for NIK/KK/NISN validation, masking,
   document completeness calculation, payment status math,
   and safe search/filtering. Covered by unit tests.
   ============================================================ */

export const CHECKLIST_ITEMS = [
  { key: 'ijazahSkl', label: 'Ijazah / SKL', shortLabel: 'Ijazah/SKL' },
  { key: 'kk', label: 'Kartu Keluarga (KK)', shortLabel: 'Berkas KK' },
  { key: 'ktpOrtu', label: 'KTP Orang Tua / Wali', shortLabel: 'KTP Ortu' },
  { key: 'formulirFisik', label: 'Formulir Fisik', shortLabel: 'Formulir' },
  { key: 'akte', label: 'Akte Kelahiran', shortLabel: 'Akte' },
  { key: 'pasFoto', label: 'Pas Foto 3×4', shortLabel: 'Pas Foto' },
  { key: 'kip', label: 'Kartu / Buku KIP (Bila Punya)', shortLabel: 'KIP', optional: true },
];

export const VALID_CHECKLIST_KEYS = CHECKLIST_ITEMS.map((item) => item.key);
export const VALID_DOC_STATUSES = ['belum', 'ada', 'revisi'];
export const VALID_PAYMENT_METHODS = ['tunai', 'transfer', 'qris'];

export const DEFAULT_CHECKLIST = {
  ijazahSkl: 'belum',
  kk: 'belum',
  ktpOrtu: 'belum',
  formulirFisik: 'belum',
  akte: 'belum',
  pasFoto: 'belum',
  kip: 'belum',
};

const PPDB_REQUIREMENT_DEFS = [
  {
    key: 'ijazahSkl',
    text: 'Fotokopi Ijazah / Surat Keterangan Lulus (SKL) SMP/MTs (2 lembar)',
    optional: false,
    match: (low) => low.includes('ijazah') || low.includes('skl') || low.includes('keterangan lulus'),
  },
  {
    key: 'kk',
    text: 'Fotokopi Kartu Keluarga (KK) (2 lembar)',
    optional: false,
    match: (low) => /\bkk\b/.test(low) || low.includes('kartu keluarga'),
  },
  {
    key: 'akte',
    text: 'Fotokopi Akta Kelahiran (2 lembar)',
    optional: false,
    match: (low) => low.includes('akta') || low.includes('akte'),
  },
  {
    key: 'ktpOrtu',
    text: 'Fotokopi KTP Orang Tua / Wali (2 lembar)',
    optional: false,
    match: (low) => /\bktp\b/.test(low),
  },
  {
    key: 'pasFoto',
    text: 'Pas foto berwarna ukuran 3×4 terbaru (4 lembar)',
    optional: false,
    match: (low) => low.includes('pas foto') || low.includes('3x4') || low.includes('3×4'),
  },
  {
    key: 'formulirFisik',
    text: 'Bukti pendaftaran ini (cetak/PDF) atau Formulir Fisik',
    optional: false,
    match: (low) => low.includes('bukti pendaftaran') || low.includes('formulir'),
  },
  {
    key: 'kip',
    text: 'Fotokopi Kartu / Buku KIP (Opsional — bila punya)',
    optional: true,
    match: (low) => /\bkip\b/.test(low),
  },
];

export const CANONICAL_PPDB_REQUIREMENTS = PPDB_REQUIREMENT_DEFS.map((item) => item.text);

/**
 * Normalizes Firestore config/ppdb requirements so student receipts, PDFs,
 * and public announcements always match the backend Verifikasi PPDB checklist.
 * Splits legacy merged KK+Akta lines into individual checkbox rows and appends
 * any missing backend requirement (e.g. KTP Ortu or optional KIP).
 */
export function buildPpdbChecklistRows(rawRequirements) {
  const input = Array.isArray(rawRequirements)
    ? rawRequirements.map((line) => String(line ?? '').trim()).filter(Boolean)
    : [];

  const rows = [];
  const coveredKeys = new Set();

  for (const line of input) {
    const low = line.toLowerCase();
    const matchedDefs = PPDB_REQUIREMENT_DEFS.filter((def) => def.match(low));

    // Legacy default merged KK and Akta on a single line -> split into separate checkboxes
    if (matchedDefs.length > 1) {
      for (const def of matchedDefs) {
        if (!coveredKeys.has(def.key)) {
          coveredKeys.add(def.key);
          rows.push({
            key: def.key,
            label: def.text,
            optional: def.optional,
          });
        }
      }
      continue;
    }

    if (matchedDefs.length === 1) {
      const def = matchedDefs[0];
      if (!coveredKeys.has(def.key)) {
        coveredKeys.add(def.key);
        const isOptional = def.optional || low.includes('opsional') || low.includes('bila punya');
        rows.push({
          key: def.key,
          label: line,
          optional: isOptional,
        });
      }
      continue;
    }

    // Preserve extra custom school requirements added by admin
    rows.push({
      key: `custom-${rows.length + 1}`,
      label: line,
      optional: low.includes('opsional') || low.includes('bila punya'),
    });
  }

  for (const def of PPDB_REQUIREMENT_DEFS) {
    if (!coveredKeys.has(def.key)) {
      coveredKeys.add(def.key);
      rows.push({
        key: def.key,
        label: def.text,
        optional: def.optional,
      });
    }
  }

  return rows.slice(0, 12);
}

export function createEmptyChecklist() {
  return { ...DEFAULT_CHECKLIST };
}

export function normalizeDigits(raw, maxLen = 16) {
  return String(raw ?? '')
    .replace(/[^\d]/g, '')
    .slice(0, maxLen);
}

export function validateNik(raw) {
  const clean = normalizeDigits(raw, 16);
  if (!clean) return { valid: true, value: '' };
  if (!/^\d{16}$/.test(clean)) {
    return { valid: false, value: clean, error: 'NIK harus terdiri dari tepat 16 digit angka (atau kosongkan dulu).' };
  }
  return { valid: true, value: clean };
}

export function validateNoKk(raw) {
  const clean = normalizeDigits(raw, 16);
  if (!clean) return { valid: true, value: '' };
  if (!/^\d{16}$/.test(clean)) {
    return { valid: false, value: clean, error: 'Nomor KK harus terdiri dari tepat 16 digit angka (atau kosongkan dulu).' };
  }
  return { valid: true, value: clean };
}

export function validateNisn(raw) {
  const clean = normalizeDigits(raw, 10);
  if (!clean) return { valid: true, value: '' };
  if (!/^\d{10}$/.test(clean)) {
    return { valid: false, value: clean, error: 'NISN harus terdiri dari tepat 10 digit angka (atau kosongkan dulu).' };
  }
  return { valid: true, value: clean };
}

/**
 * Masks sensitive numeric identifiers (NIK / No. KK / NISN) keeping only the
 * trailing digits visible in UI lists or read-only views.
 */
export function maskSensitiveDigits(value, visibleTail = 4) {
  const clean = String(value ?? '').replace(/\s+/g, '');
  if (!clean) return 'Belum diisi';
  if (clean.length <= visibleTail) return clean;
  return `${'•'.repeat(Math.max(4, clean.length - visibleTail))}${clean.slice(-visibleTail)}`;
}

/**
 * Deterministic checklist completeness calculation.
 * Returns status ('lengkap' | 'belum_lengkap'), compact missingItems array (<= 10),
 * and progress counters so staff instantly see what is missing without opening
 * the physical folder or querying private identity docs.
 */
export function computeCompleteness(checklist = {}, identityFlags = {}) {
  const missingItems = [];
  let doneCount = 0;
  const requiredItems = CHECKLIST_ITEMS.filter((item) => !item.optional);

  for (const item of requiredItems) {
    const status = checklist?.[item.key] || 'belum';
    if (status === 'ada') {
      doneCount += 1;
    } else if (status === 'revisi') {
      missingItems.push(`${item.shortLabel} (Revisi)`);
    } else {
      missingItems.push(item.shortLabel);
    }
  }

  const identityChecks = [
    { flag: Boolean(identityFlags?.hasNik), label: 'NIK' },
    { flag: Boolean(identityFlags?.hasNisn), label: 'NISN' },
  ];

  for (const idCheck of identityChecks) {
    if (idCheck.flag) doneCount += 1;
    else missingItems.push(idCheck.label);
  }

  const totalCount = requiredItems.length + identityChecks.length;
  const boundedMissing = missingItems.slice(0, 10);

  return {
    status: boundedMissing.length === 0 ? 'lengkap' : 'belum_lengkap',
    missingItems: boundedMissing,
    doneCount,
    totalCount,
  };
}

export function computePaymentSummary(feeTotalRaw, paidTotalRaw) {
  const feeTotal = Math.max(0, Math.round(Number(feeTotalRaw) || 0));
  const paidTotal = Math.max(0, Math.round(Number(paidTotalRaw) || 0));
  const remaining = Math.max(0, feeTotal - paidTotal);

  let status = 'belum_bayar';
  if (paidTotal === 0) {
    status = 'belum_bayar';
  } else if (feeTotal > 0 && paidTotal >= feeTotal) {
    status = 'lunas';
  } else {
    status = 'cicilan';
  }

  return { feeTotal, paidTotal, remaining, status };
}

export function formatRupiah(amount) {
  const num = Math.max(0, Math.round(Number(amount) || 0));
  return `Rp ${num.toLocaleString('id-ID')}`;
}

export function getPaymentStatusLabel(status) {
  if (status === 'lunas') return 'Lunas';
  if (status === 'cicilan') return 'Cicilan';
  return 'Belum Bayar';
}

export function getDocStatusLabel(status) {
  if (status === 'ada') return 'Ada';
  if (status === 'revisi') return 'Revisi';
  return 'Belum';
}

export function getPaymentMethodLabel(method) {
  if (method === 'transfer') return 'Transfer';
  if (method === 'qris') return 'QRIS';
  return 'Tunai';
}

export function filterVerifierRecords(
  records = [],
  { search = '', filter = 'semua', major = 'SEMUA' } = {}
) {
  const q = String(search || '').trim().toLowerCase();
  const majorUpper = String(major || 'SEMUA').toUpperCase();

  return (Array.isArray(records) ? records : []).filter((rec) => {
    if (!rec) return false;
    if (majorUpper !== 'SEMUA' && String(rec.majorChoice || '').toUpperCase() !== majorUpper) {
      return false;
    }

    if (filter === 'kurang' && rec.completenessStatus !== 'belum_lengkap') return false;
    if (filter === 'lengkap' && rec.completenessStatus !== 'lengkap') return false;
    if (filter === 'belum_lunas' && rec.paymentStatus === 'lunas') return false;
    if (filter === 'lunas' && rec.paymentStatus !== 'lunas') return false;

    if (!q) return true;
    const haystack = [
      rec.regNumber,
      rec.name,
      rec.schoolOrigin,
      rec.mapLocation,
      rec.majorChoice,
      ...(Array.isArray(rec.missingItems) ? rec.missingItems : []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function computeVerifierSummary(records = []) {
  const list = Array.isArray(records) ? records : [];
  let completeCount = 0;
  let incompleteCount = 0;
  let totalPaid = 0;
  let totalFee = 0;
  let paidOffCount = 0;

  for (const rec of list) {
    if (rec?.completenessStatus === 'lengkap') completeCount += 1;
    else incompleteCount += 1;
    const pay = computePaymentSummary(rec?.feeTotal, rec?.paidTotal);
    totalPaid += pay.paidTotal;
    totalFee += pay.feeTotal;
    if (pay.status === 'lunas') paidOffCount += 1;
  }

  return {
    totalRecords: list.length,
    completeCount,
    incompleteCount,
    paidOffCount,
    totalPaid,
    totalFee,
    totalRemaining: Math.max(0, totalFee - totalPaid),
  };
}

export function computeMajorDefaultFee(ppdbConfig, majorCode) {
  const code = String(majorCode || '').toUpperCase();
  const cfg = ppdbConfig?.ppdbFeesByMajor?.[code];
  if (!cfg || !Array.isArray(cfg.items)) return 0;
  return cfg.items.reduce((sum, item) => sum + Math.max(0, Math.round(Number(item?.amount) || 0)), 0);
}

/**
 * Safe CSV rows builder (excludes raw NIK/KK numbers completely).
 */
export function buildVerifierExportRows(records = []) {
  return (Array.isArray(records) ? records : []).map((rec) => {
    const pay = computePaymentSummary(rec.feeTotal, rec.paidTotal);
    return {
      'No. Pendaftaran': rec.regNumber || '-',
      'Lokasi Map': rec.mapLocation || '-',
      'Nama Siswa': rec.name || '-',
      'Jurusan': rec.majorChoice || '-',
      'Asal Sekolah': rec.schoolOrigin || '-',
      'Status Berkas': rec.completenessStatus === 'lengkap' ? 'Lengkap' : 'Belum Lengkap',
      'Kekurangan': Array.isArray(rec.missingItems) && rec.missingItems.length > 0
        ? rec.missingItems.join(', ')
        : '-',
      'NIK Terisi': rec.hasNik ? 'Ya' : 'Belum',
      'NISN Terisi': rec.hasNisn ? 'Ya' : 'Belum',
      'Total Biaya': pay.feeTotal,
      'Sudah Dibayar': pay.paidTotal,
      'Sisa Tagihan': pay.remaining,
      'Status Bayar': getPaymentStatusLabel(pay.status),
      'No. WA Siswa': rec.phoneStudent || '-',
      'No. WA Orang Tua': rec.phoneParent || '-',
      'Catatan': rec.notes || '',
    };
  });
}

export function isValidSafeScanRef(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript|file|blob):/i.test(trimmed)) return false;
  if (/^(\/\/|\/\\)/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildFirestoreIntakeSearchMatch(record, queryText) {
  const q = String(queryText || '').trim().toLowerCase();
  if (!q) return true;
  const hay = [
    record?.regNumber,
    record?.name,
    record?.schoolOrigin,
    record?.majorChoice,
  ]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}
