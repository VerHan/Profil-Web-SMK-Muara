/* ============================================================
   bridgeService.js — Server-to-Server API Bridge (Web Profil <-> SIA)
   Handles secure decoupled communication when Web Profil and SIA
   live in separate repositories & separate databases:
   1. SIA -> Web Profil: Forward teacher public article drafts to
      Portal Control Unit review queue (strictly locked to
      visibility='publik' & status='menunggu_review').
   2. Web Profil -> SIA: Expose accepted PPDB registrants via
      authenticated server-to-server pull so SIA Admin can import
      new Grade X students cleanly.
   ============================================================ */

import crypto from 'crypto';
import express from 'express';
import {
  buildAutoExcerpt,
  decodeEditorialRecord,
  encodeEditorialContent,
  getTodayJakartaYMD,
  normalizeDateYMD,
  normalizeEditorialCategory,
  normalizeEditorialGallery,
  normalizeMajorTag,
  sanitizeEditorialImageUrl,
} from './editorialService.js';
import { isPrivateOrBlockedHost } from '../authUtils.js';
import { decodePpdbRecord } from './ppdbService.js';

export const MIN_BRIDGE_SECRET_LENGTH = 16;
const BRIDGE_TIMEOUT_MS = 5000;

export function getBridgeSecret(env = process.env) {
  return typeof env?.PORTAL_SYNC_SECRET === 'string' ? env.PORTAL_SYNC_SECRET.trim() : '';
}

export function isBridgeSecretValid(secret) {
  return typeof secret === 'string' && secret.trim().length >= MIN_BRIDGE_SECRET_LENGTH;
}

/**
 * Constant-time comparison of SHA-256 digests so unequal header lengths
 * never leak information via timing side-channels.
 */
