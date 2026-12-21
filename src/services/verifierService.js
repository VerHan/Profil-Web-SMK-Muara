/* ============================================================
   verifierService.js — Firebase Data Layer for Verifikator PPDB
   Collections:
   - /verifikasi_records/{regNumber}
   - /verifikasi_records/{regNumber}/private/identity (NIK/KK/NISN isolated)
   - /verifikasi_records/{regNumber}/documents/{docKey}
   - /verifikasi_records/{regNumber}/payments/{paymentId} (append-only ledger)
   - /verifikasi_logs/{logId} (append-only audit log, zero raw NIK/KK)
   - /admins/{uid} (admin-only staff allowlist management)
   ============================================================ */

import {
  addDoc,
  collection,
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
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  CHECKLIST_ITEMS,
  computeCompleteness,
  computePaymentSummary,
  createEmptyChecklist,
  isValidSafeScanRef,
  VALID_CHECKLIST_KEYS,
  VALID_DOC_STATUSES,
  VALID_PAYMENT_METHODS,
  validateNik,
  validateNisn,
  validateNoKk,
} from '../utils/verifierLogic';

const REG_NUM_RE = /^PPDB-\d{4}-\d{5,6}$/;
const MAX_SCAN_DATA_URL_LEN = 480000;
const SAFE_RASTER_RE = /^data:image\/(jpeg|jpg|webp|png);base64,[A-Za-z0-9+/=]+$/i;

function cleanStr(raw, maxLen = 200) {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function getTodayYmdWib() {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const out = fmt.format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    /* fallback */
  }
  return new Date().toISOString().slice(0, 10);
}

function formatTs(ts) {
  if (!ts) return '';
  if (typeof ts.toDate === 'function') return ts.toDate().toISOString();
  if (typeof ts === 'string') return ts;
  return '';
}

function assertValidRegNumber(regNumber) {
  const clean = String(regNumber || '').trim();
  if (!REG_NUM_RE.test(clean)) {
    throw new Error('Format nomor pendaftaran tidak valid.');
  }
  return clean;
}

function getActorInfo() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sesi login tidak ditemukan. Silakan masuk kembali.');
  }
  return {
    uid: user.uid,
    name: cleanStr(user.displayName || user.email || 'Petugas Verifikasi', 100) || 'Petugas Verifikasi',
  };
}

function normalizeChecklistMap(raw) {
  const out = createEmptyChecklist();
  if (!raw || typeof raw !== 'object') return out;
  for (const key of VALID_CHECKLIST_KEYS) {
    const val = String(raw[key] || 'belum');
    out[key] = VALID_DOC_STATUSES.includes(val) ? val : 'belum';
  }
  return out;
}

function mapVerifierRecord(snap) {
  const d = snap.data() || {};
  const checklist = normalizeChecklistMap(d.checklist);
  const feeTotal = Math.max(0, Math.round(Number(d.feeTotal) || 0));
  const paidTotal = Math.max(0, Math.round(Number(d.paidTotal) || 0));
  const pay = computePaymentSummary(feeTotal, paidTotal);
  return {
    id: snap.id,
    regNumber: d.regNumber || snap.id,
    intakeId: d.intakeId || '',
    name: d.name || '',
    gender: d.gender === 'P' ? 'P' : 'L',
    schoolOrigin: d.schoolOrigin || '-',
    majorChoice: d.majorChoice || 'TKR',
    track: d.track || 'Reguler',
    phoneStudent: d.phoneStudent || '-',
    phoneParent: d.phoneParent || '-',
    address: d.address || '-',
    fatherName: d.fatherName || '',
    motherName: d.motherName || '',
    guardianJob: d.guardianJob || '',
    mapLocation: d.mapLocation || '',
    completenessStatus: d.completenessStatus === 'lengkap' ? 'lengkap' : 'belum_lengkap',
    checklist,
    missingItems: Array.isArray(d.missingItems) ? d.missingItems.slice(0, 10) : [],
    feeTotal: pay.feeTotal,
    paidTotal: pay.paidTotal,
    remaining: pay.remaining,
    paymentStatus: pay.status,
    hasNik: Boolean(d.hasNik),
    hasKkNumber: Boolean(d.hasKkNumber),
    hasNisn: Boolean(d.hasNisn),
    verifiedByUid: d.verifiedByUid || '',
    verifiedByName: d.verifiedByName || '',
    notes: d.notes || '',
    createdAt: formatTs(d.createdAt),
    updatedAt: formatTs(d.updatedAt),
  };
}

