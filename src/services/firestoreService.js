/* ============================================================
   firestoreService.js — Client-Side Firestore Data Layer
   Handles Config, Berita/Editorial, PPDB/SPMB, Admin RBAC,
   and Append-Only Audit Logs with strict schema sanitization.
   ============================================================ */

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export const ALLOWED_PPDB_MAJORS = ['TKR', 'TSM', 'TITL', 'DKV'];
export const ALLOWED_PPDB_TRACKS = ['Reguler', 'Prestasi'];
export const ACHIEVEMENT_LEVELS = ['Sekolah', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional'];
export const VALID_PPDB_STATUSES = new Set([
  'Menunggu Verifikasi',
  'Diterima',
  'Cadangan',
  'Ditolak',
]);

export const MAJOR_FULL_NAMES = {
  TKR: 'Teknik Kendaraan Ringan',
  TSM: 'Teknik Sepeda Motor',
  TITL: 'Teknik Instalasi Tenaga Listrik',
  DKV: 'Desain Komunikasi Visual',
};

export const DEFAULT_PPDB_CONFIG = {
  ppdbOpen: true,
  ppdbYear: '2026/2027',
  ppdbContactWhatsapp: '081225040404',
  ppdbAnnouncementTitle: 'Pengumuman & Jadwal Resmi SPMB / PPDB',
  ppdbAnnouncementBody:
    'Pendaftaran Peserta Didik Baru SMK Muhammadiyah 04 Bangsri dapat dilakukan secara online melalui laman ini maupun langsung di Sekretariat Sekolah. Pendaftaran formulir gratis. Harap mencermati jadwal gelombang dan menyiapkan kelengkapan berkas verifikasi/daftar ulang sebelum mengisi formulir.',
  ppdbServiceHours:
    'Senin – Sabtu, 07.30 – 14.00 WIB • Sekretariat SPMB SMK Muhammadiyah 04 Bangsri',
  ppdbVerificationNote:
    'Bukti pendaftaran bisa dicetak sendiri (mandiri) dari file PDF, atau cukup datang langsung ke Sekretariat SMK Muhammadiyah 04 Bangsri untuk dicetakkan secara offline oleh Panitia (gratis). Tidak perlu takut jika ada berkas yang belum lengkap, Panitia siap membantu.',
  ppdbWaves: [
    {
      id: 'wave-1',
      name: 'Gelombang 1 (Inden)',
      dateRange: '1 Januari – 31 Maret 2026',
      note: 'Prioritas pemilihan jurusan dan potongan biaya daftar ulang.',
      status: 'dibuka',
    },
    {
      id: 'wave-2',
      name: 'Gelombang 2 (Reguler)',
      dateRange: '1 April – 30 Juni 2026',
      note: 'Pendaftaran jalur reguler dan prestasi akademik/non-akademik.',
      status: 'segera',
    },
    {
      id: 'wave-3',
      name: 'Gelombang 3 (Khusus)',
      dateRange: '1 – 15 Juli 2026',
      note: 'Dibuka menyesuaikan ketersediaan kuota masing-masing jurusan.',
      status: 'segera',
    },
  ],
  ppdbClosedMessage:
    'Pendaftaran Peserta Didik Baru (PPDB) sementara sedang ditutup oleh Panitia. Silakan hubungi sekretariat sekolah untuk informasi gelombang berikutnya.',
  ppdbAcceptanceNote:
    'Dinyatakan telah terdaftar sebagai Calon Peserta Didik Baru SMK Muhammadiyah 04 Bangsri. Harap segera melakukan daftar ulang ke Sekretariat PPDB Sekolah dengan membawa kelengkapan berkas di bawah ini.',
  ppdbRequirements: [
    'Fotokopi Ijazah / Surat Keterangan Lulus (SKL) SMP/MTs (2 lembar)',
    'Fotokopi Kartu Keluarga (KK) dan Akta Kelahiran (masing-masing 2 lembar)',
    'Pas foto berwarna ukuran 3x4 terbaru (4 lembar)',
    'Membawa bukti pendaftaran ini (cetak/PDF) atau menyebutkan Nomor Pendaftaran di loket',
  ],
  ppdbFeesByMajor: {
    TKR: {
      majorCode: 'TKR',
      majorName: MAJOR_FULL_NAMES.TKR,
      paymentNote: 'Pembayaran dapat diangsur saat daftar ulang di loket administrasi sekolah.',
      items: [
        { id: 'tkr-1', label: 'Seragam Identitas & Olahraga', amount: 450000, note: '1 stel lengkap' },
        { id: 'tkr-2', label: 'Wearpack Praktik Bengkel Otomotif', amount: 225000, note: 'Standar K3 bengkel' },
        { id: 'tkr-3', label: 'Atribut, Dasi, Topi & Kartu Pelajar RFID', amount: 125000, note: 'Termasuk kartu absensi' },
        { id: 'tkr-4', label: 'Kegiatan Masa Pengenalan Lingkungan (Fortasi)', amount: 100000, note: 'Konsumsi & perlengkapan' },
      ],
    },
    TSM: {
      majorCode: 'TSM',
      majorName: MAJOR_FULL_NAMES.TSM,
      paymentNote: 'Pembayaran dapat diangsur saat daftar ulang di loket administrasi sekolah.',
      items: [
        { id: 'tsm-1', label: 'Seragam Identitas & Olahraga', amount: 450000, note: '1 stel lengkap' },
        { id: 'tsm-2', label: 'Wearpack Praktik Bengkel Sepeda Motor', amount: 215000, note: 'Standar bengkel TSM' },
        { id: 'tsm-3', label: 'Atribut, Dasi, Topi & Kartu Pelajar RFID', amount: 125000, note: 'Termasuk kartu absensi' },
        { id: 'tsm-4', label: 'Kegiatan Masa Pengenalan Lingkungan (Fortasi)', amount: 100000, note: 'Konsumsi & perlengkapan' },
      ],
    },
    TITL: {
      majorCode: 'TITL',
      majorName: MAJOR_FULL_NAMES.TITL,
      paymentNote: 'Pembayaran dapat diangsur saat daftar ulang di loket administrasi sekolah.',
      items: [
        { id: 'titl-1', label: 'Seragam Identitas & Olahraga', amount: 450000, note: '1 stel lengkap' },
        { id: 'titl-2', label: 'Wearpack Praktik Kelistrikan (Safety)', amount: 225000, note: 'Standar K3 listrik' },
        { id: 'titl-3', label: 'Atribut, Dasi, Topi & Kartu Pelajar RFID', amount: 125000, note: 'Termasuk kartu absensi' },
        { id: 'titl-4', label: 'Kegiatan Masa Pengenalan Lingkungan (Fortasi)', amount: 100000, note: 'Konsumsi & perlengkapan' },
      ],
    },
    DKV: {
      majorCode: 'DKV',
      majorName: MAJOR_FULL_NAMES.DKV,
      paymentNote: 'Pembayaran dapat diangsur saat daftar ulang di loket administrasi sekolah.',
      items: [
        { id: 'dkv-1', label: 'Seragam Identitas & Olahraga', amount: 450000, note: '1 stel lengkap' },
        { id: 'dkv-2', label: 'Seragam Praktik Studio DKV', amount: 200000, note: 'Kemeja studio kreatif' },
        { id: 'dkv-3', label: 'Atribut, Dasi, Topi & Kartu Pelajar RFID', amount: 125000, note: 'Termasuk kartu absensi' },
        { id: 'dkv-4', label: 'Kegiatan Masa Pengenalan Lingkungan (Fortasi)', amount: 100000, note: 'Konsumsi & perlengkapan' },
      ],
    },
  },
  ppdbTutorialVideos: {
    youtube: '',
    instagram: '',
    tiktok: '',
  },
};

function cleanStr(raw, maxLen = 200) {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanMultiline(raw, maxLen = 25000) {
  return String(raw ?? '').trim().slice(0, maxLen);
}

function sanitizeSafeUrl(raw, maxLen = 400) {
  const trimmed = String(raw || '').trim().slice(0, maxLen);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function sanitizeProofText(raw, maxLen = 300) {
  const cleaned = cleanStr(raw, maxLen);
  if (!cleaned) return '';
  if (/^(javascript|data|vbscript|file|blob):/i.test(cleaned)) return '';
  if (/^(\/\/|\/\\)/.test(cleaned)) return '';
  return cleaned;
}

export function normalizeIndonesianPhone(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) return `0${digits}`;
  return digits;
}

function isValidIndonesianPhone(normalized) {
  return /^0\d{9,14}$/.test(String(normalized || ''));
}

function getCurrentWibYear() {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', year: 'numeric' });
    const yr = Number(fmt.format(new Date()));
    if (Number.isInteger(yr) && yr >= 2024 && yr <= 2100) return yr;
  } catch {
    /* fallback to local clock year */
  }
  return new Date().getFullYear();
}

function formatRegNumber(year, seq) {
  const padded = seq < 100000 ? String(seq).padStart(5, '0') : String(seq);
  return `PPDB-${year}-${padded}`;
}

function generateSecureDocId(prefix = 'reg') {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${prefix}_${globalThis.crypto.randomUUID().replace(/-/g, '')}`;
  }
  const bytes = new Uint8Array(12);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now()}_${rand}`;
}

const RETRYABLE_TX_CODES = new Set([
  'aborted',
  'failed-precondition',
  'unavailable',
  'deadline-exceeded',
  'resource-exhausted',
]);

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Atomically allocates a unique, strictly monotonic registration number
 * (`PPDB-YYYY-00001`, `PPDB-YYYY-00002`, ...) inside a single Firestore transaction
 * spanning 3 documents:
 *   1. /counters/ppdb_{year}       -> monotonic +1 sequence counter
 *   2. /reg_numbers/{regNumber}    -> write-once immutable uniqueness lock
 *   3. /ppdb/{docId}               -> student registration record
 *
 * Uses one deterministic `docId` across retries for idempotency and jittered
 * exponential backoff to absorb simultaneous submission bursts smoothly.
 */
async function createAtomicPpdbRegistration({ docId, payloadBase, source }) {
  const year = getCurrentWibYear();
  const counterId = `ppdb_${year}`;
  const counterRef = doc(db, 'counters', counterId);
  const ppdbRef = doc(db, 'ppdb', docId);
  const maxOuterAttempts = 4;

  let lastError = null;
  for (let attempt = 0; attempt < maxOuterAttempts; attempt += 1) {
    try {
      const assigned = await runTransaction(db, async (tx) => {
        const counterSnap = await tx.get(counterRef);
        const prevNum = counterSnap.exists() ? Number(counterSnap.data()?.lastNumber || 0) : 0;
        if (!Number.isInteger(prevNum) || prevNum < 0 || prevNum >= 999999) {
          throw new Error('Sequence counter PPDB berada di luar batas yang valid.');
        }

        const nextSeq = prevNum + 1;
        const regNumber = formatRegNumber(year, nextSeq);
        const regLockRef = doc(db, 'reg_numbers', regNumber);

        const counterPayload = {
          year,
          lastNumber: nextSeq,
          lastRegNumber: regNumber,
          lastRegId: docId,
          updatedAt: serverTimestamp(),
        };

        const lockPayload = {
          regId: docId,
          year,
          seqNumber: nextSeq,
          source,
          createdAt: serverTimestamp(),
        };

        const ppdbPayload = {
          ...payloadBase,
          regNumber,
          source,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        tx.set(counterRef, counterPayload);
        tx.set(regLockRef, lockPayload);
        tx.set(ppdbRef, ppdbPayload);

        return { regNumber, seqNumber: nextSeq, year, ppdbPayload };
      });

      return assigned;
    } catch (err) {
      lastError = err;
      const code = String(err?.code || '').replace(/^firestore\//, '');
      const isRetryable = RETRYABLE_TX_CODES.has(code);
      if (isRetryable && attempt < maxOuterAttempts - 1) {
        const backoff = 90 * 2 ** attempt + Math.floor(Math.random() * 150);
        await waitMs(backoff);
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('Gagal mengalokasikan nomor pendaftaran unik.');
}

function formatTs(ts) {
  if (!ts) return new Date().toISOString();
  if (typeof ts?.toDate === 'function') return ts.toDate().toISOString();
  if (ts instanceof Date) return ts.toISOString();
  return String(ts);
}

function getTodayYmd() {
  return new Date().toISOString().split('T')[0];
}

export function getFeeBreakdownForMajor(ppdbConfig, majorCode) {
  const upper = String(majorCode || 'TKR').trim().toUpperCase();
  const code = ALLOWED_PPDB_MAJORS.includes(upper) ? upper : 'TKR';
  const cfg = ppdbConfig?.ppdbFeesByMajor?.[code] || DEFAULT_PPDB_CONFIG.ppdbFeesByMajor[code];
  const items = Array.isArray(cfg?.items) ? cfg.items : [];
  const totalAmount = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  return {
    majorCode: code,
    majorName: MAJOR_FULL_NAMES[code] || code,
    paymentNote: cfg?.paymentNote || '',
    items,
    totalAmount,
  };
}

function buildPublicMeta(cfg) {
  return {
    ppdbYear: cfg.ppdbYear || '2026/2027',
    ppdbContactWhatsapp: cfg.ppdbContactWhatsapp || '081225040404',
    ppdbAcceptanceNote: cfg.ppdbAcceptanceNote || DEFAULT_PPDB_CONFIG.ppdbAcceptanceNote,
    ppdbRequirements: Array.isArray(cfg.ppdbRequirements)
      ? cfg.ppdbRequirements
      : DEFAULT_PPDB_CONFIG.ppdbRequirements,
    ppdbServiceHours: cfg.ppdbServiceHours || DEFAULT_PPDB_CONFIG.ppdbServiceHours,
    ppdbVerificationNote: cfg.ppdbVerificationNote || DEFAULT_PPDB_CONFIG.ppdbVerificationNote,
  };
}

export function createLocalMathChallenge() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * 8);
  return {
    challengeToken: `local:${a}:${b}:${Date.now()}`,
    question: `${a} + ${b}`,
    expected: a + b,
  };
}

function verifyLocalMathChallenge(challengeToken, providedAnswer) {
  const raw = String(challengeToken || '');
  if (!raw.startsWith('local:')) return false;
  const parts = raw.split(':');
  if (parts.length !== 4) return false;
  const a = Number(parts[1]);
  const b = Number(parts[2]);
  const issuedAt = Number(parts[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(issuedAt)) return false;
  if (Date.now() - issuedAt > 2 * 60 * 60 * 1000) return false;
  return Number(String(providedAnswer ?? '').trim()) === a + b;
}

function sanitizeConfigPayload(input = {}, base = DEFAULT_PPDB_CONFIG) {
  const ppdbOpen = input.ppdbOpen !== undefined ? Boolean(input.ppdbOpen) : Boolean(base.ppdbOpen);
  const ppdbYear = cleanStr(input.ppdbYear ?? base.ppdbYear ?? '2026/2027', 20) || '2026/2027';
  const ppdbContactWhatsapp =
    normalizeIndonesianPhone(input.ppdbContactWhatsapp ?? base.ppdbContactWhatsapp) ||
    DEFAULT_PPDB_CONFIG.ppdbContactWhatsapp;
  const ppdbAnnouncementTitle = cleanStr(
    input.ppdbAnnouncementTitle ?? base.ppdbAnnouncementTitle,
    160
  );
  const ppdbAnnouncementBody = cleanMultiline(
    input.ppdbAnnouncementBody ?? base.ppdbAnnouncementBody,
    1200
  );
  const ppdbServiceHours = cleanStr(input.ppdbServiceHours ?? base.ppdbServiceHours, 220);
  const ppdbVerificationNote = cleanMultiline(
    input.ppdbVerificationNote ?? base.ppdbVerificationNote,
    500
  );
  const ppdbClosedMessage = cleanMultiline(
    input.ppdbClosedMessage ?? base.ppdbClosedMessage,
    400
  );
  const ppdbAcceptanceNote = cleanMultiline(
    input.ppdbAcceptanceNote ?? base.ppdbAcceptanceNote,
    600
  );

  const rawWaves = Array.isArray(input.ppdbWaves) ? input.ppdbWaves : base.ppdbWaves || [];
  const validStatuses = new Set(['dibuka', 'segera', 'ditutup']);
  const ppdbWaves = rawWaves
    .slice(0, 6)
    .map((w, idx) => ({
      id: cleanStr(w?.id || `wave-${idx + 1}`, 40),
      name: cleanStr(w?.name || '', 80),
      dateRange: cleanStr(w?.dateRange || '', 100),
      note: cleanStr(w?.note || '', 200),
      status: validStatuses.has(String(w?.status || '').toLowerCase())
        ? String(w.status).toLowerCase()
        : 'segera',
    }))
    .filter((w) => w.name && w.dateRange);

  const rawReq = Array.isArray(input.ppdbRequirements)
    ? input.ppdbRequirements
    : base.ppdbRequirements || [];
  const ppdbRequirements = rawReq
    .map((line) => cleanStr(line, 200))
    .filter(Boolean)
    .slice(0, 12);

  const ppdbFeesByMajor = {};
  for (const code of ALLOWED_PPDB_MAJORS) {
    const incoming =
      input.ppdbFeesByMajor?.[code] ||
      base.ppdbFeesByMajor?.[code] ||
      DEFAULT_PPDB_CONFIG.ppdbFeesByMajor[code];
    const items = (Array.isArray(incoming?.items) ? incoming.items : [])
      .slice(0, 20)
      .map((item, idx) => ({
        id: cleanStr(item?.id || `${code.toLowerCase()}-${idx + 1}`, 40),
        label: cleanStr(item?.label || '', 120),
        amount: Math.max(0, Math.min(100000000, Math.round(Number(item?.amount) || 0))),
        note: cleanStr(item?.note || '', 120),
      }))
      .filter((item) => item.label);

    ppdbFeesByMajor[code] = {
      majorCode: code,
      majorName: MAJOR_FULL_NAMES[code],
      paymentNote: cleanStr(incoming?.paymentNote ?? '', 240),
      items,
    };
  }

  const rawVideos = input.ppdbTutorialVideos || base.ppdbTutorialVideos || {};
  const ppdbTutorialVideos = {
    youtube: sanitizeSafeUrl(rawVideos.youtube, 400),
    instagram: sanitizeSafeUrl(rawVideos.instagram, 400),
    tiktok: sanitizeSafeUrl(rawVideos.tiktok, 400),
  };

  return {
    ppdbOpen,
    ppdbYear,
    ppdbContactWhatsapp: ppdbContactWhatsapp.slice(0, 20),
    ppdbAnnouncementTitle,
    ppdbAnnouncementBody,
    ppdbServiceHours,
    ppdbVerificationNote,
    ppdbWaves: ppdbWaves.length > 0 ? ppdbWaves : DEFAULT_PPDB_CONFIG.ppdbWaves,
    ppdbClosedMessage,
    ppdbAcceptanceNote,
    ppdbRequirements:
      ppdbRequirements.length > 0 ? ppdbRequirements : DEFAULT_PPDB_CONFIG.ppdbRequirements,
    ppdbFeesByMajor,
    ppdbTutorialVideos,
  };
}

function mapPpdbDoc(snap) {
  const d = snap.data();
  const code = ALLOWED_PPDB_MAJORS.includes(String(d.majorChoice || '').toUpperCase())
    ? String(d.majorChoice).toUpperCase()
    : 'TKR';
  return {
    id: snap.id,
    regNumber: d.regNumber || '-',
    name: d.name || '',
    nisn: d.nisn || '',
    gender: d.gender === 'P' ? 'P' : 'L',
    schoolOrigin: d.schoolOrigin || '-',
    majorChoice: code,
    majorName: MAJOR_FULL_NAMES[code] || code,
    track: d.track || 'Reguler',
    achievementTitle: d.achievementTitle || '',
    achievementLevel: d.achievementLevel || '',
    achievementProof: d.achievementProof || '',
    fatherName: d.fatherName || '',
    motherName: d.motherName || '',
    guardianJob: d.guardianJob || '',
    phoneStudent: d.phoneStudent || '-',
    phoneParent: d.phoneParent || '-',
    email: d.email || '',
    address: d.address || '-',
    status: d.status || 'Menunggu Verifikasi',
    source: d.source || 'Online',
    notes: d.notes || '',
    timestamp: formatTs(d.createdAt),
    createdAt: formatTs(d.createdAt),
  };
}

function mapBeritaDoc(snap) {
  const d = snap.data();
  const gallery = Array.isArray(d.gallery) ? d.gallery.filter((g) => g && g.url) : [];
  return {
    id: snap.id,
    title: d.title || '',
    excerpt: d.excerpt || '',
    content: d.content || '',
    category: d.category || 'Pengumuman',
    visibility: d.visibility === 'internal' ? 'internal' : 'publik',
    audience: d.audience || 'semua',
    majorTag: d.majorTag || 'Umum',
    status: d.status || (d.isPublished ? 'tayang' : 'draft'),
    pinned: Boolean(d.pinned),
    author: d.author || 'Admin',
    authorRoleLabel: d.authorRoleLabel || 'Portal Control Unit',
    date: d.date || getTodayYmd(),
    image: d.image || gallery[0]?.url || '',
    gallery,
    isPublished: Boolean(d.isPublished),
    reviewNote: d.reviewNote || '',
    reviewedBy: d.reviewedBy || '',
    reviewedAt: d.reviewedAt || '',
    expiresAt: d.expiresAt || '',
    createdAt: formatTs(d.createdAt),
    updatedAt: formatTs(d.updatedAt),
  };
}

async function writeAuditLog(action, target = '', detail = '') {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'audit_logs'), {
      actorUid: user.uid,
      actorName: cleanStr(user.displayName || user.email || 'Admin Portal', 100),
      action: cleanStr(action, 80),
      target: cleanStr(target, 120),
      detail: cleanStr(detail, 500),
      createdAt: serverTimestamp(),
    });
  } catch {
    /* Non-blocking audit log */
  }
}

/* ── AUTH / RBAC ───────────────────────────────────────────────── */

export async function resolveFirebasePortalUser(firebaseUser) {
  if (!firebaseUser) return null;
  const email = String(firebaseUser.email || '').trim().toLowerCase();
  const isVerified = Boolean(firebaseUser.emailVerified);
  if (!email || !isVerified) return null;

  if (email === BOOTSTRAP_ADMIN_EMAIL) {
    return {
      id: firebaseUser.uid,
      uid: firebaseUser.uid,
      username: email,
      email,
      name: firebaseUser.displayName || 'Admin Web Profil',
      photoURL: firebaseUser.photoURL || '',
      role: 'admin',
      roles: [],
      isActive: true,
    };
  }

  try {
    const snap = await getDoc(doc(db, 'admins', firebaseUser.uid));
    if (snap.exists()) {
      const data = snap.data();
      if (data.active === true && (data.role === 'admin' || data.role === 'staff')) {
        return {
          id: firebaseUser.uid,
          uid: firebaseUser.uid,
          username: data.email || email,
          email: data.email || email,
          name: data.name || firebaseUser.displayName || 'Pengelola Portal',
          photoURL: firebaseUser.photoURL || '',
          role: data.role,
          roles: [],
          isActive: true,
        };
      }
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `admins/${firebaseUser.uid}`);
  }
}

/* ── PPDB CONFIG ───────────────────────────────────────────────── */

export async function fsGetPpdbConfig() {
  const path = 'config/ppdb';
  try {
    const snap = await getDoc(doc(db, 'config', 'ppdb'));
    if (!snap.exists()) {
      return { ...DEFAULT_PPDB_CONFIG };
    }
    return sanitizeConfigPayload(snap.data(), DEFAULT_PPDB_CONFIG);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fsGetPpdbPublicConfig() {
  try {
    const cfg = await fsGetPpdbConfig();
    return {
      success: true,
      data: {
        ...cfg,
        challenge: createLocalMathChallenge(),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err?.message || 'Gagal memuat pengaturan PPDB.',
    };
  }
}

export async function fsSavePpdbConfig(payload) {
  const path = 'config/ppdb';
  try {
    const clean = sanitizeConfigPayload(payload, DEFAULT_PPDB_CONFIG);
    await setDoc(doc(db, 'config', 'ppdb'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('PPDB_CONFIG_UPDATE', 'config/ppdb', `Tahun ${clean.ppdbYear}, buka: ${clean.ppdbOpen}`);
    return {
      success: true,
      data: clean,
      message: 'Pengaturan PPDB & rincian biaya berhasil disimpan ke Firebase.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/* ── PPDB REGISTRATIONS ────────────────────────────────────────── */

export async function fsSubmitPublicPpdb(data = {}) {
  const honeypot = String(data.website || data.company || '').trim();
  if (honeypot.length > 0) {
    return { success: false, error: 'Permintaan tidak valid.' };
  }
  if (!verifyLocalMathChallenge(data.challengeToken, data.challengeAnswer)) {
    return {
      success: false,
      error: 'Jawaban hitungan verifikasi belum tepat. Coba hitung ulang ya.',
      nextChallenge: createLocalMathChallenge(),
    };
  }

  const cfg = await fsGetPpdbConfig().catch(() => DEFAULT_PPDB_CONFIG);
  if (!cfg.ppdbOpen) {
    return {
      success: false,
      closed: true,
      error: cfg.ppdbClosedMessage || 'Pendaftaran PPDB sedang ditutup sementara.',
    };
  }

  const name = cleanStr(data.name, 100);
  if (name.length < 3) {
    return { success: false, error: 'Nama lengkap siswa minimal 3 huruf.' };
  }
  const gender = String(data.gender || '').trim().toUpperCase();
  if (gender !== 'L' && gender !== 'P') {
    return { success: false, error: 'Silakan pilih jenis kelamin.' };
  }
  const schoolOrigin = cleanStr(data.schoolOrigin, 120);
  if (schoolOrigin.length < 3) {
    return { success: false, error: 'Asal sekolah (SMP/MTs) minimal 3 huruf.' };
  }
  const majorChoice = String(data.majorChoice || '').trim().toUpperCase();
  if (!ALLOWED_PPDB_MAJORS.includes(majorChoice)) {
    return { success: false, error: 'Pilih jurusan yang tersedia (TKR, TSM, TITL, atau DKV).' };
  }
  const track = ALLOWED_PPDB_TRACKS.find(
    (t) => t.toLowerCase() === String(data.track || '').trim().toLowerCase()
  );
  if (!track) {
    return { success: false, error: 'Silakan pilih jalur pendaftaran (Reguler atau Prestasi).' };
  }
  const fatherName = cleanStr(data.fatherName, 100);
  const motherName = cleanStr(data.motherName, 100);
  const guardianJob = cleanStr(data.guardianJob, 100);
  if (fatherName.length < 2 || motherName.length < 2 || guardianJob.length < 2) {
    return { success: false, error: 'Nama ayah, nama ibu, dan pekerjaan wali wajib diisi.' };
  }

  let achievementTitle = '';
  let achievementLevel = '';
  let achievementProof = '';
  if (track === 'Prestasi') {
    achievementTitle = cleanStr(data.achievementTitle, 180);
    achievementLevel =
      ACHIEVEMENT_LEVELS.find(
        (lvl) => lvl.toLowerCase() === String(data.achievementLevel || '').trim().toLowerCase()
      ) || '';
    achievementProof = sanitizeProofText(data.achievementProof, 300);
    if (achievementTitle.length < 3 || !achievementLevel) {
      return {
        success: false,
        error: 'Untuk jalur Prestasi, isi nama prestasi dan pilih tingkat prestasinya.',
      };
    }
  }

  const phoneStudent = normalizeIndonesianPhone(data.phoneStudent);
  if (!isValidIndonesianPhone(phoneStudent)) {
    return { success: false, error: 'Nomor WhatsApp siswa belum valid (10–15 angka dimulai dari 08).' };
  }
  const phoneParent = normalizeIndonesianPhone(data.phoneParent);
  if (!isValidIndonesianPhone(phoneParent)) {
    return { success: false, error: 'Nomor WhatsApp orang tua belum valid (10–15 angka dimulai dari 08).' };
  }
  const address = cleanStr(data.address, 260);
  if (address.length < 5) {
    return { success: false, error: 'Alamat tempat tinggal minimal 5 huruf.' };
  }

  const cleanNisn = cleanStr(data.nisn, 20);
  if (cleanNisn && !/^\d{10}$/.test(cleanNisn)) {
    return { success: false, error: 'NISN harus terdiri dari tepat 10 digit angka.' };
  }
  const cleanEmail = cleanStr(data.email, 120);
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Format alamat email belum valid.' };
  }

  const docId = generateSecureDocId('reg');
  const payloadBase = {
    name,
    nisn: cleanNisn,
    gender,
    schoolOrigin,
    majorChoice,
    track,
    achievementTitle,
    achievementLevel,
    achievementProof,
    fatherName,
    motherName,
    guardianJob,
    phoneStudent,
    phoneParent,
    email: cleanEmail,
    address,
    status: 'Menunggu Verifikasi',
    notes: '',
  };

  try {
    const { regNumber, ppdbPayload } = await createAtomicPpdbRegistration({
      docId,
      payloadBase,
      source: 'Online',
    });
    const nowIso = new Date().toISOString();
    const record = {
      ...ppdbPayload,
      id: docId,
      regNumber,
      majorName: MAJOR_FULL_NAMES[majorChoice] || majorChoice,
      createdAt: nowIso,
      updatedAt: nowIso,
      timestamp: nowIso,
    };
    return {
      success: true,
      data: record,
      record,
      packetToken: null,
      feeBreakdown: getFeeBreakdownForMajor(cfg, majorChoice),
      ppdbMeta: buildPublicMeta(cfg),
      nextChallenge: createLocalMathChallenge(),
      message: 'Pendaftaran berhasil dikirim!',
    };
  } catch (err) {
    const code = String(err?.code || '').replace(/^firestore\//, '');
    if (RETRYABLE_TX_CODES.has(code)) {
      return {
        success: false,
        error: 'Antrean pendaftaran sedang sangat padat. Tenang, data belum ganda — tunggu beberapa detik lalu tekan Daftar & Unduh lagi.',
        nextChallenge: createLocalMathChallenge(),
      };
    }
    handleFirestoreError(err, OperationType.CREATE, `ppdb/${docId}`);
  }
}

export async function fsSubmitOfflinePpdb(data = {}) {
  const name = cleanStr(data.name, 100);
  const schoolOrigin = cleanStr(data.schoolOrigin, 120);
  if (name.length < 3 || schoolOrigin.length < 3) {
    return { success: false, error: 'Nama lengkap dan asal sekolah wajib diisi (min. 3 huruf).' };
  }
  const majorCode = ALLOWED_PPDB_MAJORS.includes(String(data.majorChoice || '').toUpperCase())
    ? String(data.majorChoice).toUpperCase()
    : 'TKR';
  const track = data.track === 'Prestasi' ? 'Prestasi' : 'Reguler';
  const phoneStudent = normalizeIndonesianPhone(data.phoneStudent);
  if (!isValidIndonesianPhone(phoneStudent)) {
    return { success: false, error: 'Nomor WA siswa belum valid (10–15 angka dimulai dari 08).' };
  }
  const rawParentPhone = String(data.phoneParent || '').trim();
  const phoneParent =
    rawParentPhone && rawParentPhone !== '-'
      ? normalizeIndonesianPhone(rawParentPhone) || '-'
      : '-';
  const address = cleanStr(data.address, 260);
  if (address.length < 5) {
    return { success: false, error: 'Alamat singkat wajib diisi (min. 5 huruf).' };
  }

  const cfg = await fsGetPpdbConfig().catch(() => DEFAULT_PPDB_CONFIG);
  const docId = generateSecureDocId('off');
  const achievementLevel =
    track === 'Prestasi'
      ? ACHIEVEMENT_LEVELS.find(
          (l) => l.toLowerCase() === String(data.achievementLevel || '').trim().toLowerCase()
        ) || ''
      : '';

  const payloadBase = {
    name,
    nisn: cleanStr(data.nisn, 20),
    gender: String(data.gender || 'L').toUpperCase() === 'P' ? 'P' : 'L',
    schoolOrigin,
    majorChoice: majorCode,
    track,
    achievementTitle: track === 'Prestasi' ? cleanStr(data.achievementTitle, 180) : '',
    achievementLevel,
    achievementProof: track === 'Prestasi' ? sanitizeProofText(data.achievementProof, 300) : '',
    fatherName: cleanStr(data.fatherName, 100),
    motherName: cleanStr(data.motherName, 100),
    guardianJob: cleanStr(data.guardianJob, 100),
    phoneStudent,
    phoneParent: phoneParent.slice(0, 16),
    email: cleanStr(data.email, 120),
    address,
    status: VALID_PPDB_STATUSES.has(data.status) ? data.status : 'Diterima',
    notes: cleanStr(data.notes, 600),
  };

  try {
    const { regNumber, ppdbPayload } = await createAtomicPpdbRegistration({
      docId,
      payloadBase,
      source: 'Offline',
    });
    await writeAuditLog('PPDB_OFFLINE_CREATE', regNumber, `Jurusan: ${majorCode}`);
    const nowIso = new Date().toISOString();
    const record = {
      ...ppdbPayload,
      id: docId,
      regNumber,
      majorName: MAJOR_FULL_NAMES[majorCode] || majorCode,
      createdAt: nowIso,
      updatedAt: nowIso,
      timestamp: nowIso,
    };
    return {
      success: true,
      data: record,
      record,
      packetToken: null,
      feeBreakdown: getFeeBreakdownForMajor(cfg, majorCode),
      ppdbMeta: buildPublicMeta(cfg),
      message: `Pendaftar loket offline ${name} (${regNumber}) berhasil dicatat.`,
    };
  } catch (err) {
    const code = String(err?.code || '').replace(/^firestore\//, '');
    if (RETRYABLE_TX_CODES.has(code)) {
      return {
        success: false,
        error: 'Antrean pendaftaran sedang padat. Tunggu beberapa detik lalu coba simpan kembali.',
      };
    }
    handleFirestoreError(err, OperationType.CREATE, `ppdb/${docId}`);
  }
}

export async function fsGetPpdbList() {
  const path = 'ppdb';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    await writeAuditLog('PPDB_LIST_VIEW', 'ppdb', `Memuat ${snap.docs.length} data pendaftar`);
    return snap.docs.map(mapPpdbDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fsGetAdminPpdbPacket(id) {
  const path = `ppdb/${id}`;
  try {
    const [regSnap, cfg] = await Promise.all([
      getDoc(doc(db, 'ppdb', id)),
      fsGetPpdbConfig().catch(() => DEFAULT_PPDB_CONFIG),
    ]);
    if (!regSnap.exists()) {
      return { success: false, error: 'Data pendaftar tidak ditemukan.' };
    }
    const record = mapPpdbDoc(regSnap);
    await writeAuditLog('PPDB_PACKET_VIEW', record.regNumber || id, 'Membuka salinan berkas pendaftar');
    return {
      success: true,
      isCopy: true,
      data: record,
      record,
      packetToken: null,
      feeBreakdown: getFeeBreakdownForMajor(cfg, record.majorChoice),
      ppdbMeta: buildPublicMeta(cfg),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fsUpdatePpdbRecord(id, payload = {}) {
  const path = `ppdb/${id}`;
  try {
    const ref = doc(db, 'ppdb', id);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      return { success: false, error: 'Data pendaftar tidak ditemukan.' };
    }
    const existing = existingSnap.data();
    const nextTrack =
      payload.track !== undefined
        ? payload.track === 'Prestasi'
          ? 'Prestasi'
          : 'Reguler'
        : existing.track || 'Reguler';

    const rawPhoneParent =
      payload.phoneParent !== undefined ? payload.phoneParent : existing.phoneParent;
    const normParent =
      String(rawPhoneParent || '').trim() && String(rawPhoneParent).trim() !== '-'
        ? normalizeIndonesianPhone(rawPhoneParent) || '-'
        : '-';

    const nextPatch = {
      name: cleanStr(payload.name ?? existing.name, 100),
      nisn: cleanStr(payload.nisn ?? existing.nisn ?? '', 20),
      gender:
        String(payload.gender ?? existing.gender ?? 'L').toUpperCase() === 'P' ? 'P' : 'L',
      schoolOrigin: cleanStr(payload.schoolOrigin ?? existing.schoolOrigin, 120),
      majorChoice: ALLOWED_PPDB_MAJORS.includes(
        String(payload.majorChoice ?? existing.majorChoice).toUpperCase()
      )
        ? String(payload.majorChoice ?? existing.majorChoice).toUpperCase()
        : 'TKR',
      track: nextTrack,
      achievementTitle:
        nextTrack === 'Prestasi'
          ? cleanStr(payload.achievementTitle ?? existing.achievementTitle ?? '', 180)
          : '',
      achievementLevel:
        nextTrack === 'Prestasi'
          ? ACHIEVEMENT_LEVELS.find(
              (l) =>
                l.toLowerCase() ===
                String(payload.achievementLevel ?? existing.achievementLevel ?? '').toLowerCase()
            ) || ''
          : '',
      achievementProof:
        nextTrack === 'Prestasi'
          ? sanitizeProofText(payload.achievementProof ?? existing.achievementProof ?? '', 300)
          : '',
      fatherName: cleanStr(payload.fatherName ?? existing.fatherName ?? '', 100),
      motherName: cleanStr(payload.motherName ?? existing.motherName ?? '', 100),
      guardianJob: cleanStr(payload.guardianJob ?? existing.guardianJob ?? '', 100),
      phoneStudent:
        normalizeIndonesianPhone(payload.phoneStudent ?? existing.phoneStudent) ||
        existing.phoneStudent,
      phoneParent: normParent.slice(0, 16),
      email: cleanStr(payload.email ?? existing.email ?? '', 120),
      address: cleanStr(payload.address ?? existing.address, 260),
      status: VALID_PPDB_STATUSES.has(payload.status)
        ? payload.status
        : existing.status || 'Menunggu Verifikasi',
      notes: cleanStr(payload.notes ?? existing.notes ?? '', 600),
      updatedAt: serverTimestamp(),
    };

    await updateDoc(ref, nextPatch);
    await writeAuditLog('PPDB_UPDATE', existing.regNumber || id, `Status: ${nextPatch.status}`);
    return {
      success: true,
      data: {
        ...mapPpdbDoc(existingSnap),
        ...nextPatch,
        majorName: MAJOR_FULL_NAMES[nextPatch.majorChoice] || nextPatch.majorChoice,
      },
      message: 'Data pendaftar berhasil diperbarui.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fsDeletePpdb(id) {
  const path = `ppdb/${id}`;
  try {
    await deleteDoc(doc(db, 'ppdb', id));
    await writeAuditLog('PPDB_DELETE', id, 'Data pendaftar dihapus');
    return { success: true, message: 'Data pendaftar PPDB berhasil dihapus.' };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ── BERITA / EDITORIAL ────────────────────────────────────────── */

function buildAutoExcerpt(content, providedExcerpt = '') {
  const custom = cleanStr(providedExcerpt, 400);
  if (custom) return custom;
  return cleanStr(String(content || '').replace(/[#*_`>]/g, ' '), 180);
}

function sanitizeSafeImageUrl(raw, maxLen = 480000) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > maxLen) return '';
  if (/^\/[^/\\]/.test(trimmed)) return trimmed;
  if (/^data:image\/(jpeg|jpg|webp|png);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function normalizeGallery(galleryInput, fallbackImage = '') {
  const arr = Array.isArray(galleryInput) ? galleryInput : [];
  const clean = arr
    .filter((item) => item && typeof item.url === 'string')
    .map((item) => ({
      url: sanitizeSafeImageUrl(item.url),
      caption: cleanStr(item.caption || '', 140),
    }))
    .filter((item) => item.url.length > 0)
    .slice(0, 3);
  if (clean.length === 0 && typeof fallbackImage === 'string' && fallbackImage.trim()) {
    const safeFallback = sanitizeSafeImageUrl(fallbackImage);
    if (safeFallback) {
      clean.push({ url: safeFallback, caption: '' });
    }
  }
  return clean;
}

export async function fsGetPublishedNews(categoryFilter = '') {
  const path = 'berita';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      where('status', '==', 'tayang'),
      where('visibility', '==', 'publik'),
      limit(60)
    );
    const snap = await getDocs(q);
    let items = snap.docs.map(mapBeritaDoc);
    if (categoryFilter && categoryFilter !== 'Semua') {
      items = items.filter((item) => item.category === categoryFilter);
    }
    items.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fsGetNewsById(id) {
  const path = `berita/${id}`;
  try {
    const snap = await getDoc(doc(db, 'berita', id));
    if (!snap.exists()) return null;
    return mapBeritaDoc(snap);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fsGetEditorialQueue({ status = 'all', visibility = 'all' } = {}) {
  const path = 'berita';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    const allItems = snap.docs.map(mapBeritaDoc);

    const counts = {
      all: allItems.length,
      menunggu_review: allItems.filter((i) => i.status === 'menunggu_review').length,
      tayang: allItems.filter((i) => i.status === 'tayang').length,
      publik_tayang: allItems.filter((i) => i.status === 'tayang' && i.visibility === 'publik').length,
      revisi: allItems.filter((i) => i.status === 'revisi').length,
      draft: allItems.filter((i) => i.status === 'draft').length,
      arsip: allItems.filter((i) => i.status === 'arsip').length,
    };

    const filtered = allItems.filter((item) => {
      const okStatus = status === 'all' || item.status === status;
      const okVis = visibility === 'all' || item.visibility === visibility;
      return okStatus && okVis;
    });

    return { items: filtered, counts };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fsAddNews(data = {}) {
  const title = cleanStr(data.title, 180);
  const content = cleanMultiline(data.content, 25000);
  if (title.length < 3 || content.length < 1) {
    return { success: false, error: 'Judul (min. 3 huruf) dan isi artikel wajib diisi.' };
  }
  const gallery = normalizeGallery(data.gallery, data.image);
  const status = ['draft', 'menunggu_review', 'revisi', 'tayang', 'arsip'].includes(data.status)
    ? data.status
    : 'tayang';
  const visibility = data.visibility === 'internal' ? 'internal' : 'publik';
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date || ''))
    ? String(data.date)
    : getTodayYmd();

  const docId = generateSecureDocId('art');
  const payload = {
    title,
    excerpt: buildAutoExcerpt(content, data.excerpt),
    content,
    category: cleanStr(data.category || 'Pengumuman', 60),
    visibility,
    audience: cleanStr(data.audience || 'semua', 40),
    majorTag: cleanStr(data.majorTag || 'Umum', 20),
    status,
    pinned: Boolean(data.pinned),
    author: cleanStr(data.author || auth.currentUser?.displayName || 'Admin Portal', 100),
    authorRoleLabel: cleanStr(data.authorRoleLabel || 'Portal Control Unit', 60),
    date: dateStr,
    image: (gallery[0]?.url || '').slice(0, 480000),
    gallery,
    isPublished: status === 'tayang',
    reviewNote: cleanStr(data.reviewNote || '', 500),
    reviewedBy: '',
    reviewedAt: '',
    expiresAt: cleanStr(data.expiresAt || '', 20),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'berita', docId), payload);
    await writeAuditLog('BERITA_CREATE', docId, `${title} (${status})`);
    return {
      success: true,
      data: { ...payload, id: docId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      message: 'Artikel berhasil disimpan ke Firebase.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `berita/${docId}`);
  }
}

export async function fsUpdateNews(id, data = {}) {
  const path = `berita/${id}`;
  try {
    const ref = doc(db, 'berita', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { success: false, error: 'Artikel tidak ditemukan.' };
    }
    const existing = snap.data();
    const content = cleanMultiline(data.content ?? existing.content, 25000);
    const gallery =
      data.gallery !== undefined || data.image !== undefined
        ? normalizeGallery(data.gallery ?? existing.gallery, data.image ?? existing.image)
        : Array.isArray(existing.gallery)
          ? existing.gallery.slice(0, 3)
          : [];
    const status = ['draft', 'menunggu_review', 'revisi', 'tayang', 'arsip'].includes(data.status)
      ? data.status
      : existing.status || 'tayang';
    const nextDate = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date || ''))
      ? String(data.date)
      : existing.date || getTodayYmd();

    const patch = {
      title: cleanStr(data.title ?? existing.title, 180),
      excerpt: buildAutoExcerpt(content, data.excerpt ?? existing.excerpt),
      content,
      category: cleanStr(data.category ?? existing.category ?? 'Pengumuman', 60),
      visibility: (data.visibility ?? existing.visibility) === 'internal' ? 'internal' : 'publik',
      audience: cleanStr(data.audience ?? existing.audience ?? 'semua', 40),
      majorTag: cleanStr(data.majorTag ?? existing.majorTag ?? 'Umum', 20),
      status,
      pinned: data.pinned !== undefined ? Boolean(data.pinned) : Boolean(existing.pinned),
      author: cleanStr(data.author ?? existing.author ?? 'Admin Portal', 100),
      authorRoleLabel: cleanStr(
        data.authorRoleLabel ?? existing.authorRoleLabel ?? 'Portal Control Unit',
        60
      ),
      date: nextDate,
      image: (gallery[0]?.url || '').slice(0, 480000),
      gallery,
      isPublished: status === 'tayang',
      reviewNote: cleanStr(data.reviewNote ?? existing.reviewNote ?? '', 500),
      reviewedBy: cleanStr(data.reviewedBy ?? existing.reviewedBy ?? '', 100),
      reviewedAt: cleanStr(data.reviewedAt ?? existing.reviewedAt ?? '', 40),
      expiresAt: cleanStr(data.expiresAt ?? existing.expiresAt ?? '', 20),
      updatedAt: serverTimestamp(),
    };

    await updateDoc(ref, patch);
    await writeAuditLog('BERITA_UPDATE', id, `${patch.title} (${status})`);
    return {
      success: true,
      data: { ...mapBeritaDoc(snap), ...patch },
      message: 'Artikel berhasil diperbarui.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fsReviewNews(id, payload = {}) {
  const path = `berita/${id}`;
  try {
    const ref = doc(db, 'berita', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { success: false, error: 'Artikel tidak ditemukan.' };
    }
    const existing = snap.data();
    const status = ['draft', 'menunggu_review', 'revisi', 'tayang', 'arsip'].includes(payload.status)
      ? payload.status
      : payload.action === 'approve'
        ? 'tayang'
        : payload.action === 'revise'
          ? 'revisi'
          : payload.action === 'archive'
            ? 'arsip'
            : existing.status;

    const patch = {
      status,
      isPublished: status === 'tayang',
      pinned: payload.pinned !== undefined ? Boolean(payload.pinned) : Boolean(existing.pinned),
      reviewNote: cleanStr(payload.reviewNote ?? existing.reviewNote ?? '', 500),
      reviewedBy: cleanStr(auth.currentUser?.displayName || auth.currentUser?.email || 'Admin', 100),
      reviewedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(ref, patch);
    await writeAuditLog('BERITA_REVIEW', id, `Status -> ${status}`);
    return {
      success: true,
      data: { ...mapBeritaDoc(snap), ...patch },
      message:
        status === 'tayang'
          ? 'Artikel disetujui & tayang di Website Profil.'
          : `Status artikel diubah ke "${status}".`,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fsDeleteNews(id) {
  const path = `berita/${id}`;
  try {
    await deleteDoc(doc(db, 'berita', id));
    await writeAuditLog('BERITA_DELETE', id, 'Artikel dihapus');
    return { success: true, message: 'Artikel berhasil dihapus.' };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
