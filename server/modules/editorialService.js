/* ============================================================
   editorialService.js — Pure Editorial & Internal Info Service
   Handles:
   - Patent 6 Public Categories + 3 Internal Categories + Major Tags
   - Strict role isolation: regular teachers -> Public only (review queue);
     Wakasek Kesiswaan / Kurikulum / Kepsek / Staff / Admin -> Public + Internal
   - Zero-migration metadata codec persisted cleanly inside Berita.content
   - Strict raster image validation (max 3 photos, blocks SVG / JS / oversized)
   - Review workflow (draft, menunggu_review, revisi, tayang, arsip) + pin + expiry
   ============================================================ */

import { buildUserCapabilities, normalizeRole, sanitizeSafeUrl } from '../authUtils.js';

export const EDITORIAL_PUBLIC_CATEGORIES = [
  'Pembelajaran & Praktik',
  'Prestasi',
  'Kesiswaan & Ekskul',
  'Industri & Karier',
  'Keislaman & Karakter',
  'Pengumuman & Agenda',
];

export const EDITORIAL_TEACHER_CATEGORIES = [
  'Pembelajaran & Praktik',
  'Prestasi',
  'Kesiswaan & Ekskul',
  'Industri & Karier',
  'Keislaman & Karakter',
];

export const EDITORIAL_INTERNAL_CATEGORIES = [
  'Rapat & Kedinasan',
  'Kurikulum & Evaluasi',
  'Kesiswaan Internal',
];

export const EDITORIAL_ALL_CATEGORIES = [
  ...EDITORIAL_PUBLIC_CATEGORIES,
  ...EDITORIAL_INTERNAL_CATEGORIES,
];

export const EDITORIAL_MAJOR_TAGS = ['Umum', 'TKR', 'TSM', 'TITL', 'DKV'];
export const EDITORIAL_VISIBILITIES = ['publik', 'internal', 'keduanya'];
export const EDITORIAL_AUDIENCES = ['semua', 'guru_staff', 'guru_siswa'];
export const EDITORIAL_STATUSES = ['draft', 'menunggu_review', 'revisi', 'tayang', 'arsip'];

export const MAX_EDITORIAL_PHOTOS = 3;
export const MAX_EDITORIAL_IMAGE_BYTES = 350 * 1024; // 350 KB decoded ceiling per compressed raster image

const LEGACY_CATEGORY_MAP = {
  kegiatan: 'Kesiswaan & Ekskul',
  akademik: 'Pembelajaran & Praktik',
  pengumuman: 'Pengumuman & Agenda',
  prestasi: 'Prestasi',
};

const META_PREFIX = '<!--MU4RA_EDITORIAL_META:';
const META_SUFFIX = '-->\n';
const RASTER_DATA_URL_RE = /^data:image\/(jpeg|jpg|webp|png);base64,([A-Za-z0-9+/=]+)$/i;

