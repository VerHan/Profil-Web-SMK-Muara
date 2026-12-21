import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import {
  createCorsOptions,
  getSessionSecret,
  isPrivateOrBlockedHost,
  validateSafeWebhookUrl,
} from './authUtils.js';
import {
  createTokenVersionGuard,
  dispatchWebhookPayload,
} from './modules/auditService.js';
import { validateBridgeTargetUrl } from './modules/bridgeService.js';
import { createPortalApiApp } from './modules/portalBackend.js';
import {
  buildSafeCsvContent,
  sanitizeSpreadsheetCell,
} from '../src/utils/csvExport.js';

function evalCors(origin, host = 'smk-mu4ra.example.com') {
  return new Promise((resolve) => {
    const fn = createCorsOptions();
    fn(
      { headers: { origin, host } },
      (_err, opts) => resolve(opts)
    );
  });
}

test('CORS allows exact same host and explicit allowlist, rejects wildcard subdomains', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAppUrl = process.env.APP_URL;
  const prevAllow = process.env.ALLOWED_CORS_ORIGINS;
  try {
    process.env.NODE_ENV = 'production';
    process.env.APP_URL = 'https://smk-mu4ra.example.com';
    process.env.ALLOWED_CORS_ORIGINS = 'https://portal-mitra.example.org';

    const evilVercel = await evalCors('https://evil.vercel.app');
    assert.equal(evilVercel.origin, false);

    const evilRunApp = await evalCors('https://evil.run.app');
    assert.equal(evilRunApp.origin, false);

    const evilSchId = await evalCors('https://attacker.sch.id');
    assert.equal(evilSchId.origin, false);

    const noOrigin = await evalCors(undefined);
    assert.equal(noOrigin.origin, false);

    const sameHost = await evalCors('https://smk-mu4ra.example.com', 'smk-mu4ra.example.com');
    assert.equal(sameHost.origin, true);

    const explicitAllowed = await evalCors('https://portal-mitra.example.org');
    assert.equal(explicitAllowed.origin, true);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
    if (prevAllow === undefined) delete process.env.ALLOWED_CORS_ORIGINS;
    else process.env.ALLOWED_CORS_ORIGINS = prevAllow;
  }
});

