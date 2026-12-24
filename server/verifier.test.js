import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  buildPpdbChecklistRows,
  buildVerifierExportRows,
  computeCompleteness,
  computePaymentSummary,
  createEmptyChecklist,
  filterVerifierRecords,
  isValidSafeScanRef,
  maskSensitiveDigits,
  validateNik,
  validateNisn,
  validateNoKk,
} from '../src/utils/verifierLogic.js';
import { createPortalApiApp } from './modules/portalBackend.js';

test('maskSensitiveDigits hides leading digits and validateNik/NoKk/Nisn enforce exact lengths', () => {
  assert.equal(maskSensitiveDigits('3320012345678901'), '••••••••••••8901');
  assert.equal(maskSensitiveDigits(''), 'Belum diisi');

  assert.equal(validateNik('').valid, true);
  assert.equal(validateNik('3320012345678901').valid, true);
  assert.equal(validateNik('33200123').valid, false);

  assert.equal(validateNoKk('3320019999990001').valid, true);
  assert.equal(validateNoKk('123').valid, false);

  assert.equal(validateNisn('0091234567').valid, true);
  assert.equal(validateNisn('009123').valid, false);
});

test('computeCompleteness tracks missing physical docs and identity flags accurately', () => {
  const empty = createEmptyChecklist();
  const initial = computeCompleteness(empty, { hasNik: false, hasKkNumber: false, hasNisn: false });
  assert.equal(initial.status, 'belum_lengkap');
  assert.equal(initial.doneCount, 0);
  assert.equal(initial.totalCount, 8);
  assert.ok(initial.missingItems.includes('KTP Ortu'));
  assert.ok(initial.missingItems.includes('Akte'));
  assert.ok(initial.missingItems.includes('NIK'));
  assert.ok(!initial.missingItems.includes('No. KK'));

  // Backward compatibility: older record without ktpOrtu treats it as missing ('belum')
  const legacyPartial = computeCompleteness(
    { formulirFisik: 'ada', akte: 'ada', kk: 'revisi', ijazahSkl: 'ada', pasFoto: 'ada' },
    { hasNik: true, hasKkNumber: false, hasNisn: true }
  );
  assert.equal(legacyPartial.status, 'belum_lengkap');
  assert.deepEqual(legacyPartial.missingItems, ['Berkas KK (Revisi)', 'KTP Ortu']);

  const full = computeCompleteness(
    { formulirFisik: 'ada', akte: 'ada', kk: 'ada', ijazahSkl: 'ada', pasFoto: 'ada', ktpOrtu: 'ada', kip: 'belum' },
    { hasNik: true, hasKkNumber: false, hasNisn: true }
  );
  assert.equal(full.status, 'lengkap');
  assert.equal(full.missingItems.length, 0);
  assert.ok(!initial.missingItems.includes('KIP'));
});

test('buildPpdbChecklistRows splits legacy merged KK+Akta and appends missing KTP Ortu & optional KIP', () => {
  const legacy = [
    'Fotokopi Ijazah / Surat Keterangan Lulus (SKL) SMP/MTs (2 lembar)',
    'Fotokopi Kartu Keluarga (KK) dan Akta Kelahiran (masing-masing 2 lembar)',
    'Pas foto berwarna ukuran 3x4 terbaru (4 lembar)',
    'Membawa bukti pendaftaran ini (cetak/PDF) atau menyebutkan Nomor Pendaftaran di loket',
    'Map snelhecter warna biru',
  ];
  const rows = buildPpdbChecklistRows(legacy);
  const keys = rows.map((r) => r.key);
  assert.ok(keys.includes('ijazahSkl'));
  assert.ok(keys.includes('kk'));
  assert.ok(keys.includes('akte'));
  assert.ok(keys.includes('ktpOrtu'));
  assert.ok(keys.includes('pasFoto'));
  assert.ok(keys.includes('formulirFisik'));
  assert.ok(keys.includes('kip'));
  assert.ok(rows.some((r) => r.label.includes('Map snelhecter')));
  assert.equal(rows.find((r) => r.key === 'kip').optional, true);
  assert.equal(rows.find((r) => r.key === 'ktpOrtu').optional, false);
});

test('computePaymentSummary calculates belum_bayar, cicilan, lunas, and remaining amount', () => {
  assert.deepEqual(computePaymentSummary(900000, 0), {
    feeTotal: 900000,
    paidTotal: 0,
    remaining: 900000,
    status: 'belum_bayar',
  });
  assert.deepEqual(computePaymentSummary(900000, 350000), {
    feeTotal: 900000,
    paidTotal: 350000,
    remaining: 550000,
    status: 'cicilan',
  });
  assert.deepEqual(computePaymentSummary(900000, 900000), {
    feeTotal: 900000,
    paidTotal: 900000,
    remaining: 0,
    status: 'lunas',
  });
});