export function getTodayJakartaYMD(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

export function normalizeDateYMD(raw, fallback = null) {
  if (!raw) return fallback;
  const str = String(raw).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) return fallback;
  const parsed = new Date(`${match[1]}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return match[1];
}

export function normalizeEditorialCategory(raw, visibility = 'publik') {
  const clean = String(raw || '').trim();
  if (!clean) {
    return visibility === 'internal' ? 'Rapat & Kedinasan' : 'Pembelajaran & Praktik';
  }
  const exact = EDITORIAL_ALL_CATEGORIES.find((c) => c.toLowerCase() === clean.toLowerCase());
  if (exact) return exact;
  const legacy = LEGACY_CATEGORY_MAP[clean.toLowerCase()];
  if (legacy) return legacy;
  return visibility === 'internal' ? 'Rapat & Kedinasan' : 'Pembelajaran & Praktik';
}

export function normalizeMajorTag(raw) {
  const clean = String(raw || 'Umum').trim().toUpperCase();
  if (clean === 'UMUM' || !clean) return 'Umum';
  return EDITORIAL_MAJOR_TAGS.includes(clean) ? clean : 'Umum';
}

export function normalizeVisibility(raw) {
  const clean = String(raw || 'publik').trim().toLowerCase();
  return EDITORIAL_VISIBILITIES.includes(clean) ? clean : 'publik';
}

export function normalizeAudience(raw) {
  const clean = String(raw || 'semua').trim().toLowerCase();
  return EDITORIAL_AUDIENCES.includes(clean) ? clean : 'semua';
}

export function normalizeStatus(raw, fallback = 'tayang') {
  const clean = String(raw || '').trim().toLowerCase();
  return EDITORIAL_STATUSES.includes(clean) ? clean : fallback;
}

/**
 * Validates editorial image references:
 * - Allows safe relative paths (/images/...) and http(s) URLs.
 * - Allows strictly raster base64 data URLs (jpeg/webp/png) up to 350 KB decoded.
 * - Explicitly rejects svg+xml, html, javascript:, and oversized blobs.
 */
export function sanitizeEditorialImageUrl(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const dataMatch = trimmed.match(RASTER_DATA_URL_RE);
  if (dataMatch) {
    const b64 = dataMatch[2];
    const approxBytes = Math.floor((b64.length * 3) / 4);
    if (approxBytes <= 0 || approxBytes > MAX_EDITORIAL_IMAGE_BYTES) {
      return null;
    }
    return trimmed;
  }

  return sanitizeSafeUrl(trimmed);
}

/**
 * Normalize up to MAX_EDITORIAL_PHOTOS (3) photos and sync cover image.
 */
export function normalizeEditorialGallery(rawGallery, fallbackImage = null) {
  const items = [];
  const seen = new Set();

  if (Array.isArray(rawGallery)) {
    for (const entry of rawGallery) {
      if (items.length >= MAX_EDITORIAL_PHOTOS) break;
      const rawUrl = typeof entry === 'string' ? entry : entry?.url;
      const safeUrl = sanitizeEditorialImageUrl(rawUrl);
      if (!safeUrl || seen.has(safeUrl)) continue;
      seen.add(safeUrl);
      const caption = typeof entry === 'object' && entry?.caption
        ? String(entry.caption).trim().slice(0, 140)
        : '';
      items.push({ url: safeUrl, caption });
    }
  }

  if (items.length === 0 && fallbackImage) {
    const safeCover = sanitizeEditorialImageUrl(fallbackImage);
    if (safeCover) {
      items.push({ url: safeCover, caption: '' });
    }
  }

  return items;
}

export function buildAutoExcerpt(content, providedExcerpt = '') {
  const cleanExcerpt = String(providedExcerpt || '').trim().replace(/\s+/g, ' ');
  if (cleanExcerpt) return cleanExcerpt.slice(0, 220);

  const plain = String(content || '').trim().replace(/\s+/g, ' ');
  if (!plain) return '';
  if (plain.length <= 165) return plain;

  const sentenceMatch = plain.match(/^(.{40,175}?[.!?])(?:\s|$)/);
  if (sentenceMatch) return sentenceMatch[1].trim();
  return `${plain.slice(0, 162).trim()}...`;
}

export function resolveAuthorRoleLabel(authUser) {
  if (!authUser) return 'Admin Profil';
  const role = normalizeRole(authUser.role);
  const roles = Array.isArray(authUser.roles) ? authUser.roles : [];
  if (role === 'admin') return 'Admin Profil';
  if (role === 'kepsek' || roles.includes('kepsek')) return 'Kepala Sekolah';
  if (roles.includes('wakasek_kesiswaan')) return 'Wakasek / Kesiswaan';
  if (roles.includes('wakasek_kurikulum')) return 'Wakasek / Kurikulum';
  if (role === 'staff') return 'Staff / Humas';
  return 'Guru Mapel';
}

export function getEditorialCapabilities(authUser) {
  if (!authUser) {
    return {
      canSubmitPublicNews: false,
      canPublishInternalNews: false,
      canModeratePortalNews: false,
    };
  }
  const caps = authUser.capabilities || buildUserCapabilities(
    authUser,
    authUser.homeroomClasses || [],
    authUser.teachingAssignments || []
  );
  return {
    canSubmitPublicNews: Boolean(caps.canSubmitPublicNews),
    canPublishInternalNews: Boolean(caps.canPublishInternalNews),
    canModeratePortalNews: Boolean(caps.canModeratePortalNews),
  };
}

/**
 * Encodes structured editorial metadata cleanly into Berita.content without requiring DB migrations.
 */
export function encodeEditorialContent(plainContent, meta = {}) {
  const cleanText = String(plainContent || '').trim();
  const compactMeta = {
    v: 1,
    visibility: normalizeVisibility(meta.visibility),
    audience: normalizeAudience(meta.audience),
    status: normalizeStatus(meta.status, 'tayang'),
    majorTag: normalizeMajorTag(meta.majorTag),
    pinned: Boolean(meta.pinned),
    expiresAt: normalizeDateYMD(meta.expiresAt, null),
    authorUserId: meta.authorUserId ? String(meta.authorUserId) : null,
    authorRoleLabel: String(meta.authorRoleLabel || 'Admin Profil').slice(0, 60),
    reviewNote: String(meta.reviewNote || '').trim().slice(0, 400),
    reviewedBy: meta.reviewedBy ? String(meta.reviewedBy).slice(0, 80) : null,
    reviewedAt: meta.reviewedAt || null,
    gallery: normalizeEditorialGallery(meta.gallery, meta.coverImage),
  };
  const encoded = Buffer.from(JSON.stringify(compactMeta), 'utf8').toString('base64url');
  return `${META_PREFIX}${encoded}${META_SUFFIX}${cleanText}`;
}

/**
 * Decodes a raw Berita row (Prisma or mockStore) into a normalized rich editorial object.
 * Fully backward-compatible with legacy rows that have no metadata header.
 */
export function decodeEditorialRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const rawContent = String(raw.content || '');
  let plainContent = rawContent;
  let parsedMeta = null;

  if (rawContent.startsWith(META_PREFIX)) {
    const suffixIdx = rawContent.indexOf(META_SUFFIX);
    if (suffixIdx !== -1) {
      const b64 = rawContent.slice(META_PREFIX.length, suffixIdx).trim();
      plainContent = rawContent.slice(suffixIdx + META_SUFFIX.length);
      try {
        parsedMeta = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
      } catch {
        parsedMeta = null;
      }
    }
  }

  const rawDate = raw.date instanceof Date
    ? raw.date.toISOString().split('T')[0]
    : normalizeDateYMD(raw.date, getTodayJakartaYMD());

  const legacyPublished = raw.isPublished !== false && raw.published !== false;
  const visibility = normalizeVisibility(parsedMeta?.visibility ?? raw.visibility ?? 'publik');
  const status = normalizeStatus(
    parsedMeta?.status ?? raw.status,
    legacyPublished ? 'tayang' : 'draft'
  );
  const audience = normalizeAudience(parsedMeta?.audience ?? raw.audience ?? 'semua');
  const majorTag = normalizeMajorTag(parsedMeta?.majorTag ?? raw.majorTag ?? 'Umum');
  const pinned = Boolean(parsedMeta?.pinned ?? raw.pinned ?? false);
  const expiresAt = normalizeDateYMD(parsedMeta?.expiresAt ?? raw.expiresAt, null);
  const gallery = normalizeEditorialGallery(parsedMeta?.gallery ?? raw.gallery, raw.image);
  const coverImage = gallery[0]?.url || sanitizeEditorialImageUrl(raw.image) || null;
  const category = normalizeEditorialCategory(raw.category, visibility);
  const isPublicPublished = status === 'tayang' && (visibility === 'publik' || visibility === 'keduanya');

  return {
    id: raw.id,
    title: String(raw.title || '').trim(),
    excerpt: buildAutoExcerpt(plainContent, raw.excerpt),
    content: plainContent,
    category,
    author: String(raw.author || 'Admin').trim(),
    authorUserId: parsedMeta?.authorUserId ?? raw.authorUserId ?? null,
    authorRoleLabel: parsedMeta?.authorRoleLabel ?? raw.authorRoleLabel ?? 'Admin Profil',
    date: rawDate,
    image: coverImage,
    gallery,
    visibility,
    audience,
    status,
    majorTag,
    pinned,
    expiresAt,
    reviewNote: parsedMeta?.reviewNote ?? raw.reviewNote ?? '',
    reviewedBy: parsedMeta?.reviewedBy ?? raw.reviewedBy ?? null,
    reviewedAt: parsedMeta?.reviewedAt ?? raw.reviewedAt ?? null,
    isPublished: isPublicPublished,
    published: isPublicPublished,
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

/**
 * Strips private internal/moderation fields before sending to unauthenticated public endpoints.
 */
export function toPublicArticleView(article) {
  if (!article) return null;
  return {
    id: article.id,
    title: article.title,
    excerpt: article.excerpt,
    content: article.content,
    category: article.category,
    author: article.author,
    authorRoleLabel: article.authorRoleLabel,
    date: article.date,
    image: article.image,
    gallery: article.gallery,
    majorTag: article.majorTag,
    pinned: article.pinned,
    visibility: article.visibility,
    status: article.status,
    isPublished: true,
    published: true,
  };
}

export function isVisibleToPublic(article) {
  if (!article) return false;
  return (
    article.status === 'tayang' &&
    (article.visibility === 'publik' || article.visibility === 'keduanya')
  );
}

export function isArticleExpired(article, todayYmd = getTodayJakartaYMD()) {
  if (!article?.expiresAt) return false;
  return article.expiresAt < todayYmd;
}

export function isVisibleToInternalUser(article, authUser, { includeExpired = false, todayYmd = getTodayJakartaYMD() } = {}) {
  if (!article || !authUser) return false;
  if (article.status !== 'tayang') return false;
  if (article.visibility !== 'internal' && article.visibility !== 'keduanya') return false;
  if (!includeExpired && isArticleExpired(article, todayYmd)) return false;

  const role = normalizeRole(authUser.role);
  if (article.audience === 'guru_staff' && role === 'wali_murid') {
    return false;
  }
  return true;
}

export function sortEditorialList(items = []) {
  return [...items].sort((a, b) => {
    const pinDiff = Number(Boolean(b?.pinned)) - Number(Boolean(a?.pinned));
    if (pinDiff !== 0) return pinDiff;
    const dateDiff = String(b?.date || '').localeCompare(String(a?.date || ''));
    if (dateDiff !== 0) return dateDiff;
    return String(b?.updatedAt || b?.createdAt || '').localeCompare(
      String(a?.updatedAt || a?.createdAt || '')
    );
  });
}

export function computeEditorialCounts(items = []) {
  const counts = {
    total: items.length,
    menunggu_review: 0,
    revisi: 0,
    tayang: 0,
    draft: 0,
    arsip: 0,
    publik_tayang: 0,
    internal_aktif: 0,
  };
  const today = getTodayJakartaYMD();
  for (const item of items) {
    if (item.status in counts) counts[item.status] += 1;
    if (isVisibleToPublic(item)) counts.publik_tayang += 1;
    if (
      item.status === 'tayang' &&
      (item.visibility === 'internal' || item.visibility === 'keduanya') &&
      !isArticleExpired(item, today)
    ) {
      counts.internal_aktif += 1;
    }
  }
  return counts;
}

/**
 * Validates and builds persistence fields for POST / PUT /api/berita with strict RBAC.
 */
export function validateAndPrepareEditorialPayload(body = {}, authUser, { existing = null } = {}) {
  const caps = getEditorialCapabilities(authUser);
  if (!caps.canSubmitPublicNews) {
    return {
      valid: false,
      statusCode: 403,
      error: 'Akun Anda tidak memiliki izin untuk membuat atau mengirim artikel.',
    };
  }

  const isModerator = caps.canModeratePortalNews;
  const canPublishInternal = caps.canPublishInternalNews;

  // Ownership check on update
  if (existing && !isModerator) {
    if (!existing.authorUserId || existing.authorUserId !== authUser.id) {
      return {
        valid: false,
        statusCode: 403,
        error: 'Anda hanya dapat mengubah tulisan milik Anda sendiri.',
      };
    }
    if (existing.status === 'tayang' && existing.visibility !== 'internal') {
      return {
        valid: false,
        statusCode: 403,
        error: 'Artikel yang sudah tayang di Web Profil hanya dapat diubah oleh Admin Profil.',
      };
    }
    if (existing.status === 'arsip') {
      return {
        valid: false,
        statusCode: 403,
        error: 'Artikel yang sudah diarsipkan tidak dapat diubah lagi.',
      };
    }
  }

  const title = String(body.title ?? existing?.title ?? '').trim().replace(/\s+/g, ' ');
  const content = String(body.content ?? existing?.content ?? '').trim();

  if (title.length < 5 || title.length > 180) {
    return { valid: false, statusCode: 400, error: 'Judul berita harus diisi antara 5 sampai 180 karakter.' };
  }
  if (content.length < 20 || content.length > 20000) {
    return { valid: false, statusCode: 400, error: 'Isi berita minimal 20 karakter agar informatif.' };
  }

  // Enforce strict visibility boundary
  const requestedVisibility = normalizeVisibility(body.visibility ?? existing?.visibility ?? 'publik');
  if (!canPublishInternal && requestedVisibility !== 'publik') {
    return {
      valid: false,
      statusCode: 403,
      error: 'Guru mapel hanya dapat mengirim berita bertag Publik. Info Internal khusus untuk Wakasek, Kesiswaan, Kurikulum, atau Admin.',
    };
  }
  const visibility = canPublishInternal ? requestedVisibility : 'publik';

  // Enforce category allowlist by visibility & role
  const rawCategory = body.category ?? existing?.category;
  const category = normalizeEditorialCategory(rawCategory, visibility);
  if (visibility === 'internal' && !EDITORIAL_INTERNAL_CATEGORIES.includes(category)) {
    return {
      valid: false,
      statusCode: 400,
      error: 'Pilih kategori khusus Internal (Rapat & Kedinasan, Kurikulum & Evaluasi, atau Kesiswaan Internal).',
    };
  }
  if (visibility !== 'internal' && !EDITORIAL_PUBLIC_CATEGORIES.includes(category)) {
    return {
      valid: false,
      statusCode: 400,
      error: 'Pilih kategori berita Publik yang tersedia.',
    };
  }
  if (!canPublishInternal && !EDITORIAL_TEACHER_CATEGORIES.includes(category)) {
    return {
      valid: false,
      statusCode: 403,
      error: 'Kategori Pengumuman & Agenda resmi sekolah khusus untuk Wakasek, Kesiswaan, Kurikulum, atau Admin.',
    };
  }

  // Enforce status workflow by role
  const requestedRawStatus = body.status
    ? normalizeStatus(body.status, 'menunggu_review')
    : body.isPublished === false || body.published === false
      ? 'draft'
      : body.isPublished === true || body.published === true
        ? 'tayang'
        : existing?.status || (isModerator ? 'tayang' : 'menunggu_review');

  let finalStatus;
  if (isModerator) {
    finalStatus = requestedRawStatus;
  } else if (canPublishInternal && visibility === 'internal') {
    // Wakasek / Kesiswaan / Kurikulum / Kepsek can publish pure internal notices directly or save draft
    finalStatus = requestedRawStatus === 'draft' ? 'draft' : 'tayang';
  } else {
    // Regular teachers (and Wakasek submitting Public/Both) -> Draft or Review Queue
    finalStatus = requestedRawStatus === 'draft' ? 'draft' : 'menunggu_review';
  }

  // Validate images (max 3 photos, raster only)
  const rawGallery = Array.isArray(body.gallery) ? body.gallery : existing?.gallery;
  if (Array.isArray(body.gallery) && body.gallery.length > MAX_EDITORIAL_PHOTOS) {
    return {
      valid: false,
      statusCode: 400,
      error: `Maksimal ${MAX_EDITORIAL_PHOTOS} foto dokumentasi per artikel.`,
    };
  }
  if (body.image && typeof body.image === 'string' && body.image.trim() && !sanitizeEditorialImageUrl(body.image)) {
    return {
      valid: false,
      statusCode: 400,
      error: 'Format atau ukuran foto sampul tidak valid. Gunakan foto JPG/PNG/WebP maksimal 350 KB.',
    };
  }
  if (Array.isArray(body.gallery)) {
    for (const entry of body.gallery) {
      const url = typeof entry === 'string' ? entry : entry?.url;
      if (url && !sanitizeEditorialImageUrl(url)) {
        return {
          valid: false,
          statusCode: 400,
          error: 'Salah satu foto memiliki format tidak didukung atau ukurannya terlalu besar (maks 350 KB per foto).',
        };
      }
    }
  }

  const gallery = normalizeEditorialGallery(
    body.gallery !== undefined ? body.gallery : existing?.gallery,
    body.image !== undefined ? body.image : existing?.image
  );
  const coverImage = gallery[0]?.url || null;

  const date = normalizeDateYMD(body.date, existing?.date || getTodayJakartaYMD());
  const majorTag = normalizeMajorTag(body.majorTag ?? existing?.majorTag ?? 'Umum');
  const audience = visibility === 'publik'
    ? 'semua'
    : normalizeAudience(body.audience ?? existing?.audience ?? 'semua');
  const pinned = isModerator || (canPublishInternal && visibility === 'internal')
    ? Boolean(body.pinned ?? existing?.pinned ?? false)
    : false;
  const expiresAt = visibility === 'publik'
    ? null
    : normalizeDateYMD(body.expiresAt !== undefined ? body.expiresAt : existing?.expiresAt, null);

  const author = isModerator && body.author
    ? String(body.author).trim().slice(0, 80)
    : existing?.author || authUser.name || 'Guru SMK MU4RA';
  const authorUserId = existing?.authorUserId || authUser.id || null;
  const authorRoleLabel = existing?.authorRoleLabel || resolveAuthorRoleLabel(authUser);

  // Clear old review note when author resubmits for review
  const reviewNote = isModerator
    ? String(body.reviewNote !== undefined ? body.reviewNote : existing?.reviewNote || '').trim()
    : finalStatus === 'menunggu_review'
      ? ''
      : existing?.reviewNote || '';

  const reviewedBy = isModerator && finalStatus === 'tayang'
    ? authUser.name || 'Admin Profil'
    : existing?.reviewedBy || null;
  const reviewedAt = isModerator && finalStatus === 'tayang'
    ? new Date().toISOString()
    : existing?.reviewedAt || null;

  const excerpt = buildAutoExcerpt(content, body.excerpt !== undefined ? body.excerpt : '');
  const isPublished = finalStatus === 'tayang' && (visibility === 'publik' || visibility === 'keduanya');

  const encodedContent = encodeEditorialContent(content, {
    visibility,
    audience,
    status: finalStatus,
    majorTag,
    pinned,
    expiresAt,
    authorUserId,
    authorRoleLabel,
    reviewNote,
    reviewedBy,
    reviewedAt,
    gallery,
    coverImage,
  });

  return {
    valid: true,
    status: finalStatus,
    visibility,
    dbFields: {
      title,
      excerpt,
      content: encodedContent,
      category,
      author,
      date,
      image: coverImage,
      isPublished,
    },
  };
}

/**
 * Applies a Portal Control Unit moderation action on an existing decoded article.
 */
export function applyEditorialReviewAction(existing, payload = {}, authUser) {
  const caps = getEditorialCapabilities(authUser);
  if (!caps.canModeratePortalNews) {
    return {
      valid: false,
      statusCode: 403,
      error: 'Hanya Admin Profil atau Staff yang dapat memoderasi antrean berita.',
    };
  }
  if (!existing) {
    return { valid: false, statusCode: 404, error: 'Artikel tidak ditemukan.' };
  }

  const action = String(payload.action || '').trim().toLowerCase();
  const validActions = new Set(['approve', 'revise', 'archive', 'unarchive', 'pin', 'unpin']);
  if (!validActions.has(action)) {
    return { valid: false, statusCode: 400, error: 'Aksi moderasi tidak dikenal.' };
  }

  const note = String(payload.reviewNote || '').trim().slice(0, 400);
  if (action === 'revise' && note.length < 4) {
    return {
      valid: false,
      statusCode: 400,
      error: 'Tuliskan catatan revisi singkat agar penulis tahu bagian yang perlu diperbaiki.',
    };
  }

  let nextStatus = existing.status;
  let nextPinned = existing.pinned;
  let nextNote = existing.reviewNote || '';

  if (action === 'approve') {
    nextStatus = 'tayang';
    nextNote = '';
  } else if (action === 'revise') {
    nextStatus = 'revisi';
    nextNote = note;
    nextPinned = false;
  } else if (action === 'archive') {
    nextStatus = 'arsip';
    nextPinned = false;
  } else if (action === 'unarchive') {
    nextStatus = 'tayang';
  } else if (action === 'pin') {
    nextPinned = true;
  } else if (action === 'unpin') {
    nextPinned = false;
  }

  const title = payload.title !== undefined ? String(payload.title).trim().replace(/\s+/g, ' ') : existing.title;
  if (title.length < 5 || title.length > 180) {
    return { valid: false, statusCode: 400, error: 'Judul berita harus diisi antara 5 sampai 180 karakter.' };
  }
  const content = payload.content !== undefined ? String(payload.content).trim() : existing.content;
  if (content.length < 20 || content.length > 20000) {
    return { valid: false, statusCode: 400, error: 'Isi berita harus antara 20 sampai 20.000 karakter.' };
  }
  const category = payload.category
    ? normalizeEditorialCategory(payload.category, existing.visibility)
    : existing.category;
  const majorTag = payload.majorTag ? normalizeMajorTag(payload.majorTag) : existing.majorTag;
  const excerpt = buildAutoExcerpt(
    content,
    payload.excerpt !== undefined ? payload.excerpt : existing.excerpt
  );
  const isPublished = nextStatus === 'tayang' && (existing.visibility === 'publik' || existing.visibility === 'keduanya');

  const encodedContent = encodeEditorialContent(content, {
    visibility: existing.visibility,
    audience: existing.audience,
    status: nextStatus,
    majorTag,
    pinned: nextPinned,
    expiresAt: existing.expiresAt,
    authorUserId: existing.authorUserId,
    authorRoleLabel: existing.authorRoleLabel,
    reviewNote: nextNote,
    reviewedBy: authUser?.name || 'Admin Profil',
    reviewedAt: new Date().toISOString(),
    gallery: existing.gallery,
    coverImage: existing.image,
  });

  return {
    valid: true,
    action,
    status: nextStatus,
    pinned: nextPinned,
    dbFields: {
      title,
      excerpt,
      content: encodedContent,
      category,
      author: existing.author,
      date: existing.date,
      image: existing.image,
      isPublished,
    },
  };
}