test('getSessionSecret never derives from APP_URL or predictable public env vars', () => {
  const prevJwt = process.env.JWT_SECRET;
  const prevAppUrl = process.env.APP_URL;
  const prevKService = process.env.K_SERVICE;
  try {
    delete process.env.JWT_SECRET;
    process.env.APP_URL = 'https://public-app.example.com';
    process.env.K_SERVICE = 'public-service';

    const derivedFromPublicUrl = crypto
      .createHmac('sha256', 'sia-smk-mu4ra-session-key-v1')
      .update('https://public-app.example.com')
      .digest('hex');
    const derivedFromService = crypto
      .createHmac('sha256', 'sia-smk-mu4ra-session-key-v1')
      .update('public-service')
      .digest('hex');

    const secret = getSessionSecret();
    assert.ok(secret && secret.length >= 32);
    assert.notEqual(secret, derivedFromPublicUrl);
    assert.notEqual(secret, derivedFromService);

    process.env.JWT_SECRET = 'explicit-strong-secret-for-test-123456';
    assert.equal(getSessionSecret(), 'explicit-strong-secret-for-test-123456');
  } finally {
    if (prevJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevJwt;
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
    if (prevKService === undefined) delete process.env.K_SERVICE;
    else process.env.K_SERVICE = prevKService;
  }
});

test('isPrivateOrBlockedHost blocks obfuscated IPv4 and IPv4-mapped IPv6 literals', () => {
  const blockedHosts = [
    'localhost',
    '127.0.0.1',
    '127.1',
    '0177.0.0.1',
    '0x7f000001',
    '2130706433',
    '169.254.169.254',
    '10.0.0.5',
    '192.168.1.1',
    '172.16.0.1',
    'metadata.google.internal',
    '[::1]',
    '[::ffff:127.0.0.1]',
    '[::ffff:7f00:1]',
    '[::ffff:a9fe:a9fe]',
    '[::ffff:169.254.169.254]',
    '[fd00::1]',
  ];
  for (const h of blockedHosts) {
    assert.equal(isPrivateOrBlockedHost(h), true, `Expected ${h} to be blocked`);
  }
  assert.equal(isPrivateOrBlockedHost('hooks.example.com'), false);
  assert.equal(validateSafeWebhookUrl('http://0177.0.0.1/internal').valid, false);
  assert.equal(validateBridgeTargetUrl('http://portal.example.com', { isProduction: true }).valid, false);
  assert.equal(validateBridgeTargetUrl('https://[::ffff:7f00:1]/', { isProduction: true }).valid, false);
  assert.equal(validateBridgeTargetUrl('https://portal.example.com', { isProduction: true }).valid, true);
});

test('createTokenVersionGuard fails closed with HTTP 503 when lookup throws', async () => {
  const guard = createTokenVersionGuard({
    lookupUserState: async () => {
      throw new Error('DB connection lost');
    },
  });

  const req = {
    path: '/ppdb',
    authUser: { id: 'u1', tokenVersion: 1 },
  };
  let statusCode = 200;
  let body = null;
  let nextCalled = false;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  await guard.middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(req.authUser, null);
  assert.equal(statusCode, 503);
  assert.equal(body.success, false);
});

test('dispatchWebhookPayload disables redirects on outbound fetches', async () => {
  let capturedOptions = null;
  const fakeFetch = async (_url, opts) => {
    capturedOptions = opts;
    return { ok: true, status: 200 };
  };
  const result = await dispatchWebhookPayload(
    'https://hooks.example.com/notify',
    { event: 'test' },
    { fetchImpl: fakeFetch }
  );
  assert.equal(result.ok, true);
  assert.equal(capturedOptions?.redirect, 'error');
});

test('CSV export neutralizes spreadsheet formula injection and prepends UTF-8 BOM', () => {
  assert.equal(sanitizeSpreadsheetCell('=HYPERLINK("http://evil.com","click")'), "'=HYPERLINK(\"http://evil.com\",\"click\")");
  assert.equal(sanitizeSpreadsheetCell('+1+1'), "'+1+1");
  assert.equal(sanitizeSpreadsheetCell('-2+3'), "'-2+3");
  assert.equal(sanitizeSpreadsheetCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
  assert.equal(sanitizeSpreadsheetCell('  =CMD|calc'), "'  =CMD|calc");
  assert.equal(sanitizeSpreadsheetCell('-'), '-');

  const csv = buildSafeCsvContent([
    { Nama: '=EVIL()', Catatan: 'Aman, normal "teks"' },
  ]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes("'=EVIL()"));
  assert.ok(csv.includes('"Aman, normal ""teks"""'));
});

test('Portal API rejects default admin123 login and spoofed vercel-cron header', async () => {
  const prevAdminPwd = process.env.SEED_PORTAL_ADMIN_PASSWORD;
  const prevCronSecret = process.env.CRON_SECRET;
  const prevVercel = process.env.VERCEL;
  let server;
  try {
    delete process.env.SEED_PORTAL_ADMIN_PASSWORD;
    delete process.env.CRON_SECRET;
    process.env.VERCEL = '1';

    const app = createPortalApiApp({ prisma: null, seedUsersOverride: null });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' }),
    });
    assert.equal(loginRes.status, 401);

    const cronRes = await fetch(`${base}/api/keep-alive/ping`, {
      method: 'GET',
      headers: { 'User-Agent': 'vercel-cron/1.0' },
    });
    assert.equal(cronRes.status, 401);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (prevAdminPwd === undefined) delete process.env.SEED_PORTAL_ADMIN_PASSWORD;
    else process.env.SEED_PORTAL_ADMIN_PASSWORD = prevAdminPwd;
    if (prevCronSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prevCronSecret;
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  }
});

test('JWT verification pins HS256 and /auth/me preserves short rememberMe=false session TTL', async () => {
  const { signToken, verifyToken } = await import('./authUtils.js');
  const prevJwt = process.env.JWT_SECRET;
  const prevAdminPwd = process.env.SEED_PORTAL_ADMIN_PASSWORD;
  let server;
  try {
    process.env.JWT_SECRET = 'jwt-lifecycle-test-secret-abcdef123456';
    process.env.SEED_PORTAL_ADMIN_PASSWORD = 'StrongTestPassword!99';

    // Forged non-HS256 header signed with the real secret must still be rejected
    const fakeHeader = Buffer.from(JSON.stringify({ alg: 'HS512', typ: 'JWT' })).toString('base64url');
    const fakePayload = Buffer.from(
      JSON.stringify({ sub: 'u1', role: 'admin', exp: Math.floor(Date.now() / 1000) + 3600 })
    ).toString('base64url');
    const fakeSig = crypto
      .createHmac('sha256', process.env.JWT_SECRET)
      .update(`${fakeHeader}.${fakePayload}`)
      .digest('base64url');
    assert.equal(verifyToken(`${fakeHeader}.${fakePayload}.${fakeSig}`), null);

    // Short session token (rememberMe: false) must remain rememberMe: false on /auth/me refresh
    const app = createPortalApiApp({ prisma: null, seedUsersOverride: null });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'StrongTestPassword!99', rememberMe: false }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    assert.equal(verifyToken(loginBody.token)?.rememberMe, false);

    const meRes = await fetch(`${base}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(verifyToken(meBody.token)?.rememberMe, false);

    // Mismatched Origin on cookie-authenticated mutation must be rejected even with X-Requested-With
    const cookieToken = signToken({ id: 'env-admin', username: 'admin', name: 'Admin', role: 'admin' }, { rememberMe: false });
    const csrfRes = await fetch(`${base}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: `sia_session=${encodeURIComponent(cookieToken)}`,
        Origin: 'https://evil.example.com',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    assert.equal(csrfRes.status, 403);
    assert.equal(meRes.headers.get('x-powered-by'), null);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (prevJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevJwt;
    if (prevAdminPwd === undefined) delete process.env.SEED_PORTAL_ADMIN_PASSWORD;
    else process.env.SEED_PORTAL_ADMIN_PASSWORD = prevAdminPwd;
  }
});

test('getClientIp ignores spoofed X-Forwarded-For, sanitizeSafeUrl blocks protocol-relative URLs, and verifyToken requires sub', async () => {
  const { getClientIp, sanitizeSafeUrl, verifyToken } = await import('./authUtils.js');

  assert.equal(
    getClientIp({
      ip: '203.0.113.10',
      headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.10' },
      socket: { remoteAddress: '10.0.0.1' },
    }),
    '203.0.113.10'
  );
  assert.equal(
    getClientIp({
      headers: { 'x-forwarded-for': '1.2.3.4' },
      socket: { remoteAddress: '198.51.100.5' },
    }),
    '198.51.100.5'
  );

  assert.equal(sanitizeSafeUrl('//evil.example/phish'), null);
  assert.equal(sanitizeSafeUrl('/\\evil.example/phish'), null);
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('/images/hero.webp'), '/images/hero.webp');
  assert.equal(sanitizeSafeUrl('https://smkmu4ra.sch.id/berita'), 'https://smkmu4ra.sch.id/berita');

  const prevJwt = process.env.JWT_SECRET;
  try {
    process.env.JWT_SECRET = 'jwt-sub-check-secret-9876543210abcdef';
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({ role: 'admin', exp: Math.floor(Date.now() / 1000) + 3600 })
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', process.env.JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
    assert.equal(verifyToken(`${header}.${payload}.${sig}`), null);
  } finally {
    if (prevJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevJwt;
  }
});

test('PPDB challenge nonce prevents replay and editorial moderation enforces length bounds', async () => {
  const { createPpdbChallenge, verifyPpdbChallenge } = await import('./modules/ppdbService.js');
  const { applyEditorialReviewAction } = await import('./modules/editorialService.js');

  const prevJwt = process.env.JWT_SECRET;
  try {
    process.env.JWT_SECRET = 'ppdb-challenge-replay-secret-12345678';
    const challenge = createPpdbChallenge();
    const [a, b] = challenge.question.split('+').map((n) => Number(n.trim()));
    const consumed = new Map();

    const first = verifyPpdbChallenge(challenge.challengeToken, a + b, { consumedNonces: consumed });
    assert.equal(first.valid, true);

    const replay = verifyPpdbChallenge(challenge.challengeToken, a + b, { consumedNonces: consumed });
    assert.equal(replay.valid, false);

    const adminUser = { id: 'admin-1', name: 'Admin', role: 'admin' };
    const existingArticle = {
      id: 'art-1',
      title: 'Judul Artikel Valid',
      content: 'Isi artikel yang sudah cukup panjang untuk lolos validasi minimal dua puluh karakter.',
      excerpt: 'Ringkasan',
      category: 'Pembelajaran & Praktik',
      author: 'Guru A',
      authorUserId: 'guru-1',
      authorRoleLabel: 'Guru Mapel',
      date: '2026-12-20',
      image: null,
      gallery: [],
      visibility: 'publik',
      audience: 'semua',
      status: 'menunggu_review',
      majorTag: 'Umum',
      pinned: false,
      expiresAt: null,
      reviewNote: '',
    };

    assert.equal(
      applyEditorialReviewAction(existingArticle, { action: 'approve', title: 'Hi' }, adminUser).valid,
      false
    );
    assert.equal(
      applyEditorialReviewAction(existingArticle, { action: 'approve', title: 'A'.repeat(181) }, adminUser).valid,
      false
    );
    assert.equal(
      applyEditorialReviewAction(existingArticle, { action: 'approve', content: 'Terlalu pendek' }, adminUser).valid,
      false
    );
    assert.equal(
      applyEditorialReviewAction(existingArticle, { action: 'approve', content: 'B'.repeat(20001) }, adminUser).valid,
      false
    );
    assert.equal(
      applyEditorialReviewAction(existingArticle, { action: 'approve' }, adminUser).valid,
      true
    );
  } finally {
    if (prevJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevJwt;
  }
});

test('POST /api/auth/login returns uniform 401 and PUT /api/ppdb/:id rejects invalid phone numbers', async () => {
  const { signToken } = await import('./authUtils.js');
  const prevJwt = process.env.JWT_SECRET;
  const prevAdminPwd = process.env.SEED_PORTAL_ADMIN_PASSWORD;
  let server;
  try {
    process.env.JWT_SECRET = 'portal-pass3-test-secret-abcdef123456';
    process.env.SEED_PORTAL_ADMIN_PASSWORD = 'StrongTestPassword!99';

    const app = createPortalApiApp({ prisma: null, seedUsersOverride: null });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    const missingUserRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'tidak_ada_user', password: 'WrongPassword1!' }),
    });
    const wrongPassRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'WrongPassword1!' }),
    });
    assert.equal(missingUserRes.status, 401);
    assert.equal(wrongPassRes.status, 401);
    const missingBody = await missingUserRes.json();
    const wrongBody = await wrongPassRes.json();
    assert.equal(missingBody.error, wrongBody.error);

    const adminToken = signToken({ id: 'env-admin', username: 'admin', name: 'Admin', role: 'admin' });
    const listRes = await fetch(`${base}/api/ppdb`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    const listArr = Array.isArray(listBody) ? listBody : listBody.data;
    const sampleId = listArr?.[0]?.id;
    assert.ok(sampleId, 'Expected seeded in-memory PPDB record');

    const badStudentPhone = await fetch(`${base}/api/ppdb/${sampleId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ phoneStudent: 'abc123' }),
    });
    assert.equal(badStudentPhone.status, 400);

    const badParentPhone = await fetch(`${base}/api/ppdb/${sampleId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ phoneParent: '12345' }),
    });
    assert.equal(badParentPhone.status, 400);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (prevJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevJwt;
    if (prevAdminPwd === undefined) delete process.env.SEED_PORTAL_ADMIN_PASSWORD;
    else process.env.SEED_PORTAL_ADMIN_PASSWORD = prevAdminPwd;
  }
});

