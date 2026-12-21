/* ============================================================
   portalBackend.js — Standalone Backend for Web Profil & SPMB
   Dijalankan secara terisolasi pada Repo Web Profil (zero tabel &
   zero endpoint data siswa/guru/nilai/absensi SIA).
   Mendukung PostgreSQL/Supabase via Prisma (schema.web-profil.prisma)
   maupun fallback memori saat preview lokal tanpa DATABASE_URL.
   ============================================================ */

import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import {
  attachAuth,
  buildUserCapabilities,
  clearSessionCookie,
  createCorsOptions,
  createRateLimiter,
  getClientIp,
  hashPassword,
  hashPasswordAsync,
  normalizeRole,
  requireRole,
  securityHeadersMiddleware,
  setAuthNoStoreHeaders,
  setSessionCookie,
  signToken,
  verifyPasswordAsync,
} from '../authUtils.js';
import { createAuditLogger, createTokenVersionGuard } from './auditService.js';
import {
  createPpdbChallenge,
  decodePpdbRecord,
  DEFAULT_PPDB_CONFIG,
  encodePpdbNotesWithSource,
  generateUniqueRegNumber,
  getFeeBreakdownForMajor,
  isValidIndonesianPhone,
  normalizeIndonesianPhone,
  normalizeMajorCode,
  normalizeTrack,
  sanitizePpdbConfig,
  signPpdbPacketToken,
  VALID_PPDB_STATUSES,
  validatePpdbSubmission,
  verifyPpdbPacketToken,
} from './ppdbService.js';
import {
  applyEditorialReviewAction,
  computeEditorialCounts,
  decodeEditorialRecord,
  getEditorialCapabilities,
  isVisibleToPublic,
  sortEditorialList,
  toPublicArticleView,
  validateAndPrepareEditorialPayload,
} from './editorialService.js';
import { createBridgeRouter } from './bridgeService.js';
import { MOCK_NEWS } from '../../src/services/mockData.js';

const PORTAL_ALLOWED_ROLES = new Set(['admin', 'staff']);
const newId = () => crypto.randomUUID();
const DUMMY_PASSWORD_HASH = hashPassword(crypto.randomBytes(24).toString('hex'));