export function verifyBridgeSecretHeader(providedHeader, expectedSecret) {
  const provided = typeof providedHeader === 'string' ? providedHeader.trim() : '';
  const expected = typeof expectedSecret === 'string' ? expectedSecret.trim() : '';
  if (!provided || !isBridgeSecretValid(expected)) return false;

  const digestA = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Validates outbound PORTAL_BRIDGE_URL to prevent SSRF / credential leakage.
 */
export function validateBridgeTargetUrl(rawUrl, { isProduction = process.env.NODE_ENV === 'production' } = {}) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) {
    return { valid: false, configured: false, url: '', error: 'PORTAL_BRIDGE_URL belum diset.' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, configured: true, url: '', error: 'Format PORTAL_BRIDGE_URL tidak valid.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, configured: true, url: '', error: 'PORTAL_BRIDGE_URL hanya mendukung https:// atau http://.' };
  }
  if (isProduction && parsed.protocol !== 'https:') {
    return { valid: false, configured: true, url: '', error: 'Di mode produksi, PORTAL_BRIDGE_URL wajib menggunakan HTTPS.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, configured: true, url: '', error: 'PORTAL_BRIDGE_URL tidak boleh mengandung kredensial.' };
  }
  if (isPrivateOrBlockedHost(parsed.hostname, { allowLocalhostInDev: !isProduction })) {
    return { valid: false, configured: true, url: '', error: 'Host tujuan bridge tidak diizinkan demi keamanan jaringan.' };
  }

  const normalizedOriginAndBasePath = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  return { valid: true, configured: true, url: normalizedOriginAndBasePath };
}

/**
 * Sanitizes incoming article submission from SIA Bridge.
 * Hard-locks visibility='publik', status='menunggu_review', and pinned=false
 * so a remote SIA submission can NEVER bypass Web Profil Admin moderation
 * or leak internal notices.
 */
export function prepareBridgeEditorialPayload(body = {}) {
  if (!body || typeof body !== 'object') {
    return { valid: false, statusCode: 400, error: 'Payload artikel bridge tidak valid.' };
  }

  const title = String(body.title || '').trim().replace(/\s+/g, ' ');
  const content = String(body.content || '').trim();
  if (title.length < 5 || title.length > 180) {
    return { valid: false, statusCode: 400, error: 'Judul artikel harus 5–180 karakter.' };
  }
  if (content.length < 20 || content.length > 20000) {
    return { valid: false, statusCode: 400, error: 'Isi artikel minimal 20 karakter.' };
  }

  const category = normalizeEditorialCategory(body.category, 'publik');
  const majorTag = normalizeMajorTag(body.majorTag);
  const date = normalizeDateYMD(body.date, getTodayJakartaYMD());

  if (Array.isArray(body.gallery) && body.gallery.length > 3) {
    return { valid: false, statusCode: 400, error: 'Maksimal 3 foto per kiriman artikel.' };
  }
  if (body.image && typeof body.image === 'string' && body.image.trim() && !sanitizeEditorialImageUrl(body.image)) {
    return { valid: false, statusCode: 400, error: 'Format atau ukuran foto sampul tidak valid.' };
  }
  if (Array.isArray(body.gallery)) {
    for (const entry of body.gallery) {
      const url = typeof entry === 'string' ? entry : entry?.url;
      if (url && !sanitizeEditorialImageUrl(url)) {
        return { valid: false, statusCode: 400, error: 'Format atau ukuran salah satu foto galeri tidak valid.' };
      }
    }
  }

  const gallery = normalizeEditorialGallery(body.gallery, body.image);
  const coverImage = gallery[0]?.url || null;
  const author = String(body.author || 'Guru SIA').trim().slice(0, 80) || 'Guru SIA';
  const authorRoleLabel = String(body.authorRoleLabel || 'Kiriman SIA').trim().slice(0, 60) || 'Kiriman SIA';
  const authorUserId = body.authorUserId ? String(body.authorUserId).trim().slice(0, 80) : null;
  const excerpt = buildAutoExcerpt(content, body.excerpt || '');

  const encodedContent = encodeEditorialContent(content, {
    visibility: 'publik',
    audience: 'semua',
    status: 'menunggu_review',
    majorTag,
    pinned: false,
    expiresAt: null,
    authorUserId,
    authorRoleLabel,
    reviewNote: '',
    reviewedBy: null,
    reviewedAt: null,
    gallery,
    coverImage,
  });

  return {
    valid: true,
    externalId: body.externalId ? String(body.externalId).trim().slice(0, 80) : null,
    dbFields: {
      title,
      excerpt,
      content: encodedContent,
      category,
      author,
      date,
      image: coverImage,
      isPublished: false,
    },
  };
}

/**
 * Projects a PPDB registration into the minimal read-only DTO for SIA student import.
 */
export function toBridgeAcceptedPpdbDto(rawRecord) {
  const decoded = decodePpdbRecord(rawRecord);
  if (!decoded) return null;
  return {
    id: decoded.id,
    regNumber: decoded.regNumber,
    name: decoded.name,
    nisn: decoded.nisn || null,
    gender: decoded.gender === 'P' ? 'P' : 'L',
    schoolOrigin: decoded.schoolOrigin || '-',
    majorChoice: decoded.majorChoice,
    track: decoded.track || 'Reguler',
    fatherName: decoded.fatherName || '',
    motherName: decoded.motherName || '',
    guardianJob: decoded.guardianJob || '',
    achievementTitle: decoded.achievementTitle || '',
    achievementLevel: decoded.achievementLevel || '',
    achievementProof: decoded.achievementProof || '',
    phoneStudent: decoded.phoneStudent || '',
    phoneParent: decoded.phoneParent || '',
    address: decoded.address || '',
    status: decoded.status,
    source: decoded.source || 'Online',
    createdAt: decoded.timestamp || decoded.createdAt || null,
  };
}

export function requireBridgeAuth(req, res, next) {
  const expected = getBridgeSecret();
  if (!isBridgeSecretValid(expected)) {
    return res.status(503).json({
      success: false,
      error: 'API Bridge belum diaktifkan (PORTAL_SYNC_SECRET belum dikonfigurasi di server).',
    });
  }
  const provided =
    req.headers['x-portal-sync-key'] ||
    (String(req.headers.authorization || '').startsWith('Bearer ')
      ? String(req.headers.authorization).slice(7)
      : '');
  if (!verifyBridgeSecretHeader(provided, expected)) {
    return res.status(401).json({
      success: false,
      error: 'Otorisasi API Bridge ditolak.',
    });
  }
  next();
}

/**
 * Outbound SIA -> Web Profil: forward public article draft for moderation.
 * Never throws; returns structured sync status so local SIA persistence stays resilient.
 */
export async function forwardEditorialDraftToPortal(article, env = process.env) {
  const secret = getBridgeSecret(env);
  const targetCheck = validateBridgeTargetUrl(env?.PORTAL_BRIDGE_URL, {
    isProduction: env?.NODE_ENV === 'production',
  });
  if (!targetCheck.configured || !isBridgeSecretValid(secret)) {
    return { attempted: false, synced: false, reason: 'bridge_not_configured' };
  }
  if (!targetCheck.valid) {
    return { attempted: false, synced: false, reason: 'invalid_bridge_url', error: targetCheck.error };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BRIDGE_TIMEOUT_MS);
  try {
    const res = await fetch(`${targetCheck.url}/api/bridge/editorial-submission`, {
      method: 'POST',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Portal-Sync-Key': secret,
      },
      body: JSON.stringify({
        externalId: article.id,
        title: article.title,
        excerpt: article.excerpt,
        content: article.content,
        category: article.category,
        majorTag: article.majorTag,
        date: article.date,
        author: article.author,
        authorUserId: article.authorUserId,
        authorRoleLabel: article.authorRoleLabel,
        image: article.image,
        gallery: article.gallery,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data?.success === false) {
      return {
        attempted: true,
        synced: false,
        status: res.status,
        error: data?.error || 'Web Profil menolak sinkronisasi draf.',
      };
    }
    return {
      attempted: true,
      synced: true,
      portalArticleId: data?.data?.id || null,
    };
  } catch (err) {
    return {
      attempted: true,
      synced: false,
      error: err?.name === 'AbortError' ? 'Timeout menghubungi API Web Profil.' : 'Gagal menghubungi API Web Profil.',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Outbound SIA -> Web Profil: pull accepted PPDB candidates over HTTPS bridge.
 */
export async function fetchAcceptedPpdbFromPortal(env = process.env) {
  const secret = getBridgeSecret(env);
  const targetCheck = validateBridgeTargetUrl(env?.PORTAL_BRIDGE_URL, {
    isProduction: env?.NODE_ENV === 'production',
  });
  if (!targetCheck.configured || !isBridgeSecretValid(secret)) {
    return { configured: false, success: false, error: 'PORTAL_BRIDGE_URL atau PORTAL_SYNC_SECRET belum dikonfigurasi.' };
  }
  if (!targetCheck.valid) {
    return { configured: true, success: false, error: targetCheck.error };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BRIDGE_TIMEOUT_MS);
  try {
    const res = await fetch(`${targetCheck.url}/api/bridge/ppdb-accepted`, {
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        'X-Portal-Sync-Key': secret,
      },
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      return {
        configured: true,
        success: false,
        error: payload?.error || `Gagal mengambil data PPDB dari Web Profil (HTTP ${res.status}).`,
      };
    }
    return {
      configured: true,
      success: true,
      data: Array.isArray(payload.data) ? payload.data : [],
      summary: payload.summary || null,
    };
  } catch (err) {
    return {
      configured: true,
      success: false,
      error: err?.name === 'AbortError' ? 'Timeout menghubungi Web Profil.' : 'Gagal menghubungi Web Profil.',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Express router mounted at /api/bridge on the Web Profil (and monolithic preview) backend.
 */
export function createBridgeRouter({
  prisma = null,
  getMockBeritaList = null,
  addMockBerita = null,
  getMockPpdbList = null,
  logAudit = async () => {},
} = {}) {
  const router = express.Router();
  router.use('/bridge', requireBridgeAuth);

  router.get('/bridge/health', (req, res) => {
    res.json({
      success: true,
      service: 'smk-mu4ra-portal-bridge',
      mode: prisma ? 'prisma' : 'memory',
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/bridge/editorial-submission', async (req, res) => {
    const prepared = prepareBridgeEditorialPayload(req.body || {});
    if (!prepared.valid) {
      return res.status(prepared.statusCode || 400).json({ success: false, error: prepared.error });
    }
    try {
      const { dbFields } = prepared;
      if (prisma) {
        const created = await prisma.berita.create({
          data: {
            title: dbFields.title,
            excerpt: dbFields.excerpt,
            content: dbFields.content,
            category: dbFields.category,
            author: dbFields.author,
            date: new Date(`${dbFields.date}T00:00:00.000Z`),
            image: dbFields.image,
            isPublished: false,
          },
        });
        const decoded = decodeEditorialRecord(created);
        await logAudit(req, {
          action: 'BRIDGE_EDITORIAL_RECEIVE',
          target: decoded.title,
          detail: { id: decoded.id, externalId: prepared.externalId, category: decoded.category },
        });
        return res.json({
          success: true,
          data: decoded,
          message: 'Draf artikel dari SIA berhasil masuk ke Antrean Review Portal Control Unit.',
        });
      }

      if (typeof addMockBerita === 'function') {
        const created = addMockBerita(dbFields);
        return res.json({
          success: true,
          data: decodeEditorialRecord(created),
          message: 'Draf artikel dari SIA berhasil masuk ke Antrean Review Portal Control Unit.',
        });
      }

      return res.status(501).json({ success: false, error: 'Storage artikel bridge tidak tersedia.' });
    } catch (err) {
      console.error('[Bridge] editorial-submission error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Terjadi gangguan saat menyimpan draf artikel.' });
    }
  });

  router.get('/bridge/ppdb-accepted', async (req, res) => {
    try {
      const limitNum = Math.min(500, Math.max(1, Number(req.query.limit) || 250));
      let allRows = [];
      if (prisma) {
        allRows = await prisma.ppdbRegistration.findMany({
          orderBy: { createdAt: 'desc' },
          take: limitNum,
        });
      } else if (typeof getMockPpdbList === 'function') {
        allRows = getMockPpdbList().slice(0, limitNum);
      }

      const summary = {
        total: allRows.length,
        pending: allRows.filter((r) => r.status === 'Menunggu Verifikasi').length,
        accepted: allRows.filter((r) => r.status === 'Diterima').length,
        waitlist: allRows.filter((r) => r.status === 'Cadangan').length,
        rejected: allRows.filter((r) => r.status === 'Ditolak').length,
      };

      const accepted = allRows
        .filter((r) => r.status === 'Diterima')
        .map(toBridgeAcceptedPpdbDto)
        .filter(Boolean);

      await logAudit(req, {
        action: 'BRIDGE_PPDB_PULL',
        target: 'ppdb-accepted',
        detail: { count: accepted.length, limit: limitNum },
      });

      return res.json({
        success: true,
        data: accepted,
        summary,
      });
    } catch (err) {
      console.error('[Bridge] ppdb-accepted error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Terjadi gangguan saat mengambil data PPDB.' });
    }
  });

  // Search ALL intake applicants (including 'Menunggu Verifikasi') by regNumber or name
  // for the decoupled Verifikator PPDB app. Never returns NIK/KK or scan blobs.
  router.get('/bridge/ppdb-search', async (req, res) => {
    try {
      const qRaw = String(req.query.q || '').trim().toLowerCase().slice(0, 80);
      const statusFilter = String(req.query.status || 'all').trim();
      const limitNum = Math.min(100, Math.max(1, Number(req.query.limit) || 40));

      let allRows = [];
      if (prisma) {
        allRows = await prisma.ppdbRegistration.findMany({
          orderBy: { createdAt: 'desc' },
          take: 500,
        });
      } else if (typeof getMockPpdbList === 'function') {
        allRows = getMockPpdbList().slice(0, 500);
      }

      const filtered = allRows
        .filter((row) => {
          if (statusFilter && statusFilter !== 'all' && row.status !== statusFilter) {
            return false;
          }
          if (!qRaw) return true;
          const hay = [row.regNumber, row.name, row.schoolOrigin, row.majorChoice]
            .map((v) => String(v || '').toLowerCase())
            .join(' ');
          return hay.includes(qRaw);
        })
        .slice(0, limitNum)
        .map(toBridgeAcceptedPpdbDto)
        .filter(Boolean);

      await logAudit(req, {
        action: 'BRIDGE_PPDB_SEARCH',
        target: 'ppdb-search',
        detail: { count: filtered.length, hasQuery: Boolean(qRaw), limit: limitNum },
      });

      return res.json({
        success: true,
        data: filtered,
        totalMatched: filtered.length,
      });
    } catch (err) {
      console.error('[Bridge] ppdb-search error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Terjadi gangguan saat mencari data pendaftar PPDB.' });
    }
  });

  return router;
}

/**
 * Outbound Verifikator -> Web Profil: search intake applicants across all statuses.
 * Used once Web Profil and Verifikator PPDB are split into two separate deployments.
 */
export async function searchIntakePpdbFromPortal(queryText = '', { status = 'all', limit = 40 } = {}, env = process.env) {
  const secret = getBridgeSecret(env);
  const targetCheck = validateBridgeTargetUrl(env?.PORTAL_BRIDGE_URL, {
    isProduction: env?.NODE_ENV === 'production',
  });
  if (!targetCheck.configured || !isBridgeSecretValid(secret)) {
    return { configured: false, success: false, error: 'PORTAL_BRIDGE_URL atau PORTAL_SYNC_SECRET belum dikonfigurasi.' };
  }
  if (!targetCheck.valid) {
    return { configured: true, success: false, error: targetCheck.error };
  }

  const params = new URLSearchParams();
  if (queryText) params.set('q', String(queryText).trim().slice(0, 80));
  if (status) params.set('status', String(status).trim());
  params.set('limit', String(Math.min(100, Math.max(1, Number(limit) || 40))));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BRIDGE_TIMEOUT_MS);
  try {
    const res = await fetch(`${targetCheck.url}/api/bridge/ppdb-search?${params.toString()}`, {
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        'X-Portal-Sync-Key': secret,
      },
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      return {
        configured: true,
        success: false,
        error: payload?.error || `Gagal mencari data PPDB dari Web Profil (HTTP ${res.status}).`,
      };
    }
    return {
      configured: true,
      success: true,
      data: Array.isArray(payload.data) ? payload.data : [],
    };
  } catch (err) {
    return {
      configured: true,
      success: false,
      error: err?.name === 'AbortError' ? 'Timeout menghubungi Web Profil.' : 'Gagal menghubungi Web Profil.',
    };
  } finally {
    clearTimeout(timer);
  }
}