test('filterVerifierRecords filters by missing items, payment, major, and folder location', () => {
  const sample = [
    {
      regNumber: 'PPDB-2026-00001',
      name: 'Ahmad Fauzi',
      schoolOrigin: 'SMPN 1 Bangsri',
      majorChoice: 'TKR',
      mapLocation: 'Rak A - 01',
      completenessStatus: 'belum_lengkap',
      missingItems: ['Akte', 'NIK'],
      feeTotal: 900000,
      paidTotal: 300000,
      paymentStatus: 'cicilan',
    },
    {
      regNumber: 'PPDB-2026-00002',
      name: 'Siti Rahma',
      schoolOrigin: 'MTs Al-Falah',
      majorChoice: 'DKV',
      mapLocation: 'Rak B - 04',
      completenessStatus: 'lengkap',
      missingItems: [],
      feeTotal: 875000,
      paidTotal: 875000,
      paymentStatus: 'lunas',
    },
  ];

  assert.equal(filterVerifierRecords(sample, { filter: 'kurang' }).length, 1);
  assert.equal(filterVerifierRecords(sample, { filter: 'lengkap' }).length, 1);
  assert.equal(filterVerifierRecords(sample, { filter: 'belum_lunas' }).length, 1);
  assert.equal(filterVerifierRecords(sample, { filter: 'lunas', major: 'DKV' }).length, 1);
  assert.equal(filterVerifierRecords(sample, { search: 'Rak A' })[0].regNumber, 'PPDB-2026-00001');
  assert.equal(filterVerifierRecords(sample, { search: 'siti' })[0].regNumber, 'PPDB-2026-00002');
});

test('buildVerifierExportRows excludes raw NIK/KK and isValidSafeScanRef blocks unsafe schemes', () => {
  const rows = buildVerifierExportRows([
    {
      regNumber: 'PPDB-2026-00001',
      name: 'Ahmad',
      nik: '3320012345678901',
      noKk: '3320019999990001',
      hasNik: true,
      hasKkNumber: true,
      hasNisn: false,
      completenessStatus: 'belum_lengkap',
      missingItems: ['NISN'],
      feeTotal: 900000,
      paidTotal: 300000,
    },
  ]);
  const serialized = JSON.stringify(rows);
  assert.equal(serialized.includes('3320012345678901'), false);
  assert.equal(serialized.includes('3320019999990001'), false);
  assert.equal(rows[0]['NIK Terisi'], 'Ya');
  assert.equal(rows[0]['NISN Terisi'], 'Belum');

  assert.equal(isValidSafeScanRef('https://drive.google.com/file/d/abc'), true);
  assert.equal(isValidSafeScanRef(''), true);
  assert.equal(isValidSafeScanRef('javascript:alert(1)'), false);
  assert.equal(isValidSafeScanRef('data:text/html,<script>'), false);
  assert.equal(isValidSafeScanRef('file:///etc/passwd'), false);
  assert.equal(isValidSafeScanRef('//evil.example/scan.png'), false);
  assert.equal(isValidSafeScanRef('/\\evil.example/scan.png'), false);
});

test('GET /api/bridge/ppdb-search enforces secret auth and searches across all statuses', async () => {
  const prevSecret = process.env.PORTAL_SYNC_SECRET;
  const prevJwt = process.env.JWT_SECRET;
  let server;
  try {
    process.env.PORTAL_SYNC_SECRET = 'bridge-verifier-test-secret-987654321';
    process.env.JWT_SECRET = 'jwt-bridge-verifier-test-1234567890';

    const app = createPortalApiApp({ prisma: null, seedUsersOverride: null });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    const unauth = await fetch(`${base}/api/bridge/ppdb-search?q=bagas`);
    assert.equal(unauth.status, 401);

    const authRes = await fetch(`${base}/api/bridge/ppdb-search?q=PPDB-2026-10001`, {
      headers: { 'X-Portal-Sync-Key': process.env.PORTAL_SYNC_SECRET },
    });
    assert.equal(authRes.status, 200);
    const body = await authRes.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].regNumber, 'PPDB-2026-10001');
    assert.equal(body.data[0].nik, undefined);
    assert.equal(body.data[0].noKk, undefined);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (prevSecret === undefined) delete process.env.PORTAL_SYNC_SECRET;
    else process.env.PORTAL_SYNC_SECRET = prevSecret;
    if (prevJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevJwt;
  }
});
