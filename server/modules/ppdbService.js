/* ============================================================
   ppdbService.js — Unified PPDB Validation, Stateless QR Token,
   Per-Major Fee Config & Anti-Spam Helpers (Zero-DB Token Load)
   ============================================================ */

import crypto from 'crypto';
import { getSessionSecret } from '../authUtils.js';

export const ALLOWED_PPDB_MAJORS = ['TKR', 'TSM', 'TITL', 'DKV'];
export const ALLOWED_PPDB_TRACKS = ['Reguler', 'Prestasi'];
export const LEGACY_PPDB_TRACKS = ['Reguler', 'Prestasi', 'Kemitraan', 'Beasiswa'];
export const ACHIEVEMENT_LEVELS = ['Sekolah', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional'];
export const VALID_PPDB_STATUSES = new Set([
  'Menunggu Verifikasi',
  'Diterima',
  'Cadangan',
  'Ditolak',
]);

export const PPDB_PACKET_TTL_MS = 30 * 60 * 1000; // 30 minutes
export const PPDB_CHALLENGE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const OFFLINE_MARKER = '[LOKET_OFFLINE]';

export const MAJOR_FULL_NAMES = {
  TKR: 'Teknik Kendaraan Ringan',
  TSM: 'Teknik Sepeda Motor',
  TITL: 'Teknik Instalasi Tenaga Listrik',
  DKV: 'Desain Komunikasi Visual',
};

export const VALID_PPDB_WAVE_STATUSES = new Set(['dibuka', 'segera', 'ditutup']);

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

function hmacSign(payloadB64) {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

function timingSafeStrEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Stateless HMAC-SHA256 signed QR packet download token (0 DB reads/writes).
 */
export function signPpdbPacketToken(recordId, { ttlMs = PPDB_PACKET_TTL_MS } = {}) {
  const id = String(recordId || '').trim();
  if (!id) throw new Error('recordId diperlukan untuk membuat token PPDB.');
  const exp = Date.now() + Math.max(60 * 1000, Number(ttlMs) || PPDB_PACKET_TTL_MS);
  const payload = { p: 'ppdb_pkt', id, exp };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = hmacSign(encoded);
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyPpdbPacketToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, reason: 'invalid' };
  }
  const parts = token.trim().split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'invalid' };
  }
  const [encoded, providedSig] = parts;
  const expectedSig = hmacSign(encoded);
  if (!timingSafeStrEqual(providedSig, expectedSig)) {
    return { valid: false, reason: 'invalid' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || parsed.p !== 'ppdb_pkt' || !parsed.id || !parsed.exp) {
      return { valid: false, reason: 'invalid' };
    }
    if (Date.now() > Number(parsed.exp)) {
      return { valid: false, reason: 'expired', id: String(parsed.id) };
    }
    return {
      valid: true,
      id: String(parsed.id),
      expiresAt: new Date(Number(parsed.exp)).toISOString(),
    };
  } catch {
    return { valid: false, reason: 'invalid' };
  }
}

/**
 * Stateless lightweight human verification challenge (e.g. "4 + 3 = ?")
 * Prevents automated script submissions with zero DB overhead.
 */