async function writeVerifierLog(action, regNumber = '', summary = '') {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'verifikasi_logs'), {
      actorUid: user.uid,
      actorName: cleanStr(user.displayName || user.email || 'Petugas Verifikasi', 100) || 'Petugas Verifikasi',
      regNumber: cleanStr(regNumber, 20),
      action: cleanStr(action, 80),
      summary: cleanStr(summary, 400),
      createdAt: serverTimestamp(),
    });
  } catch {
    /* Non-blocking audit log */
  }
}

export async function fsLogVerifierExport({
  studentCount = 0,
  embeddedImageCount = 0,
  includeSensitiveIds = false,
} = {}) {
  const modeLabel = includeSensitiveIds ? 'dengan NIK & NISN' : 'tanpa NIK & NISN mentah';
  await writeVerifierLog(
    'EXCEL_EXPORT',
    '',
    `Ekspor Excel ${studentCount} siswa, ${embeddedImageCount} foto scan (${modeLabel})`
  );
}

/* ── VERIFIER MASTER RECORDS (NO RAW NIK/KK) ───────────────────── */

export async function fsListVerifierRecords() {
  const path = 'verifikasi_records';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map(mapVerifierRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fsGetVerifierRecord(regNumber) {
  const cleanReg = assertValidRegNumber(regNumber);
  const path = `verifikasi_records/${cleanReg}`;
  try {
    const snap = await getDoc(doc(db, 'verifikasi_records', cleanReg));
    if (!snap.exists()) return null;
    return mapVerifierRecord(snap);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Pull an applicant from Web Profil intake (/ppdb) into Verifikator workspace
 * (/verifikasi_records/{regNumber}). Uses regNumber as document ID to guarantee
 * 1-to-1 match with the physical folder label and prevent duplicates.
 */
export async function fsImportApplicantToVerifier(intakeApplicant, defaultFeeTotal = 0) {
  const cleanReg = assertValidRegNumber(intakeApplicant?.regNumber);
  const path = `verifikasi_records/${cleanReg}`;
  const actor = getActorInfo();

  try {
    const recordRef = doc(db, 'verifikasi_records', cleanReg);
    const existing = await getDoc(recordRef);
    if (existing.exists()) {
      return {
        success: true,
        alreadyExists: true,
        record: mapVerifierRecord(existing),
        message: `Data ${cleanReg} sudah ada di ruang verifikasi.`,
      };
    }

    const checklist = createEmptyChecklist();
    const initialNisn = /^\d{10}$/.test(String(intakeApplicant?.nisn || '').trim())
      ? String(intakeApplicant.nisn).trim()
      : '';
    const hasNisn = Boolean(initialNisn);
    const completeness = computeCompleteness(checklist, {
      hasNik: false,
      hasKkNumber: false,
      hasNisn,
    });
    const safeFee = Math.max(0, Math.min(100000000, Math.round(Number(defaultFeeTotal) || 0)));

    const payload = {
      regNumber: cleanReg,
      intakeId: cleanStr(intakeApplicant?.intakeId || intakeApplicant?.id || cleanReg, 128),
      name: cleanStr(intakeApplicant?.name || 'Siswa', 100),
      gender: intakeApplicant?.gender === 'P' ? 'P' : 'L',
      schoolOrigin: cleanStr(intakeApplicant?.schoolOrigin || '-', 120),
      majorChoice: ['TKR', 'TSM', 'TITL', 'DKV'].includes(String(intakeApplicant?.majorChoice || '').toUpperCase())
        ? String(intakeApplicant.majorChoice).toUpperCase()
        : 'TKR',
      track: intakeApplicant?.track === 'Prestasi' ? 'Prestasi' : 'Reguler',
      phoneStudent: cleanStr(intakeApplicant?.phoneStudent || '-', 20),
      phoneParent: cleanStr(intakeApplicant?.phoneParent || '-', 20),
      address: cleanStr(intakeApplicant?.address || '-', 260),
      fatherName: cleanStr(intakeApplicant?.fatherName || '', 100),
      motherName: cleanStr(intakeApplicant?.motherName || '', 100),
      guardianJob: cleanStr(intakeApplicant?.guardianJob || '', 100),
      mapLocation: '',
      completenessStatus: completeness.status,
      checklist,
      missingItems: completeness.missingItems,
      feeTotal: safeFee,
      paidTotal: 0,
      paymentStatus: 'belum_bayar',
      hasNik: false,
      hasKkNumber: false,
      hasNisn,
      verifiedByUid: actor.uid,
      verifiedByName: actor.name,
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(recordRef, payload);

    // If intake already carried a valid 10-digit NISN, store it inside the split private doc
    if (initialNisn) {
      await setDoc(doc(db, 'verifikasi_records', cleanReg, 'private', 'identity'), {
        nik: '',
        noKk: '',
        nisn: initialNisn,
        updatedByUid: actor.uid,
        updatedAt: serverTimestamp(),
      });
    }

    await writeVerifierLog('IMPORT_INTAKE', cleanReg, `Ditarik dari Web Profil (Jurusan ${payload.majorChoice})`);

    const createdSnap = await getDoc(recordRef);
    return {
      success: true,
      alreadyExists: false,
      record: mapVerifierRecord(createdSnap),
      message: `Data ${cleanReg} berhasil ditarik ke ruang verifikasi.`,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fsUpdateVerifierWorkspace(regNumber, patch = {}) {
  const cleanReg = assertValidRegNumber(regNumber);
  const path = `verifikasi_records/${cleanReg}`;
  const actor = getActorInfo();

  try {
    const ref = doc(db, 'verifikasi_records', cleanReg);
    const updated = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('Data verifikasi tidak ditemukan.');
      }
      const existing = snap.data() || {};
      const nextChecklist = patch.checklist
        ? normalizeChecklistMap(patch.checklist)
        : normalizeChecklistMap(existing.checklist);
      const nextFeeTotal =
        patch.feeTotal !== undefined
          ? Math.max(0, Math.min(100000000, Math.round(Number(patch.feeTotal) || 0)))
          : Math.max(0, Math.round(Number(existing.feeTotal) || 0));
      const paidTotal = Math.max(0, Math.round(Number(existing.paidTotal) || 0));
      const pay = computePaymentSummary(nextFeeTotal, paidTotal);
      const completeness = computeCompleteness(nextChecklist, {
        hasNik: Boolean(existing.hasNik),
        hasKkNumber: Boolean(existing.hasKkNumber),
        hasNisn: Boolean(existing.hasNisn),
      });

      const updateFields = {
        mapLocation:
          patch.mapLocation !== undefined
            ? cleanStr(patch.mapLocation, 60)
            : cleanStr(existing.mapLocation || '', 60),
        notes:
          patch.notes !== undefined
            ? cleanStr(patch.notes, 600)
            : cleanStr(existing.notes || '', 600),
        checklist: nextChecklist,
        completenessStatus: completeness.status,
        missingItems: completeness.missingItems,
        feeTotal: pay.feeTotal,
        paidTotal: pay.paidTotal,
        paymentStatus: pay.status,
        verifiedByUid: actor.uid,
        verifiedByName: actor.name,
        updatedAt: serverTimestamp(),
      };

      tx.update(ref, updateFields);
      return {
        ...mapVerifierRecord(snap),
        ...updateFields,
        remaining: pay.remaining,
        updatedAt: new Date().toISOString(),
      };
    });

    await writeVerifierLog(
      'CHECKLIST_UPDATE',
      cleanReg,
      `Status berkas: ${updated.completenessStatus === 'lengkap' ? 'Lengkap' : `Kurang ${updated.missingItems.length} item`}`
    );

    return { success: true, record: updated, message: 'Perubahan verifikasi tersimpan.' };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/* ── SPLIT PRIVATE IDENTITY (NIK, No. KK, NISN) ────────────────── */

export async function fsGetVerifierIdentity(regNumber) {
  const cleanReg = assertValidRegNumber(regNumber);
  const path = `verifikasi_records/${cleanReg}/private/identity`;
  try {
    const snap = await getDoc(doc(db, 'verifikasi_records', cleanReg, 'private', 'identity'));
    if (!snap.exists()) {
      return { nik: '', noKk: '', nisn: '', updatedAt: '' };
    }
    const d = snap.data() || {};
    return {
      nik: String(d.nik || ''),
      noKk: String(d.noKk || ''),
      nisn: String(d.nisn || ''),
      updatedAt: formatTs(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fsSaveVerifierIdentity(regNumber, { nik = '', noKk = '', nisn = '' } = {}) {
  const cleanReg = assertValidRegNumber(regNumber);
  const nikCheck = validateNik(nik);
  if (!nikCheck.valid) return { success: false, error: nikCheck.error };
  const kkCheck = validateNoKk(noKk);
  if (!kkCheck.valid) return { success: false, error: kkCheck.error };
  const nisnCheck = validateNisn(nisn);
  if (!nisnCheck.valid) return { success: false, error: nisnCheck.error };

  const actor = getActorInfo();
  const path = `verifikasi_records/${cleanReg}/private/identity`;

  try {
    const parentRef = doc(db, 'verifikasi_records', cleanReg);
    const idRef = doc(db, 'verifikasi_records', cleanReg, 'private', 'identity');

    const updatedParent = await runTransaction(db, async (tx) => {
      const parentSnap = await tx.get(parentRef);
      if (!parentSnap.exists()) {
        throw new Error('Data verifikasi tidak ditemukan.');
      }
      const existing = parentSnap.data() || {};
      const hasNik = nikCheck.value.length === 16;
      const hasKkNumber = kkCheck.value.length === 16;
      const hasNisn = nisnCheck.value.length === 10;
      const checklist = normalizeChecklistMap(existing.checklist);
      const completeness = computeCompleteness(checklist, { hasNik, hasKkNumber, hasNisn });

      tx.set(idRef, {
        nik: nikCheck.value,
        noKk: kkCheck.value,
        nisn: nisnCheck.value,
        updatedByUid: actor.uid,
        updatedAt: serverTimestamp(),
      });

      const parentPatch = {
        hasNik,
        hasKkNumber,
        hasNisn,
        completenessStatus: completeness.status,
        missingItems: completeness.missingItems,
        verifiedByUid: actor.uid,
        verifiedByName: actor.name,
        updatedAt: serverTimestamp(),
      };
      tx.update(parentRef, parentPatch);

      return {
        ...mapVerifierRecord(parentSnap),
        ...parentPatch,
        updatedAt: new Date().toISOString(),
      };
    });

    // Audit log records ONLY boolean flags — NEVER raw NIK, No. KK, or NISN
    await writeVerifierLog(
      'IDENTITY_UPDATE',
      cleanReg,
      `Flag identitas — NIK:${updatedParent.hasNik ? 'ada' : 'kosong'}, KK:${updatedParent.hasKkNumber ? 'ada' : 'kosong'}, NISN:${updatedParent.hasNisn ? 'ada' : 'kosong'}`
    );

    return {
      success: true,
      record: updatedParent,
      identity: {
        nik: nikCheck.value,
        noKk: kkCheck.value,
        nisn: nisnCheck.value,
        updatedAt: new Date().toISOString(),
      },
      message: 'Data identitas sensitif tersimpan aman.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Atomic single-transaction save for the fast verifier desk workflow:
 * persists checklist flags + optional map/notes/fee + split private
 * identity (NIK, No. KK, NISN) in one click.
 */
export async function fsSaveQuickVerification(
  regNumber,
  { checklist, nik, noKk, nisn, mapLocation, notes, feeTotal } = {}
) {
  const cleanReg = assertValidRegNumber(regNumber);
  const saveIdentity = nik !== undefined || noKk !== undefined || nisn !== undefined;
  const nikCheck = saveIdentity ? validateNik(nik) : { valid: true, value: '' };
  if (!nikCheck.valid) return { success: false, error: nikCheck.error };
  const kkCheck = saveIdentity ? validateNoKk(noKk) : { valid: true, value: '' };
  if (!kkCheck.valid) return { success: false, error: kkCheck.error };
  const nisnCheck = saveIdentity ? validateNisn(nisn) : { valid: true, value: '' };
  if (!nisnCheck.valid) return { success: false, error: nisnCheck.error };

  const actor = getActorInfo();
  const path = `verifikasi_records/${cleanReg}`;

  try {
    const parentRef = doc(db, 'verifikasi_records', cleanReg);
    const idRef = doc(db, 'verifikasi_records', cleanReg, 'private', 'identity');

    const updated = await runTransaction(db, async (tx) => {
      const parentSnap = await tx.get(parentRef);
      if (!parentSnap.exists()) {
        throw new Error('Data verifikasi tidak ditemukan.');
      }
      const existing = parentSnap.data() || {};
      const nextChecklist = checklist
        ? normalizeChecklistMap(checklist)
        : normalizeChecklistMap(existing.checklist);

      const hasNik = saveIdentity ? nikCheck.value.length === 16 : Boolean(existing.hasNik);
      const hasKkNumber = saveIdentity ? kkCheck.value.length === 16 : Boolean(existing.hasKkNumber);
      const hasNisn = saveIdentity ? nisnCheck.value.length === 10 : Boolean(existing.hasNisn);

      const nextFeeTotal =
        feeTotal !== undefined
          ? Math.max(0, Math.min(100000000, Math.round(Number(feeTotal) || 0)))
          : Math.max(0, Math.round(Number(existing.feeTotal) || 0));
      const paidTotal = Math.max(0, Math.round(Number(existing.paidTotal) || 0));
      const pay = computePaymentSummary(nextFeeTotal, paidTotal);
      const completeness = computeCompleteness(nextChecklist, { hasNik, hasKkNumber, hasNisn });

      if (saveIdentity) {
        tx.set(idRef, {
          nik: nikCheck.value,
          noKk: kkCheck.value,
          nisn: nisnCheck.value,
          updatedByUid: actor.uid,
          updatedAt: serverTimestamp(),
        });
      }

      const parentPatch = {
        mapLocation:
          mapLocation !== undefined
            ? cleanStr(mapLocation, 60)
            : cleanStr(existing.mapLocation || '', 60),
        notes:
          notes !== undefined
            ? cleanStr(notes, 600)
            : cleanStr(existing.notes || '', 600),
        checklist: nextChecklist,
        completenessStatus: completeness.status,
        missingItems: completeness.missingItems,
        feeTotal: pay.feeTotal,
        paidTotal: pay.paidTotal,
        paymentStatus: pay.status,
        hasNik,
        hasKkNumber,
        hasNisn,
        verifiedByUid: actor.uid,
        verifiedByName: actor.name,
        updatedAt: serverTimestamp(),
      };
      tx.update(parentRef, parentPatch);

      return {
        ...mapVerifierRecord(parentSnap),
        ...parentPatch,
        remaining: pay.remaining,
        updatedAt: new Date().toISOString(),
      };
    });

    await writeVerifierLog(
      saveIdentity ? 'IDENTITY_UPDATE' : 'CHECKLIST_UPDATE',
      cleanReg,
      `NIK:${updated.hasNik ? 'ada' : 'kosong'}, KK:${updated.hasKkNumber ? 'ada' : 'kosong'}, NISN:${updated.hasNisn ? 'ada' : 'kosong'} · Berkas: ${updated.completenessStatus === 'lengkap' ? 'Lengkap' : `Kurang ${updated.missingItems.length}`}`
    );

    return {
      success: true,
      record: updated,
      identity: saveIdentity
        ? { nik: nikCheck.value, noKk: kkCheck.value, nisn: nisnCheck.value }
        : undefined,
      message: 'Data verifikasi tersimpan.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/* ── PER-DOCUMENT METADATA & OPTIONAL SCAN PREVIEW ─────────────── */

export async function fsListVerifierDocuments(regNumber) {
  const cleanReg = assertValidRegNumber(regNumber);
  const path = `verifikasi_records/${cleanReg}/documents`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(10)));
    const map = {};
    for (const item of CHECKLIST_ITEMS) {
      map[item.key] = { docKey: item.key, status: 'belum', note: '', scanRef: '', scanDataUrl: '', updatedAt: '' };
    }
    snap.docs.forEach((docSnap) => {
      const d = docSnap.data() || {};
      if (VALID_CHECKLIST_KEYS.includes(docSnap.id)) {
        map[docSnap.id] = {
          docKey: docSnap.id,
          status: VALID_DOC_STATUSES.includes(d.status) ? d.status : 'belum',
          note: String(d.note || ''),
          scanRef: String(d.scanRef || ''),
          scanDataUrl: String(d.scanDataUrl || ''),
          updatedAt: formatTs(d.updatedAt),
        };
      }
    });
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fsSaveVerifierDocument(regNumber, docKey, payload = {}) {
  const cleanReg = assertValidRegNumber(regNumber);
  if (!VALID_CHECKLIST_KEYS.includes(docKey)) {
    return { success: false, error: 'Jenis berkas tidak dikenal.' };
  }
  const status = VALID_DOC_STATUSES.includes(payload.status) ? payload.status : 'belum';
  const scanRef = cleanStr(payload.scanRef || '', 400);
  if (scanRef && !isValidSafeScanRef(scanRef)) {
    return { success: false, error: 'Tautan scan harus berupa alamat https:// yang valid.' };
  }
  const rawDataUrl = String(payload.scanDataUrl || '').trim();
  if (rawDataUrl && (!SAFE_RASTER_RE.test(rawDataUrl) || rawDataUrl.length > MAX_SCAN_DATA_URL_LEN)) {
    return { success: false, error: 'File gambar scan harus JPG/PNG/WebP terkompresi (maks ~350 KB).' };
  }

  const actor = getActorInfo();
  const path = `verifikasi_records/${cleanReg}/documents/${docKey}`;

  try {
    const parentRef = doc(db, 'verifikasi_records', cleanReg);
    const docRef = doc(db, 'verifikasi_records', cleanReg, 'documents', docKey);

    const updatedParent = await runTransaction(db, async (tx) => {
      const parentSnap = await tx.get(parentRef);
      if (!parentSnap.exists()) {
        throw new Error('Data verifikasi tidak ditemukan.');
      }
      const existing = parentSnap.data() || {};
      const nextChecklist = normalizeChecklistMap(existing.checklist);
      nextChecklist[docKey] = status;
      const completeness = computeCompleteness(nextChecklist, {
        hasNik: Boolean(existing.hasNik),
        hasKkNumber: Boolean(existing.hasKkNumber),
        hasNisn: Boolean(existing.hasNisn),
      });

      const docPayload = {
        docKey,
        status,
        note: cleanStr(payload.note || '', 240),
        scanRef,
        updatedByUid: actor.uid,
        updatedAt: serverTimestamp(),
      };
      if (rawDataUrl) {
        docPayload.scanDataUrl = rawDataUrl;
      } else if (payload.clearScanDataUrl) {
        docPayload.scanDataUrl = '';
      }

      tx.set(docRef, docPayload, { merge: true });

      const parentPatch = {
        checklist: nextChecklist,
        completenessStatus: completeness.status,
        missingItems: completeness.missingItems,
        verifiedByUid: actor.uid,
        verifiedByName: actor.name,
        updatedAt: serverTimestamp(),
      };
      tx.update(parentRef, parentPatch);

      return {
        ...mapVerifierRecord(parentSnap),
        ...parentPatch,
        updatedAt: new Date().toISOString(),
      };
    });

    await writeVerifierLog('DOC_UPDATE', cleanReg, `Berkas ${docKey}: ${status}`);
    return { success: true, record: updatedParent, message: 'Detail berkas tersimpan.' };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/* ── APPEND-ONLY PAYMENT LEDGER (ATOMIC SYNC) ──────────────────── */

export async function fsListVerifierPayments(regNumber) {
  const cleanReg = assertValidRegNumber(regNumber);
  const path = `verifikasi_records/${cleanReg}/payments`;
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data() || {};
      return {
        id: docSnap.id,
        regNumber: d.regNumber || cleanReg,
        amount: Math.max(0, Math.round(Number(d.amount) || 0)),
        method: VALID_PAYMENT_METHODS.includes(d.method) ? d.method : 'tunai',
        receiptNo: String(d.receiptNo || ''),
        note: String(d.note || ''),
        paidAt: String(d.paidAt || ''),
        recordedByUid: String(d.recordedByUid || ''),
        recordedByName: String(d.recordedByName || ''),
        createdAt: formatTs(d.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fsRecordVerifierPayment(
  regNumber,
  { amount, method = 'tunai', paidAt = '', receiptNo = '', note = '' } = {}
) {
  const cleanReg = assertValidRegNumber(regNumber);
  const amountInt = Math.round(Number(String(amount ?? '').replace(/[^\d]/g, '')));
  if (!Number.isInteger(amountInt) || amountInt <= 0 || amountInt > 100000000) {
    return { success: false, error: 'Nominal pembayaran harus berupa angka positif yang valid.' };
  }
  const safeMethod = VALID_PAYMENT_METHODS.includes(method) ? method : 'tunai';
  const safePaidAt = /^\d{4}-\d{2}-\d{2}$/.test(String(paidAt || '').trim())
    ? String(paidAt).trim()
    : getTodayYmdWib();
  const actor = getActorInfo();
  const path = `verifikasi_records/${cleanReg}/payments`;

  try {
    const parentRef = doc(db, 'verifikasi_records', cleanReg);
    const paymentRef = doc(collection(db, path));

    const result = await runTransaction(db, async (tx) => {
      const parentSnap = await tx.get(parentRef);
      if (!parentSnap.exists()) {
        throw new Error('Data verifikasi tidak ditemukan.');
      }
      const existing = parentSnap.data() || {};
      const oldPaid = Math.max(0, Math.round(Number(existing.paidTotal) || 0));
      const feeTotal = Math.max(0, Math.round(Number(existing.feeTotal) || 0));
      const nextPaid = oldPaid + amountInt;
      if (nextPaid > 100000000) {
        throw new Error('Total pembayaran melebihi batas maksimum yang diizinkan.');
      }
      const pay = computePaymentSummary(feeTotal, nextPaid);

      const paymentDoc = {
        regNumber: cleanReg,
        amount: amountInt,
        method: safeMethod,
        receiptNo: cleanStr(receiptNo, 60),
        note: cleanStr(note, 240),
        paidAt: safePaidAt,
        recordedByUid: actor.uid,
        recordedByName: actor.name,
        createdAt: serverTimestamp(),
      };

      tx.set(paymentRef, paymentDoc);
      tx.update(parentRef, {
        paidTotal: pay.paidTotal,
        paymentStatus: pay.status,
        verifiedByUid: actor.uid,
        verifiedByName: actor.name,
        updatedAt: serverTimestamp(),
      });

      return {
        record: {
          ...mapVerifierRecord(parentSnap),
          paidTotal: pay.paidTotal,
          remaining: pay.remaining,
          paymentStatus: pay.status,
          updatedAt: new Date().toISOString(),
        },
        payment: {
          id: paymentRef.id,
          ...paymentDoc,
          createdAt: new Date().toISOString(),
        },
      };
    });

    await writeVerifierLog(
      'PAYMENT_RECORD',
      cleanReg,
      `Setoran Rp ${amountInt.toLocaleString('id-ID')} (${safeMethod}) · Status: ${result.record.paymentStatus}`
    );

    return {
      success: true,
      ...result,
      message: 'Pembayaran berhasil dicatat ke riwayat.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

/* ── ADMIN-ONLY STAFF / VERIFIKATOR ALLOWLIST ──────────────────── */

export async function fsListAdminAccounts() {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data() || {};
      return {
        uid: docSnap.id,
        name: String(d.name || ''),
        email: String(d.email || ''),
        role: d.role === 'admin' ? 'admin' : 'staff',
        active: Boolean(d.active),
        createdAt: formatTs(d.createdAt),
        updatedAt: formatTs(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fsSaveAdminAccount({ uid, name, email, role = 'staff', active = true } = {}) {
  const cleanUid = String(uid || '').trim();
  if (!/^[a-zA-Z0-9_-]{6,128}$/.test(cleanUid)) {
    return { success: false, error: 'Kode UID tidak valid (salin langsung dari layar login petugas).' };
  }
  const cleanName = cleanStr(name, 100);
  if (cleanName.length < 2) {
    return { success: false, error: 'Nama petugas wajib diisi (minimal 2 huruf).' };
  }
  const cleanEmail = cleanStr(email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Alamat email Google petugas belum valid.' };
  }
  const safeRole = role === 'admin' ? 'admin' : 'staff';
  const path = `admins/${cleanUid}`;

  try {
    const ref = doc(db, 'admins', cleanUid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: cleanName,
        email: cleanEmail,
        role: safeRole,
        active: Boolean(active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name: cleanName,
        email: cleanEmail,
        role: safeRole,
        active: Boolean(active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeVerifierLog('STAFF_SAVE', cleanUid.slice(0, 12), `${cleanName} (${safeRole}, ${active ? 'aktif' : 'nonaktif'})`);
    return { success: true, message: 'Akses petugas berhasil disimpan.' };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fsToggleAdminActive(uid, nextActive) {
  const cleanUid = String(uid || '').trim();
  if (!/^[a-zA-Z0-9_-]{6,128}$/.test(cleanUid)) {
    return { success: false, error: 'UID petugas tidak valid.' };
  }
  const path = `admins/${cleanUid}`;
  try {
    await updateDoc(doc(db, 'admins', cleanUid), {
      active: Boolean(nextActive),
      updatedAt: serverTimestamp(),
    });
    await writeVerifierLog('STAFF_TOGGLE', cleanUid.slice(0, 12), nextActive ? 'Diaktifkan' : 'Dinonaktifkan');
    return { success: true, message: nextActive ? 'Petugas diaktifkan kembali.' : 'Akses petugas dicabut.' };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