function isValidCronSecretBearer(authHeader) {
  const secret = typeof process.env.CRON_SECRET === 'string' ? process.env.CRON_SECRET.trim() : '';
  if (!secret || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const provided = authHeader.slice(7).trim();
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(secret, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function buildSafePortalUser(rawUser) {
  const role = normalizeRole(rawUser.role);
  const roles = Array.isArray(rawUser.roles) ? rawUser.roles : [];
  return {
    id: rawUser.id,
    username: rawUser.username,
    name: rawUser.name,
    role,
    roles,
    isPiket: false,
    isActive: rawUser.isActive !== false,
    tokenVersion: rawUser.tokenVersion || 1,
    capabilities: buildUserCapabilities({ role, roles, isPiket: false, homeroomClasses: [], teachingAssignments: [] }),
  };
}

export function createPortalRouter({ prisma = null, seedUsersOverride = null } = {}) {
  const router = express.Router();

  // Memory stores (used only when DATABASE_URL is not configured).
  // Never seed hardcoded default passwords; only load explicit override or strong env credentials.
  const buildEnvSeedUsers = () => {
    const out = [];
    const envAdminPwd = String(process.env.SEED_PORTAL_ADMIN_PASSWORD || '').trim();
    const envStaffPwd = String(process.env.SEED_PORTAL_STAFF_PASSWORD || '').trim();
    if (envAdminPwd.length >= 12) {
      out.push({
        id: 'env-admin',
        username: 'admin',
        password: hashPassword(envAdminPwd),
        name: 'Admin Web Profil',
        role: 'admin',
        roles: [],
        isActive: true,
        tokenVersion: 1,
      });
    }
    if (envStaffPwd.length >= 12) {
      out.push({
        id: 'env-staff',
        username: 'staff1',
        password: hashPassword(envStaffPwd),
        name: 'Staff Humas & SPMB',
        role: 'staff',
        roles: [],
        isActive: true,
        tokenVersion: 1,
      });
    }
    return out;
  };

  const rawSeedUsers = Array.isArray(seedUsersOverride) ? seedUsersOverride : buildEnvSeedUsers();

  let memoryUsers = rawSeedUsers
    .filter((u) => u && u.username && u.password && PORTAL_ALLOWED_ROLES.has(normalizeRole(u.role)))
    .map((u) => ({
      id: u.id || newId(),
      username: u.username,
      password: String(u.password).startsWith('scrypt$') ? u.password : hashPassword(u.password),
      name: u.name,
      role: normalizeRole(u.role),
      roles: Array.isArray(u.roles) ? u.roles : [],
      isPiket: false,
      isActive: u.isActive !== false,
      tokenVersion: u.tokenVersion || 1,
    }));

  let memoryBerita = MOCK_NEWS.map((n) => ({
    ...n,
    isPublished: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  let memoryPpdb = [
    {
      id: 'ppdb-seed-1',
      regNumber: 'PPDB-2026-10001',
      name: 'Bagas Prasetyo',
      nisn: '0091234567',
      gender: 'L',
      schoolOrigin: 'SMP N 1 Bangsri',
      majorChoice: 'TKR',
      phoneStudent: '081234560001',
      phoneParent: '081234560002',
      email: '',
      address: 'Desa Guyangan RT 02 RW 01, Kec. Bangsri',
      track: 'Reguler',
      status: 'Diterima',
      notes: '',
      source: 'Online',
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ];
  let memoryPpdbConfig = sanitizePpdbConfig(DEFAULT_PPDB_CONFIG);
  let memoryLogs = [];
  const consumedChallengeNonces = new Map();

  const logAudit = createAuditLogger({
    writeLog: async ({ userId, userName, action, target, detail, ipAddress }) => {
      if (prisma) {
        return prisma.logAktivitas.create({
          data: { userId, userName, action, target, detail, ipAddress },
        }).catch(() => null);
      }
      const entry = {
        id: newId(),
        userId,
        userName,
        action,
        target,
        detail,
        ipAddress,
        createdAt: new Date().toISOString(),
      };
      memoryLogs.unshift(entry);
      return entry;
    },
  });

  const tokenVersionGuard = createTokenVersionGuard({
    lookupUserState: async (userId) => {
      if (prisma) {
        const u = await prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, role: true, roles: true, isActive: true, tokenVersion: true },
        }).catch(() => null);
        if (!u) return null;
        const safe = buildSafePortalUser(u);
        return {
          id: safe.id,
          isActive: safe.isActive,
          tokenVersion: safe.tokenVersion,
          authContext: { role: safe.role, roles: safe.roles, capabilities: safe.capabilities },
        };
      }
      const u = memoryUsers.find((item) => item.id === userId);
      if (!u) return null;
      const safe = buildSafePortalUser(u);
      return {
        id: safe.id,
        isActive: safe.isActive,
        tokenVersion: safe.tokenVersion,
        authContext: { role: safe.role, roles: safe.roles, capabilities: safe.capabilities },
      };
    },
  });

  router.use(tokenVersionGuard.middleware);

  // --- Health & Keep-Alive ---
  router.get('/health', (req, res) => {
    res.json({
      ok: true,
      service: 'smk-mu4ra-web-profil',
      mode: prisma ? 'prisma' : 'memory',
      message: 'Server Web Profil & SPMB SMK MU4RA berjalan!',
    });
  });

  router.get('/ping', async (req, res) => {
    if (!prisma) return res.json({ message: 'Pong! Memory mode active.' });
    try {
      await prisma.$queryRaw`SELECT 1`;
      return res.status(200).json({ message: 'Pong! Web Profil Database is awake.' });
    } catch (err) {
      console.error('[Portal] ping error:', err?.message || err);
      return res.status(500).json({ error: 'Database belum dapat dijangkau.' });
    }
  });

  router.all('/keep-alive/ping', async (req, res) => {
    const isAdmin = Boolean(req.authUser && normalizeRole(req.authUser.role) === 'admin');
    const hasCronSecret = Boolean(typeof process.env.CRON_SECRET === 'string' && process.env.CRON_SECRET.trim());
    const isValidCron = hasCronSecret && isValidCronSecretBearer(req.headers.authorization);

    if (!isAdmin && !isValidCron) {
      return res.status(401).json({ success: false, error: 'Otorisasi keep-alive ditolak.' });
    }

    if (!prisma) {
      return res.json({ success: true, message: 'Web Profil service awake (memory mode).', timestamp: new Date().toISOString() });
    }

    try {
      const record = await prisma.systemHeartbeat.create({
        data: {
          pingType: isValidCron ? 'AUTO_BOT' : 'MANUAL_ADMIN',
          triggeredBy: isValidCron ? 'Scheduled Cron' : req.authUser?.name || 'Admin',
          note: 'Web Profil Keep-Alive Ping',
        },
      });
      return res.json({ success: true, record, timestamp: new Date().toISOString() });
    } catch {
      try {
        await prisma.$queryRaw`SELECT 1`;
        return res.json({ success: true, message: 'Database awake.', timestamp: new Date().toISOString() });
      } catch (err) {
        console.error('[Portal] keep-alive error:', err?.message || err);
        return res.status(500).json({ success: false, error: 'Gagal memeriksa status database.' });
      }
    }
  });

  // --- Portal Control Unit Auth (Admin / Staff ONLY) ---
  router.post('/auth/login', async (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = req.body?.rememberMe !== false;

    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username dan password wajib diisi.' });
    }

    try {
      const found = prisma
        ? await prisma.user.findFirst({
            where: { username: { equals: username, mode: 'insensitive' } },
          })
        : memoryUsers.find((u) => u.username.toLowerCase() === username.toLowerCase());

      if (!found) {
        await verifyPasswordAsync(password, DUMMY_PASSWORD_HASH);
        return res.status(401).json({ success: false, error: 'Username atau password salah.' });
      }
      if (found.isActive === false) {
        await verifyPasswordAsync(password, DUMMY_PASSWORD_HASH);
        return res.status(401).json({ success: false, error: 'Username atau password salah.' });
      }

      const role = normalizeRole(found.role);
      if (!PORTAL_ALLOWED_ROLES.has(role)) {
        await verifyPasswordAsync(password, DUMMY_PASSWORD_HASH);
        return res.status(401).json({ success: false, error: 'Username atau password salah.' });
      }

      const { valid, needsRehash } = await verifyPasswordAsync(password, found.password);
      if (!valid) {
        return res.status(401).json({ success: false, error: 'Username atau password salah.' });
      }

      if (prisma && needsRehash) {
        const hashed = await hashPasswordAsync(password);
        await prisma.user.update({ where: { id: found.id }, data: { password: hashed } }).catch(() => {});
      }

      const safeUser = buildSafePortalUser(found);
      const token = signToken(safeUser, { rememberMe });
      setSessionCookie(req, res, token, { rememberMe });
      return res.json({ success: true, token, user: safeUser, rememberMe });
    } catch (err) {
      console.error('[Portal] auth/login error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Terjadi gangguan saat memproses login.' });
    }
  });

  router.post('/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    return res.json({ success: true, message: 'Berhasil keluar dari Portal Control Unit.' });
  });

  router.get('/auth/me', async (req, res) => {
    setAuthNoStoreHeaders(res);
    if (!req.authUser) {
      return res.status(200).json({ success: false, authenticated: false, user: null });
    }
    try {
      const found = prisma
        ? await prisma.user.findUnique({ where: { id: req.authUser.id } })
        : memoryUsers.find((u) => u.id === req.authUser.id);
      if (!found || found.isActive === false || !PORTAL_ALLOWED_ROLES.has(normalizeRole(found.role))) {
        clearSessionCookie(req, res);
        return res.status(200).json({ success: false, authenticated: false, user: null });
      }
      const safeUser = buildSafePortalUser(found);
      const keepSession = req.authUser?.rememberMe === true;
      const token = signToken(safeUser, { rememberMe: keepSession });
      return res.json({ success: true, authenticated: true, user: safeUser, token });
    } catch (err) {
      console.error('[Portal] auth/me error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal memverifikasi sesi.' });
    }
  });

  // --- Berita Publik & Antrean Moderasi ---
  const loadDecodedBerita = async () => {
    if (prisma) {
      const list = await prisma.berita.findMany({ orderBy: { date: 'desc' } });
      return list.map(decodeEditorialRecord).filter(Boolean);
    }
    return memoryBerita.map(decodeEditorialRecord).filter(Boolean);
  };

  router.get('/berita', async (req, res) => {
    try {
      const decoded = await loadDecodedBerita();
      const wantsAll = req.query.all === '1' || req.query.all === 'true';
      const caps = getEditorialCapabilities(req.authUser);
      if (wantsAll && caps.canModeratePortalNews) {
        return res.json(sortEditorialList(decoded));
      }
      const publicList = sortEditorialList(decoded.filter((item) => isVisibleToPublic(item))).map((item) =>
        toPublicArticleView(item)
      );
      return res.json(publicList);
    } catch (err) {
      console.error('[Portal] GET /berita error:', err?.message || err);
      return res.status(500).json({ error: 'Gagal memuat daftar berita.' });
    }
  });

  router.get('/berita/queue', requireRole('admin', 'staff'), async (req, res) => {
    try {
      const decoded = sortEditorialList(await loadDecodedBerita());
      const counts = computeEditorialCounts(decoded);
      const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
      const visibilityFilter = String(req.query.visibility || 'all').trim().toLowerCase();
      const filtered = decoded.filter((item) => {
        const matchStatus = statusFilter === 'all' || item.status === statusFilter;
        const matchVis = visibilityFilter === 'all' || item.visibility === visibilityFilter;
        return matchStatus && matchVis;
      });
      return res.json({ success: true, data: filtered, counts });
    } catch (err) {
      console.error('[Portal] GET /berita/queue error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal memuat antrean editorial.' });
    }
  });

  router.get('/berita/:id', async (req, res) => {
    try {
      let decoded = null;
      if (prisma) {
        const raw = await prisma.berita.findUnique({ where: { id: req.params.id } }).catch(() => null);
        if (raw) decoded = decodeEditorialRecord(raw);
      } else {
        const raw = memoryBerita.find((b) => b.id === req.params.id);
        if (raw) decoded = decodeEditorialRecord(raw);
      }
      if (!decoded && !prisma) {
        const fallback = MOCK_NEWS.find((n) => n.id === req.params.id);
        if (fallback) decoded = decodeEditorialRecord({ ...fallback, isPublished: true });
      }
      if (!decoded) return res.status(404).json({ error: 'Berita tidak ditemukan' });

      const caps = getEditorialCapabilities(req.authUser);
      if (isVisibleToPublic(decoded)) {
        return res.json(caps.canModeratePortalNews ? decoded : toPublicArticleView(decoded));
      }
      if (caps.canModeratePortalNews) {
        return res.json(decoded);
      }
      return res.status(404).json({ error: 'Berita tidak ditemukan' });
    } catch (err) {
      console.error('[Portal] GET /berita/:id error:', err?.message || err);
      return res.status(500).json({ error: 'Gagal memuat detail berita.' });
    }
  });

  router.post('/berita', requireRole('admin', 'staff'), async (req, res) => {
    const prepared = validateAndPrepareEditorialPayload(req.body || {}, req.authUser);
    if (!prepared.valid) {
      return res.status(prepared.statusCode || 400).json({ success: false, error: prepared.error });
    }
    const { dbFields } = prepared;
    try {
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
            isPublished: dbFields.isPublished,
          },
        });
        const decoded = decodeEditorialRecord(created);
        await logAudit(req, { action: 'PORTAL_EDITORIAL_CREATE', target: decoded.title });
        return res.json({ success: true, data: decoded, message: 'Artikel berhasil disimpan.' });
      }
      const created = { id: newId(), ...dbFields, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      memoryBerita.unshift(created);
      return res.json({ success: true, data: decodeEditorialRecord(created), message: 'Artikel berhasil disimpan.' });
    } catch (err) {
      console.error('[Portal] POST /berita error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal menyimpan artikel.' });
    }
  });

  router.put('/berita/:id/review', requireRole('admin', 'staff'), async (req, res) => {
    try {
      const raw = prisma
        ? await prisma.berita.findUnique({ where: { id: req.params.id } })
        : memoryBerita.find((b) => b.id === req.params.id);
      if (!raw) return res.status(404).json({ success: false, error: 'Artikel tidak ditemukan.' });
      const reviewed = applyEditorialReviewAction(decodeEditorialRecord(raw), req.body || {}, req.authUser);
      if (!reviewed.valid) {
        return res.status(reviewed.statusCode || 400).json({ success: false, error: reviewed.error });
      }
      const { dbFields, action } = reviewed;
      let decoded;
      if (prisma) {
        const updated = await prisma.berita.update({
          where: { id: req.params.id },
          data: {
            title: dbFields.title,
            excerpt: dbFields.excerpt,
            content: dbFields.content,
            category: dbFields.category,
            image: dbFields.image,
            isPublished: dbFields.isPublished,
          },
        });
        decoded = decodeEditorialRecord(updated);
      } else {
        const idx = memoryBerita.findIndex((b) => b.id === req.params.id);
        memoryBerita[idx] = { ...memoryBerita[idx], ...dbFields, updatedAt: new Date().toISOString() };
        decoded = decodeEditorialRecord(memoryBerita[idx]);
      }
      await logAudit(req, { action: `PORTAL_EDITORIAL_${action.toUpperCase()}`, target: decoded.title });
      return res.json({ success: true, data: decoded, message: 'Status artikel diperbarui.' });
    } catch (err) {
      console.error('[Portal] PUT /berita/:id/review error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui status artikel.' });
    }
  });

  router.put('/berita/:id', requireRole('admin', 'staff'), async (req, res) => {
    try {
      const raw = prisma
        ? await prisma.berita.findUnique({ where: { id: req.params.id } })
        : memoryBerita.find((b) => b.id === req.params.id);
      if (!raw) return res.status(404).json({ success: false, error: 'Berita tidak ditemukan.' });
      const prepared = validateAndPrepareEditorialPayload(req.body || {}, req.authUser, {
        existing: decodeEditorialRecord(raw),
      });
      if (!prepared.valid) {
        return res.status(prepared.statusCode || 400).json({ success: false, error: prepared.error });
      }
      const { dbFields } = prepared;
      if (prisma) {
        const updated = await prisma.berita.update({
          where: { id: req.params.id },
          data: {
            title: dbFields.title,
            excerpt: dbFields.excerpt,
            content: dbFields.content,
            category: dbFields.category,
            author: dbFields.author,
            date: new Date(`${dbFields.date}T00:00:00.000Z`),
            image: dbFields.image,
            isPublished: dbFields.isPublished,
          },
        });
        const decoded = decodeEditorialRecord(updated);
        await logAudit(req, { action: 'PORTAL_EDITORIAL_UPDATE', target: decoded.id });
        return res.json({ success: true, data: decoded, message: 'Artikel berhasil diperbarui.' });
      }
      const idx = memoryBerita.findIndex((b) => b.id === req.params.id);
      memoryBerita[idx] = { ...memoryBerita[idx], ...dbFields, updatedAt: new Date().toISOString() };
      const decoded = decodeEditorialRecord(memoryBerita[idx]);
      await logAudit(req, { action: 'PORTAL_EDITORIAL_UPDATE', target: decoded.id });
      return res.json({ success: true, data: decoded, message: 'Artikel berhasil diperbarui.' });
    } catch (err) {
      console.error('[Portal] PUT /berita/:id error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal memperbarui artikel.' });
    }
  });

  router.delete('/berita/:id', requireRole('admin', 'staff'), async (req, res) => {
    try {
      if (prisma) {
        await prisma.berita.delete({ where: { id: req.params.id } });
      } else {
        memoryBerita = memoryBerita.filter((b) => b.id !== req.params.id);
      }
      await logAudit(req, { action: 'PORTAL_EDITORIAL_DELETE', target: String(req.params.id || '').slice(0, 80) });
      return res.json({ success: true, message: 'Berita berhasil dihapus.' });
    } catch (err) {
      console.error('[Portal] DELETE /berita/:id error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal menghapus berita.' });
    }
  });

  // --- PPDB Config & Pendaftaran ---
  let ppdbCache = { expiresAt: 0, value: null };
  const loadConfig = async ({ bypassCache = false } = {}) => {
    if (!prisma) return memoryPpdbConfig;
    const now = Date.now();
    if (!bypassCache && ppdbCache.value && ppdbCache.expiresAt > now) return ppdbCache.value;
    let resolved = { ...DEFAULT_PPDB_CONFIG };
    try {
      const latest = await prisma.logAktivitas.findFirst({
        where: { action: 'PPDB_CONFIG_SAVED' },
        orderBy: { createdAt: 'desc' },
        select: { detail: true },
      });
      if (latest?.detail) {
        resolved = sanitizePpdbConfig(JSON.parse(latest.detail), DEFAULT_PPDB_CONFIG);
      }
    } catch {
      /* fallback defaults */
    }
    ppdbCache = { expiresAt: now + 60000, value: resolved };
    return resolved;
  };

  const buildMeta = (cfg) => ({
    ppdbYear: cfg.ppdbYear,
    ppdbContactWhatsapp: cfg.ppdbContactWhatsapp,
    ppdbAcceptanceNote: cfg.ppdbAcceptanceNote,
    ppdbRequirements: cfg.ppdbRequirements,
  });

  router.get('/ppdb/public-config', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = await loadConfig();
    res.json({ success: true, data: { ...cfg, challenge: createPpdbChallenge() } });
  });

  router.get('/ppdb/config', requireRole('admin', 'staff'), async (req, res) => {
    const cfg = await loadConfig({ bypassCache: true });
    res.json({ success: true, data: cfg });
  });

  router.put('/ppdb/config', requireRole('admin'), async (req, res) => {
    try {
      const current = await loadConfig({ bypassCache: true });
      const sanitized = sanitizePpdbConfig(req.body || {}, current);
      if (prisma) {
        await prisma.logAktivitas.create({
          data: {
            userId: req.authUser?.id || null,
            userName: req.authUser?.name || 'Admin',
            action: 'PPDB_CONFIG_SAVED',
            target: 'Konfigurasi PPDB',
            detail: JSON.stringify(sanitized),
          },
        });
        ppdbCache = { expiresAt: Date.now() + 60000, value: sanitized };
      } else {
        memoryPpdbConfig = sanitized;
      }
      await logAudit(req, { action: 'PPDB_CONFIG_UPDATED', target: 'config/ppdb' });
      return res.json({ success: true, data: sanitized, message: 'Pengaturan PPDB berhasil disimpan.' });
    } catch (err) {
      console.error('[Portal] PUT /ppdb/config error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal menyimpan pengaturan PPDB.' });
    }
  });

  router.get('/ppdb/packet', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = await loadConfig();
    const verified = verifyPpdbPacketToken(String(req.query.token || '').trim());
    if (!verified.valid) {
      const isExpired = verified.reason === 'expired';
      return res.status(isExpired ? 410 : 400).json({
        success: false,
        expired: isExpired,
        ppdbContactWhatsapp: cfg.ppdbContactWhatsapp,
        error: isExpired
          ? 'Tautan barcode unduhan sudah kedaluwarsa (batas 30 menit demi privasi data). Hubungi Panitia di sekolah untuk salinan resmi.'
          : 'Tautan barcode berkas tidak valid.',
      });
    }
    const record = prisma
      ? await prisma.ppdbRegistration.findUnique({ where: { id: verified.id } }).catch(() => null)
      : memoryPpdb.find((p) => p.id === verified.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Data pendaftaran tidak ditemukan.' });
    }
    const decoded = decodePpdbRecord(record);
    await logAudit(req, { action: 'PPDB_PACKET_QR_VIEW', target: decoded.regNumber, detail: { id: decoded.id } });
    return res.json({
      success: true,
      data: decoded,
      feeBreakdown: getFeeBreakdownForMajor(cfg, decoded.majorChoice),
      ppdbMeta: buildMeta(cfg),
      expiresAt: verified.expiresAt,
    });
  });

  router.post('/ppdb/offline', requireRole('admin', 'staff'), async (req, res) => {
    const validation = validatePpdbSubmission(req.body, { isOfflineAdmin: true });
    if (!validation.valid) {
      return res.status(validation.status || 400).json({ success: false, error: validation.error });
    }
    const clean = validation.data;
    const cfg = await loadConfig();
    const year = new Date().getFullYear();
    const regNumber = await generateUniqueRegNumber(year, async (candidate) =>
      prisma
        ? Boolean(await prisma.ppdbRegistration.findUnique({ where: { regNumber: candidate }, select: { id: true } }))
        : memoryPpdb.some((p) => p.regNumber === candidate)
    );
    const payload = {
      regNumber,
      name: clean.name,
      nisn: clean.nisn,
      gender: clean.gender,
      schoolOrigin: clean.schoolOrigin,
      majorChoice: clean.majorChoice,
      phoneStudent: clean.phoneStudent,
      phoneParent: clean.phoneParent,
      email: clean.email,
      address: clean.address,
      track: clean.track,
      status: VALID_PPDB_STATUSES.has(req.body?.status) ? req.body.status : 'Diterima',
      notes: encodePpdbNotesWithSource('', 'Offline', {
        fatherName: clean.fatherName,
        motherName: clean.motherName,
        guardianJob: clean.guardianJob,
        achievementTitle: clean.achievementTitle,
        achievementLevel: clean.achievementLevel,
        achievementProof: clean.achievementProof,
        freeNotes: clean.notes,
      }),
    };
    const created = prisma
      ? await prisma.ppdbRegistration.create({ data: payload })
      : (() => {
          const item = { id: newId(), ...payload, source: 'Offline', createdAt: new Date().toISOString() };
          memoryPpdb.unshift(item);
          return item;
        })();
    const decoded = decodePpdbRecord(created);
    await logAudit(req, { action: 'PPDB_OFFLINE_CREATE', target: decoded.regNumber, detail: { id: decoded.id, major: decoded.majorChoice } });
    const { token: packetToken, expiresAt: packetExpiresAt } = signPpdbPacketToken(created.id);
    return res.json({
      success: true,
      data: decoded,
      packetToken,
      packetExpiresAt,
      feeBreakdown: getFeeBreakdownForMajor(cfg, decoded.majorChoice),
      ppdbMeta: buildMeta(cfg),
      message: `Pendaftar loket offline ${decoded.name} (${decoded.regNumber}) berhasil dicatat.`,
    });
  });

  router.post('/ppdb', async (req, res) => {
    const cfg = await loadConfig();
    if (!cfg.ppdbOpen) {
      return res.status(403).json({
        success: false,
        closed: true,
        error: cfg.ppdbClosedMessage || 'Pendaftaran PPDB sedang ditutup sementara.',
      });
    }
    const validation = validatePpdbSubmission(req.body, {
      isOfflineAdmin: false,
      consumedNonces: consumedChallengeNonces,
    });
    if (!validation.valid) {
      return res.status(validation.status || 400).json({
        success: false,
        error: validation.error,
        nextChallenge: createPpdbChallenge(),
      });
    }
    const clean = validation.data;
    const duplicate = prisma
      ? await prisma.ppdbRegistration.findFirst({
          where: {
            phoneStudent: clean.phoneStudent,
            status: { not: 'Ditolak' },
            createdAt: { gte: new Date(Date.UTC(new Date().getFullYear(), 0, 1)) },
          },
          select: { id: true },
        })
      : memoryPpdb.find((p) => normalizeIndonesianPhone(p.phoneStudent) === clean.phoneStudent && p.status !== 'Ditolak');

    if (duplicate) {
      return res.status(409).json({
        success: false,
        duplicate: true,
        error: 'Nomor WhatsApp siswa ini sudah terdaftar sebelumnya.',
        nextChallenge: createPpdbChallenge(),
      });
    }

    const regNumber = await generateUniqueRegNumber(new Date().getFullYear(), async (candidate) =>
      prisma
        ? Boolean(await prisma.ppdbRegistration.findUnique({ where: { regNumber: candidate }, select: { id: true } }))
        : memoryPpdb.some((p) => p.regNumber === candidate)
    );
    const payload = {
      regNumber,
      name: clean.name,
      nisn: clean.nisn,
      gender: clean.gender,
      schoolOrigin: clean.schoolOrigin,
      majorChoice: clean.majorChoice,
      phoneStudent: clean.phoneStudent,
      phoneParent: clean.phoneParent,
      email: clean.email,
      address: clean.address,
      track: clean.track,
      status: 'Menunggu Verifikasi',
      notes: encodePpdbNotesWithSource('', 'Online', {
        fatherName: clean.fatherName,
        motherName: clean.motherName,
        guardianJob: clean.guardianJob,
        achievementTitle: clean.achievementTitle,
        achievementLevel: clean.achievementLevel,
        achievementProof: clean.achievementProof,
        freeNotes: clean.notes,
      }),
    };
    const created = prisma
      ? await prisma.ppdbRegistration.create({ data: payload })
      : (() => {
          const item = { id: newId(), ...payload, source: 'Online', createdAt: new Date().toISOString() };
          memoryPpdb.unshift(item);
          return item;
        })();
    const decoded = decodePpdbRecord(created);
    const { token: packetToken, expiresAt: packetExpiresAt } = signPpdbPacketToken(created.id);
    return res.json({
      success: true,
      data: decoded,
      packetToken,
      packetExpiresAt,
      feeBreakdown: getFeeBreakdownForMajor(cfg, decoded.majorChoice),
      ppdbMeta: buildMeta(cfg),
      nextChallenge: createPpdbChallenge(),
      message: 'Pendaftaran berhasil dikirim!',
    });
  });

  router.get('/ppdb', requireRole('admin', 'staff'), async (req, res) => {
    try {
      const limitNum = Math.min(250, Math.max(1, Number(req.query.limit) || 250));
      const rows = prisma
        ? await prisma.ppdbRegistration.findMany({ orderBy: { createdAt: 'desc' }, take: limitNum })
        : memoryPpdb.slice(0, limitNum);
      await logAudit(req, { action: 'PPDB_LIST_VIEW', target: 'ppdb', detail: { count: rows.length } });
      return res.json(rows.map(decodePpdbRecord));
    } catch (err) {
      console.error('[Portal] GET /ppdb error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal memuat daftar pendaftar PPDB.' });
    }
  });

  router.get('/ppdb/:id/packet', requireRole('admin', 'staff'), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const record = prisma
        ? await prisma.ppdbRegistration.findUnique({ where: { id: req.params.id } })
        : memoryPpdb.find((p) => p.id === req.params.id);
      if (!record) return res.status(404).json({ success: false, error: 'Data pendaftar tidak ditemukan.' });
      const cfg = await loadConfig();
      const decoded = decodePpdbRecord(record);
      await logAudit(req, { action: 'PPDB_PACKET_VIEW', target: decoded.regNumber, detail: { id: decoded.id } });
      const { token: packetToken, expiresAt: packetExpiresAt } = signPpdbPacketToken(record.id);
      return res.json({
        success: true,
        isCopy: true,
        data: decoded,
        packetToken,
        packetExpiresAt,
        feeBreakdown: getFeeBreakdownForMajor(cfg, decoded.majorChoice),
        ppdbMeta: buildMeta(cfg),
      });
    } catch (err) {
      console.error('[Portal] GET /ppdb/:id/packet error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal memuat berkas pendaftar.' });
    }
  });

  router.put('/ppdb/:id/status', requireRole('admin', 'staff'), async (req, res) => {
    const { status, notes } = req.body || {};
    if (!VALID_PPDB_STATUSES.has(status)) {
      return res.status(400).json({ success: false, error: 'Status verifikasi PPDB tidak valid.' });
    }
    const existing = prisma
      ? await prisma.ppdbRegistration.findUnique({ where: { id: req.params.id } })
      : memoryPpdb.find((p) => p.id === req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Data pendaftar tidak ditemukan.' });
    const decodedExisting = decodePpdbRecord(existing);
    const nextNotes =
      notes !== undefined
        ? encodePpdbNotesWithSource('', decodedExisting.source, {
            fatherName: decodedExisting.fatherName,
            motherName: decodedExisting.motherName,
            guardianJob: decodedExisting.guardianJob,
            achievementTitle: decodedExisting.achievementTitle,
            achievementLevel: decodedExisting.achievementLevel,
            achievementProof: decodedExisting.achievementProof,
            freeNotes: notes,
          })
        : existing.notes;
    if (prisma) {
      const updated = await prisma.ppdbRegistration.update({
        where: { id: req.params.id },
        data: { status, notes: nextNotes },
      });
      await logAudit(req, { action: 'PPDB_STATUS_UPDATE', target: decodedExisting.regNumber, detail: { status } });
      return res.json({ success: true, data: decodePpdbRecord(updated), message: `Status diperbarui ke "${status}".` });
    }
    const idx = memoryPpdb.findIndex((p) => p.id === req.params.id);
    memoryPpdb[idx] = { ...memoryPpdb[idx], status, notes: nextNotes };
    await logAudit(req, { action: 'PPDB_STATUS_UPDATE', target: decodedExisting.regNumber, detail: { status } });
    return res.json({ success: true, data: decodePpdbRecord(memoryPpdb[idx]), message: `Status diperbarui ke "${status}".` });
  });

  router.put('/ppdb/:id', requireRole('admin', 'staff'), async (req, res) => {
    const existing = prisma
      ? await prisma.ppdbRegistration.findUnique({ where: { id: req.params.id } })
      : memoryPpdb.find((p) => p.id === req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Data pendaftar tidak ditemukan.' });
    const body = req.body || {};
    const decodedExisting = decodePpdbRecord(existing);
    const nextTrack = body.track !== undefined ? normalizeTrack(body.track) : decodedExisting.track;
    const hasMetaChange =
      body.notes !== undefined ||
      body.fatherName !== undefined ||
      body.motherName !== undefined ||
      body.guardianJob !== undefined ||
      body.achievementTitle !== undefined ||
      body.achievementLevel !== undefined ||
      body.achievementProof !== undefined ||
      (body.track !== undefined && nextTrack !== 'Prestasi');

    const nextNotes = hasMetaChange
      ? encodePpdbNotesWithSource('', decodedExisting.source, {
          fatherName: body.fatherName !== undefined ? body.fatherName : decodedExisting.fatherName,
          motherName: body.motherName !== undefined ? body.motherName : decodedExisting.motherName,
          guardianJob: body.guardianJob !== undefined ? body.guardianJob : decodedExisting.guardianJob,
          achievementTitle:
            nextTrack === 'Prestasi'
              ? body.achievementTitle !== undefined
                ? body.achievementTitle
                : decodedExisting.achievementTitle
              : '',
          achievementLevel:
            nextTrack === 'Prestasi'
              ? body.achievementLevel !== undefined
                ? body.achievementLevel
                : decodedExisting.achievementLevel
              : '',
          achievementProof:
            nextTrack === 'Prestasi'
              ? body.achievementProof !== undefined
                ? body.achievementProof
                : decodedExisting.achievementProof
              : '',
          freeNotes: body.notes !== undefined ? body.notes : decodedExisting.notes,
        })
      : existing.notes;

    let validatedStudentPhone = existing.phoneStudent;
    if (body.phoneStudent !== undefined && String(body.phoneStudent).trim() !== '') {
      const normStudent = normalizeIndonesianPhone(body.phoneStudent);
      if (!isValidIndonesianPhone(normStudent)) {
        return res.status(400).json({ success: false, error: 'Format nomor WhatsApp siswa tidak valid.' });
      }
      validatedStudentPhone = normStudent;
    }

    let validatedParentPhone = existing.phoneParent;
    if (body.phoneParent !== undefined) {
      const rawParent = String(body.phoneParent || '').trim();
      if (!rawParent || rawParent === '-') {
        validatedParentPhone = '-';
      } else {
        const normParent = normalizeIndonesianPhone(rawParent);
        if (!isValidIndonesianPhone(normParent)) {
          return res.status(400).json({ success: false, error: 'Format nomor WhatsApp orang tua tidak valid.' });
        }
        validatedParentPhone = normParent;
      }
    }

    const patch = {
      status: body.status !== undefined && VALID_PPDB_STATUSES.has(body.status) ? body.status : existing.status,
      notes: nextNotes,
      ...(body.name && String(body.name).trim().length >= 3 ? { name: String(body.name).trim().slice(0, 100) } : {}),
      ...(body.gender ? { gender: String(body.gender).toUpperCase() === 'P' ? 'P' : 'L' } : {}),
      ...(body.schoolOrigin ? { schoolOrigin: String(body.schoolOrigin).trim().slice(0, 120) } : {}),
      ...(body.majorChoice ? { majorChoice: normalizeMajorCode(body.majorChoice) } : {}),
      ...(body.track !== undefined ? { track: nextTrack } : {}),
      phoneStudent: validatedStudentPhone,
      phoneParent: validatedParentPhone,
      ...(body.address ? { address: String(body.address).trim().slice(0, 260) } : {}),
    };
    if (prisma) {
      const updated = await prisma.ppdbRegistration.update({ where: { id: req.params.id }, data: patch });
      await logAudit(req, { action: 'PPDB_RECORD_UPDATE', target: decodedExisting.regNumber, detail: { status: patch.status } });
      return res.json({ success: true, data: decodePpdbRecord(updated), message: 'Data pendaftar diperbarui.' });
    }
    const idx = memoryPpdb.findIndex((p) => p.id === req.params.id);
    memoryPpdb[idx] = { ...memoryPpdb[idx], ...patch };
    await logAudit(req, { action: 'PPDB_RECORD_UPDATE', target: decodedExisting.regNumber, detail: { status: patch.status } });
    return res.json({ success: true, data: decodePpdbRecord(memoryPpdb[idx]), message: 'Data pendaftar diperbarui.' });
  });

  router.delete('/ppdb/:id', requireRole('admin'), async (req, res) => {
    try {
      if (prisma) {
        await prisma.ppdbRegistration.delete({ where: { id: req.params.id } });
      } else {
        memoryPpdb = memoryPpdb.filter((p) => p.id !== req.params.id);
      }
      await logAudit(req, { action: 'PPDB_RECORD_DELETE', target: String(req.params.id || '').slice(0, 80) });
      return res.json({ success: true, message: 'Data pendaftar PPDB berhasil dihapus.' });
    } catch (err) {
      console.error('[Portal] DELETE /ppdb/:id error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Gagal menghapus data pendaftar.' });
    }
  });

  // --- Mount Authenticated Server-to-Server API Bridge (/api/bridge/*) ---
  router.use(
    createBridgeRouter({
      prisma,
      getMockBeritaList: () => memoryBerita,
      addMockBerita: (dbFields) => {
        const created = { id: newId(), ...dbFields, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        memoryBerita.unshift(created);
        return created;
      },
      getMockPpdbList: () => memoryPpdb,
      logAudit,
    })
  );

  return router;
}

export function createPortalApiApp({ prisma = null, seedUsersOverride = null } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  app.use(cors(createCorsOptions()));
  app.use('/api/auth', (req, res, next) => {
    setAuthNoStoreHeaders(res);
    next();
  });
  app.use(attachAuth);
  // Larger payload limit strictly for editorial routes carrying compressed raster photos
  const editorialJsonParser = express.json({ limit: '4mb' });
  app.use('/api/berita', editorialJsonParser);
  app.use('/api/bridge/editorial-submission', editorialJsonParser);
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: true, limit: '256kb' }));

  const loginIpLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyGenerator: (req) => `portal_login_ip:${getClientIp(req)}`,
    message: 'Terlalu banyak percobaan login. Silakan tunggu sebentar.',
  });
  const ppdbLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 12,
    keyGenerator: (req) => `portal_ppdb:${getClientIp(req)}`,
    message: 'Terlalu banyak pengiriman PPDB. Silakan coba lagi nanti.',
  });
  const packetLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyGenerator: (req) => `portal_ppdb_packet:${getClientIp(req)}`,
    message: 'Terlalu banyak percobaan membuka tautan berkas. Silakan coba lagi nanti.',
  });

  app.post('/api/auth/login', loginIpLimiter);
  app.post('/api/ppdb', ppdbLimiter);
  app.get('/api/ppdb/packet', packetLimiter);
  app.use('/api', createPortalRouter({ prisma, seedUsersOverride }));

  return app;
}