export function createPpdbChallenge() {
  const a = crypto.randomInt(2, 10);
  const b = crypto.randomInt(1, 9);
  const answer = a + b;
  const exp = Date.now() + PPDB_CHALLENGE_TTL_MS;
  const jti = crypto.randomBytes(12).toString('base64url');
  const payload = { p: 'ppdb_chk', ans: answer, exp, jti };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = hmacSign(encoded);
  return {
    challengeToken: `${encoded}.${sig}`,
    question: `${a} + ${b}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyPpdbChallenge(challengeToken, providedAnswer, { consumedNonces = null } = {}) {
  if (typeof challengeToken !== 'string' || !challengeToken.includes('.')) {
    return { valid: false, error: 'Kode verifikasi tidak valid. Muat ulang halaman lalu coba lagi.' };
  }
  const parts = challengeToken.trim().split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Kode verifikasi tidak valid. Muat ulang halaman lalu coba lagi.' };
  }
  const [encoded, providedSig] = parts;
  const expectedSig = hmacSign(encoded);
  if (!timingSafeStrEqual(providedSig, expectedSig)) {
    return { valid: false, error: 'Verifikasi tidak cocok. Silakan muat ulang halaman.' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || parsed.p !== 'ppdb_chk' || typeof parsed.ans !== 'number') {
      return { valid: false, error: 'Verifikasi tidak valid.' };
    }
    const now = Date.now();
    const exp = Number(parsed.exp);
    if (!Number.isFinite(exp) || now > exp) {
      return { valid: false, error: 'Sesi formulir sudah kedaluwarsa. Silakan muat ulang soal verifikasi.' };
    }
    const cleanNum = Number(String(providedAnswer ?? '').trim());
    if (!Number.isFinite(cleanNum) || cleanNum !== parsed.ans) {
      return { valid: false, error: 'Jawaban hitungan verifikasi belum tepat. Coba hitung ulang ya.' };
    }
    if (consumedNonces instanceof Map && typeof parsed.jti === 'string' && parsed.jti) {
      if (consumedNonces.size > 5000) {
        for (const [k, expiry] of consumedNonces.entries()) {
          if (expiry <= now) consumedNonces.delete(k);
        }
        if (consumedNonces.size > 5000) {
          const oldest = consumedNonces.keys().next().value;
          if (oldest) consumedNonces.delete(oldest);
        }
      }
      const prevExp = consumedNonces.get(parsed.jti);
      if (prevExp && prevExp > now) {
        return { valid: false, error: 'Kode verifikasi sudah pernah digunakan. Silakan muat ulang soal baru.' };
      }
      consumedNonces.set(parsed.jti, exp);
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'Verifikasi tidak valid.' };
  }
}

/**
 * Normalizes Indonesian phone / WhatsApp numbers to consistent "08..." / digits format
 * for reliable validation and duplicate detection.
 */
export function normalizeIndonesianPhone(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) {
    return `0${digits}`;
  }
  return digits;
}

export function isValidIndonesianPhone(normalized) {
  return /^0\d{9,14}$/.test(String(normalized || ''));
}

export function normalizeMajorCode(raw) {
  const upper = String(raw || '').trim().toUpperCase();
  return ALLOWED_PPDB_MAJORS.includes(upper) ? upper : 'TKR';
}

export function normalizeTrack(raw, { allowLegacy = false } = {}) {
  const str = String(raw || '').trim();
  const list = allowLegacy ? LEGACY_PPDB_TRACKS : ALLOWED_PPDB_TRACKS;
  const match = list.find((t) => t.toLowerCase() === str.toLowerCase());
  return match || 'Reguler';
}

export function normalizeAchievementLevel(raw) {
  const str = String(raw || '').trim();
  const match = ACHIEVEMENT_LEVELS.find((lvl) => lvl.toLowerCase() === str.toLowerCase());
  return match || '';
}

function sanitizePipeValue(raw, maxLen = 160) {
  return String(raw || '')
    .replace(/\|/g, '/')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeProofValue(raw, maxLen = 300) {
  const cleaned = sanitizePipeValue(raw, maxLen);
  if (!cleaned) return '';
  if (/^(javascript|data|vbscript|file|blob):/i.test(cleaned)) {
    return '';
  }
  if (/^(\/\/|\/\\)/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

/**
 * Parses human-readable structured metadata stored in the existing `notes` column
 * of PpdbRegistration (zero breaking DB migration on Supabase/PostgreSQL).
 */
export function parsePpdbNotesMeta(rawNotes = '') {
  const raw = String(rawNotes || '').trim();
  const isOffline = raw.startsWith(OFFLINE_MARKER);
  const withoutMarker = raw.replace(/^\[LOKET_OFFLINE\]\s*/i, '').trim();

  const meta = {
    isOffline,
    fatherName: '',
    motherName: '',
    guardianJob: '',
    achievementTitle: '',
    achievementLevel: '',
    achievementProof: '',
    notes: '',
  };

  if (!withoutMarker) return meta;

  const freeParts = [];
  const segments = withoutMarker.split(/\s*\|\s*/);

  for (const segment of segments) {
    const part = segment.trim();
    if (!part) continue;

    let match = part.match(/^Nama Ayah:\s*(.*)$/i);
    if (match) {
      meta.fatherName = sanitizePipeValue(match[1], 100);
      continue;
    }

    match = part.match(/^Nama Ibu:\s*(.*)$/i);
    if (match) {
      meta.motherName = sanitizePipeValue(match[1], 100);
      continue;
    }

    match = part.match(/^Pekerjaan Wali:\s*(.*)$/i);
    if (match) {
      meta.guardianJob = sanitizePipeValue(match[1], 100);
      continue;
    }

    match = part.match(/^Prestasi\s*\(([^)]*)\):\s*(.*)$/i);
    if (match) {
      meta.achievementLevel = normalizeAchievementLevel(match[1]) || sanitizePipeValue(match[1], 40);
      meta.achievementTitle = sanitizePipeValue(match[2], 180);
      continue;
    }

    match = part.match(/^Prestasi:\s*(.*)$/i);
    if (match) {
      meta.achievementTitle = sanitizePipeValue(match[1], 180);
      continue;
    }

    match = part.match(/^(?:Bukti\/Link Piagam|Bukti Piagam):\s*(.*)$/i);
    if (match) {
      meta.achievementProof = sanitizeProofValue(match[1], 300);
      continue;
    }

    match = part.match(/^Catatan Panitia:\s*(.*)$/i);
    if (match) {
      const noteText = sanitizePipeValue(match[1], 400);
      if (noteText) freeParts.push(noteText);
      continue;
    }

    freeParts.push(part);
  }

  meta.notes = freeParts.join(' | ').trim().slice(0, 400);
  return meta;
}

/**
 * Serializes structured PPDB fields into the existing `notes` column while staying
 * human-readable inside Supabase Table Editor and backward-compatible with [LOKET_OFFLINE].
 */
export function encodePpdbNotesWithSource(cleanNotes = '', source = 'Online', meta = {}) {
  const parsedFromNotes = parsePpdbNotesMeta(cleanNotes);
  const src = String(source || '').toLowerCase() === 'offline' || parsedFromNotes.isOffline ? 'offline' : 'online';

  const fatherName = sanitizePipeValue(
    meta.fatherName !== undefined ? meta.fatherName : parsedFromNotes.fatherName,
    100
  );
  const motherName = sanitizePipeValue(
    meta.motherName !== undefined ? meta.motherName : parsedFromNotes.motherName,
    100
  );
  const guardianJob = sanitizePipeValue(
    meta.guardianJob !== undefined ? meta.guardianJob : parsedFromNotes.guardianJob,
    100
  );
  const achievementTitle = sanitizePipeValue(
    meta.achievementTitle !== undefined ? meta.achievementTitle : parsedFromNotes.achievementTitle,
    180
  );
  const achievementLevel =
    normalizeAchievementLevel(
      meta.achievementLevel !== undefined ? meta.achievementLevel : parsedFromNotes.achievementLevel
    ) ||
    sanitizePipeValue(
      meta.achievementLevel !== undefined ? meta.achievementLevel : parsedFromNotes.achievementLevel,
      40
    );
  const achievementProof = sanitizeProofValue(
    meta.achievementProof !== undefined ? meta.achievementProof : parsedFromNotes.achievementProof,
    300
  );
  const freeNote = sanitizePipeValue(
    meta.freeNotes !== undefined ? meta.freeNotes : parsedFromNotes.notes,
    400
  );

  const parts = [];
  if (fatherName) parts.push(`Nama Ayah: ${fatherName}`);
  if (motherName) parts.push(`Nama Ibu: ${motherName}`);
  if (guardianJob) parts.push(`Pekerjaan Wali: ${guardianJob}`);
  if (achievementTitle) {
    parts.push(
      achievementLevel
        ? `Prestasi (${achievementLevel}): ${achievementTitle}`
        : `Prestasi: ${achievementTitle}`
    );
  }
  if (achievementProof) parts.push(`Bukti/Link Piagam: ${achievementProof}`);
  if (freeNote) parts.push(`Catatan Panitia: ${freeNote}`);

  const body = parts.join(' | ');
  if (src === 'offline') {
    return body ? `${OFFLINE_MARKER} ${body}` : OFFLINE_MARKER;
  }
  return body || null;
}

/**
 * Validates and cleans PPDB registration input for both public online form and Admin offline counter.
 */
export function validatePpdbSubmission(body = {}, { isOfflineAdmin = false, consumedNonces = null } = {}) {
  if (!isOfflineAdmin) {
    const honeypot = String(body.website || body.company || '').trim();
    if (honeypot.length > 0) {
      return { valid: false, status: 400, error: 'Permintaan tidak valid.' };
    }
    const challengeCheck = verifyPpdbChallenge(body.challengeToken, body.challengeAnswer, { consumedNonces });
    if (!challengeCheck.valid) {
      return { valid: false, status: 400, error: challengeCheck.error };
    }
  }

  const name = String(body.name || '').trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 100) {
    return { valid: false, status: 400, error: 'Nama lengkap siswa harus diisi antara 3 sampai 100 huruf.' };
  }

  const rawGender = String(body.gender || '').trim().toUpperCase();
  if (!isOfflineAdmin && rawGender !== 'L' && rawGender !== 'P') {
    return { valid: false, status: 400, error: 'Silakan pilih jenis kelamin (Laki-laki atau Perempuan).' };
  }
  const gender = rawGender === 'P' ? 'P' : 'L';

  const schoolOrigin = String(body.schoolOrigin || '').trim().replace(/\s+/g, ' ');
  if (schoolOrigin.length < 3 || schoolOrigin.length > 120) {
    return { valid: false, status: 400, error: 'Asal sekolah (SMP/MTs) wajib diisi dengan jelas (minimal 3 huruf).' };
  }

  const majorChoice = String(body.majorChoice || '').trim().toUpperCase();
  if (!ALLOWED_PPDB_MAJORS.includes(majorChoice)) {
    return { valid: false, status: 400, error: 'Silakan pilih salah satu jurusan yang tersedia (TKR, TSM, TITL, atau DKV).' };
  }

  const rawTrack = String(body.track || '').trim();
  const matchedTrack = ALLOWED_PPDB_TRACKS.find((t) => t.toLowerCase() === rawTrack.toLowerCase());
  if (!isOfflineAdmin && !matchedTrack) {
    return { valid: false, status: 400, error: 'Silakan pilih jalur pendaftaran (Reguler atau Prestasi).' };
  }
  const track = matchedTrack || 'Reguler';

  const parsedFallback = parsePpdbNotesMeta(body.notes || '');
  const fatherName = sanitizePipeValue(
    body.fatherName !== undefined ? body.fatherName : parsedFallback.fatherName,
    100
  );
  const motherName = sanitizePipeValue(
    body.motherName !== undefined ? body.motherName : parsedFallback.motherName,
    100
  );
  const guardianJob = sanitizePipeValue(
    body.guardianJob !== undefined ? body.guardianJob : parsedFallback.guardianJob,
    100
  );

  if (!isOfflineAdmin) {
    if (fatherName.length < 2) {
      return { valid: false, status: 400, error: 'Nama ayah kandung / wali wajib diisi (minimal 2 huruf).' };
    }
    if (motherName.length < 2) {
      return { valid: false, status: 400, error: 'Nama ibu kandung / wali wajib diisi (minimal 2 huruf).' };
    }
    if (guardianJob.length < 2) {
      return { valid: false, status: 400, error: 'Pekerjaan orang tua / wali wajib diisi (minimal 2 huruf).' };
    }
  }

  let achievementTitle = '';
  let achievementLevel = '';
  let achievementProof = '';
  if (track === 'Prestasi') {
    achievementTitle = sanitizePipeValue(
      body.achievementTitle !== undefined ? body.achievementTitle : parsedFallback.achievementTitle,
      180
    );
    const rawLevel =
      body.achievementLevel !== undefined ? body.achievementLevel : parsedFallback.achievementLevel;
    achievementLevel = normalizeAchievementLevel(rawLevel);
    achievementProof = sanitizeProofValue(
      body.achievementProof !== undefined ? body.achievementProof : parsedFallback.achievementProof,
      300
    );

    if (!isOfflineAdmin) {
      if (achievementTitle.length < 3) {
        return {
          valid: false,
          status: 400,
          error: 'Karena memilih jalur Prestasi, tuliskan jenis atau nama prestasi / lomba yang diraih.',
        };
      }
      if (!achievementLevel) {
        return {
          valid: false,
          status: 400,
          error: 'Silakan pilih tingkat prestasi (Sekolah, Kecamatan, Kabupaten, Provinsi, atau Nasional).',
        };
      }
    } else if (!achievementLevel && rawLevel) {
      achievementLevel = sanitizePipeValue(rawLevel, 40);
    }
  }

  const phoneStudent = normalizeIndonesianPhone(body.phoneStudent);
  if (!isValidIndonesianPhone(phoneStudent)) {
    return {
      valid: false,
      status: 400,
      error: 'Nomor WhatsApp siswa belum valid. Pastikan berisi 10 sampai 15 angka dimulai dari 08.',
    };
  }

  const rawParentPhone = String(body.phoneParent || '').trim();
  let phoneParent = '-';
  if (rawParentPhone && rawParentPhone !== '-') {
    const normParent = normalizeIndonesianPhone(rawParentPhone);
    if (!isValidIndonesianPhone(normParent)) {
      return {
        valid: false,
        status: 400,
        error: 'Nomor WhatsApp orang tua belum valid. Pastikan berisi 10 sampai 15 angka dimulai dari 08.',
      };
    }
    phoneParent = normParent;
  }

  const address = String(body.address || '').trim().replace(/\s+/g, ' ');
  if (address.length < 5 || address.length > 260) {
    return {
      valid: false,
      status: 400,
      error: 'Alamat tempat tinggal wajib diisi (minimal 5 huruf, maksimal 260 huruf).',
    };
  }

  const rawNisn = String(body.nisn || '').trim();
  if (rawNisn && !/^\d{10}$/.test(rawNisn)) {
    return {
      valid: false,
      status: 400,
      error: 'NISN harus terdiri dari tepat 10 digit angka.',
    };
  }
  const nisn = rawNisn || null;
  const rawEmail = String(body.email || '').trim().slice(0, 120);
  if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return {
      valid: false,
      status: 400,
      error: 'Format alamat email belum valid.',
    };
  }
  const email = rawEmail || null;
  const freeNotes = sanitizePipeValue(parsedFallback.notes, 400);

  return {
    valid: true,
    data: {
      name,
      gender,
      schoolOrigin,
      majorChoice,
      track,
      phoneStudent,
      phoneParent,
      address,
      nisn,
      email,
      fatherName,
      motherName,
      guardianJob,
      achievementTitle,
      achievementLevel,
      achievementProof,
      notes: freeNotes,
    },
  };
}

/**
 * Generates collision-resistant 5-digit PPDB registration numbers (e.g. PPDB-2026-48291).
 */
export async function generateUniqueRegNumber(year, existsCheckFn) {
  const safeYear = Number(year) || new Date().getFullYear();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const suffix = crypto.randomInt(10000, 100000);
    const candidate = `PPDB-${safeYear}-${suffix}`;
    if (typeof existsCheckFn !== 'function') return candidate;
    const exists = await existsCheckFn(candidate);
    if (!exists) return candidate;
  }
  const fallback = String(Date.now()).slice(-6);
  return `PPDB-${safeYear}-${fallback}`;
}

export function decodePpdbRecord(record) {
  if (!record) return null;
  const rawNotes = String(record.notes || '');
  const meta = parsePpdbNotesMeta(rawNotes);
  const isOffline = meta.isOffline || String(record.source || '').toLowerCase() === 'offline';
  const ts =
    record.createdAt instanceof Date
      ? record.createdAt.toISOString()
      : record.timestamp || record.createdAt || new Date().toISOString();

  return {
    id: record.id,
    regNumber: record.regNumber,
    name: record.name,
    nisn: record.nisn || '',
    gender: record.gender === 'P' ? 'P' : 'L',
    schoolOrigin: record.schoolOrigin || '-',
    majorChoice: normalizeMajorCode(record.majorChoice),
    majorName: MAJOR_FULL_NAMES[normalizeMajorCode(record.majorChoice)] || record.majorChoice,
    phoneStudent: record.phoneStudent || '-',
    phoneParent: record.phoneParent || '-',
    email: record.email || '',
    address: record.address || '-',
    track: normalizeTrack(record.track, { allowLegacy: true }),
    status: record.status || 'Menunggu Verifikasi',
    fatherName: meta.fatherName || '',
    motherName: meta.motherName || '',
    guardianJob: meta.guardianJob || '',
    achievementTitle: meta.achievementTitle || '',
    achievementLevel: meta.achievementLevel || '',
    achievementProof: meta.achievementProof || '',
    notes: meta.notes || '',
    source: isOffline ? 'Offline' : 'Online',
    timestamp: ts,
  };
}

function sanitizeTutorialUrl(raw) {
  const trimmed = String(raw || '').trim().slice(0, 400);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function sanitizePpdbConfig(input = {}, baseConfig = DEFAULT_PPDB_CONFIG) {
  const base = baseConfig && typeof baseConfig === 'object' ? baseConfig : DEFAULT_PPDB_CONFIG;

  const ppdbOpen = input.ppdbOpen !== undefined ? Boolean(input.ppdbOpen) : Boolean(base.ppdbOpen);
  const ppdbYear = String(input.ppdbYear !== undefined ? input.ppdbYear : base.ppdbYear || '2026/2027')
    .trim()
    .slice(0, 20) || '2026/2027';

  const ppdbContactWhatsapp = normalizeIndonesianPhone(
    input.ppdbContactWhatsapp !== undefined ? input.ppdbContactWhatsapp : base.ppdbContactWhatsapp
  ) || DEFAULT_PPDB_CONFIG.ppdbContactWhatsapp;

  const ppdbAnnouncementTitle = String(
    input.ppdbAnnouncementTitle !== undefined
      ? input.ppdbAnnouncementTitle
      : base.ppdbAnnouncementTitle || DEFAULT_PPDB_CONFIG.ppdbAnnouncementTitle
  )
    .trim()
    .slice(0, 160) || DEFAULT_PPDB_CONFIG.ppdbAnnouncementTitle;

  const ppdbAnnouncementBody = String(
    input.ppdbAnnouncementBody !== undefined
      ? input.ppdbAnnouncementBody
      : base.ppdbAnnouncementBody || DEFAULT_PPDB_CONFIG.ppdbAnnouncementBody
  )
    .trim()
    .slice(0, 1200);

  const ppdbServiceHours = String(
    input.ppdbServiceHours !== undefined
      ? input.ppdbServiceHours
      : base.ppdbServiceHours || DEFAULT_PPDB_CONFIG.ppdbServiceHours
  )
    .trim()
    .slice(0, 220);

  const ppdbVerificationNote = String(
    input.ppdbVerificationNote !== undefined
      ? input.ppdbVerificationNote
      : base.ppdbVerificationNote || DEFAULT_PPDB_CONFIG.ppdbVerificationNote
  )
    .trim()
    .slice(0, 500);

  const rawWaves = Array.isArray(input.ppdbWaves)
    ? input.ppdbWaves
    : Array.isArray(base.ppdbWaves)
      ? base.ppdbWaves
      : DEFAULT_PPDB_CONFIG.ppdbWaves;

  const ppdbWaves = rawWaves
    .slice(0, 6)
    .map((wave, idx) => {
      const name = String(wave?.name || '').trim().slice(0, 80);
      const dateRange = String(wave?.dateRange || '').trim().slice(0, 100);
      const note = String(wave?.note || '').trim().slice(0, 200);
      const rawStatus = String(wave?.status || 'segera').trim().toLowerCase();
      const status = VALID_PPDB_WAVE_STATUSES.has(rawStatus) ? rawStatus : 'segera';
      return {
        id: String(wave?.id || `wave-${idx + 1}`).slice(0, 40),
        name,
        dateRange,
        note,
        status,
      };
    })
    .filter((wave) => wave.name.length > 0 && wave.dateRange.length > 0);

  const ppdbClosedMessage = String(
    input.ppdbClosedMessage !== undefined ? input.ppdbClosedMessage : base.ppdbClosedMessage || DEFAULT_PPDB_CONFIG.ppdbClosedMessage
  )
    .trim()
    .slice(0, 400);

  const ppdbAcceptanceNote = String(
    input.ppdbAcceptanceNote !== undefined ? input.ppdbAcceptanceNote : base.ppdbAcceptanceNote || DEFAULT_PPDB_CONFIG.ppdbAcceptanceNote
  )
    .trim()
    .slice(0, 600);

  const rawReq = Array.isArray(input.ppdbRequirements)
    ? input.ppdbRequirements
    : Array.isArray(base.ppdbRequirements)
      ? base.ppdbRequirements
      : DEFAULT_PPDB_CONFIG.ppdbRequirements;

  const ppdbRequirements = rawReq
    .map((line) => String(line || '').trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, 12);

  const inputFees = input.ppdbFeesByMajor && typeof input.ppdbFeesByMajor === 'object'
    ? input.ppdbFeesByMajor
    : {};
  const baseFees = base.ppdbFeesByMajor && typeof base.ppdbFeesByMajor === 'object'
    ? base.ppdbFeesByMajor
    : DEFAULT_PPDB_CONFIG.ppdbFeesByMajor;

  const ppdbFeesByMajor = {};
  for (const code of ALLOWED_PPDB_MAJORS) {
    const incoming = inputFees[code] || baseFees[code] || DEFAULT_PPDB_CONFIG.ppdbFeesByMajor[code];
    const rawItems = Array.isArray(incoming?.items)
      ? incoming.items
      : DEFAULT_PPDB_CONFIG.ppdbFeesByMajor[code].items;

    const cleanItems = rawItems
      .slice(0, 20)
      .map((item, idx) => {
        const label = String(item?.label || '').trim().slice(0, 120);
        const amount = Math.max(0, Math.min(100000000, Math.round(Number(item?.amount) || 0)));
        const note = String(item?.note || '').trim().slice(0, 120);
        return {
          id: String(item?.id || `${code.toLowerCase()}-${idx + 1}`).slice(0, 40),
          label,
          amount,
          note,
        };
      })
      .filter((item) => item.label.length > 0);

    ppdbFeesByMajor[code] = {
      majorCode: code,
      majorName: MAJOR_FULL_NAMES[code],
      paymentNote: String(
        incoming?.paymentNote !== undefined
          ? incoming.paymentNote
          : DEFAULT_PPDB_CONFIG.ppdbFeesByMajor[code].paymentNote
      )
        .trim()
        .slice(0, 240),
      items: cleanItems,
    };
  }

  const rawVideos = input.ppdbTutorialVideos && typeof input.ppdbTutorialVideos === 'object'
    ? input.ppdbTutorialVideos
    : base.ppdbTutorialVideos && typeof base.ppdbTutorialVideos === 'object'
      ? base.ppdbTutorialVideos
      : DEFAULT_PPDB_CONFIG.ppdbTutorialVideos;

  const ppdbTutorialVideos = {
    youtube: sanitizeTutorialUrl(
      input.ppdbTutorialVideos?.youtube !== undefined
        ? input.ppdbTutorialVideos.youtube
        : rawVideos?.youtube
    ),
    instagram: sanitizeTutorialUrl(
      input.ppdbTutorialVideos?.instagram !== undefined
        ? input.ppdbTutorialVideos.instagram
        : rawVideos?.instagram
    ),
    tiktok: sanitizeTutorialUrl(
      input.ppdbTutorialVideos?.tiktok !== undefined
        ? input.ppdbTutorialVideos.tiktok
        : rawVideos?.tiktok
    ),
  };

  return {
    ppdbOpen,
    ppdbYear,
    ppdbContactWhatsapp,
    ppdbAnnouncementTitle,
    ppdbAnnouncementBody,
    ppdbServiceHours,
    ppdbVerificationNote,
    ppdbWaves: ppdbWaves.length > 0 ? ppdbWaves : DEFAULT_PPDB_CONFIG.ppdbWaves,
    ppdbClosedMessage,
    ppdbAcceptanceNote,
    ppdbRequirements: ppdbRequirements.length > 0 ? ppdbRequirements : DEFAULT_PPDB_CONFIG.ppdbRequirements,
    ppdbFeesByMajor,
    ppdbTutorialVideos,
  };
}

export function getFeeBreakdownForMajor(ppdbConfig, majorCode) {
  const code = normalizeMajorCode(majorCode);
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
