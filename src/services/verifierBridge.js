/* ============================================================
   verifierBridge.js — Decoupled Intake Adapter (Web Profil <-> Verifikator)
   Currently reads from the same Firebase project's /ppdb collection
   (authenticated staff/admin only). When split into two separate
   projects/repos, switch implementation to call the Verifikator
   backend proxy forwarding to PORTAL_BRIDGE_URL/api/bridge/ppdb-search.
   ============================================================ */

import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { fsGetPpdbConfig, DEFAULT_PPDB_CONFIG } from './firestoreService';
import { buildFirestoreIntakeSearchMatch, computeMajorDefaultFee } from '../utils/verifierLogic';

export const INTAKE_SOURCE_MODE = 'firestore-intake';

function mapIntakeApplicant(snap) {
  const d = snap.data() || {};
  return {
    intakeId: snap.id,
    regNumber: String(d.regNumber || '').trim(),
    name: String(d.name || '').trim(),
    nisn: String(d.nisn || '').trim(),
    gender: d.gender === 'P' ? 'P' : 'L',
    schoolOrigin: String(d.schoolOrigin || '-').trim(),
    majorChoice: ['TKR', 'TSM', 'TITL', 'DKV'].includes(String(d.majorChoice || '').toUpperCase())
      ? String(d.majorChoice).toUpperCase()
      : 'TKR',
    track: d.track === 'Prestasi' ? 'Prestasi' : 'Reguler',
    fatherName: String(d.fatherName || '').trim(),
    motherName: String(d.motherName || '').trim(),
    guardianJob: String(d.guardianJob || '').trim(),
    phoneStudent: String(d.phoneStudent || '-').trim(),
    phoneParent: String(d.phoneParent || '-').trim(),
    address: String(d.address || '-').trim(),
    status: String(d.status || 'Menunggu Verifikasi').trim(),
    source: d.source === 'Offline' ? 'Offline' : 'Online',
    createdAt:
      d.createdAt && typeof d.createdAt.toDate === 'function'
        ? d.createdAt.toDate().toISOString()
        : null,
  };
}

/**
 * Search applicants in the Web Profil intake collection across ALL statuses
 * (including 'Menunggu Verifikasi') by Nomor Pendaftaran or Nama.
 * Never fetches NIK, No. KK, or document scans.
 */
export async function searchIntakeApplicants(queryText = '', { statusFilter = 'all', maxResults = 60 } = {}) {
  const path = 'ppdb';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    const mapped = snap.docs.map(mapIntakeApplicant);
    return mapped
      .filter((item) => {
        if (statusFilter && statusFilter !== 'all' && item.status !== statusFilter) {
          return false;
        }
        return buildFirestoreIntakeSearchMatch(item, queryText);
      })
      .slice(0, maxResults);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getDefaultMajorFeeMap() {
  try {
    const cfg = await fsGetPpdbConfig();
    return {
      TKR: computeMajorDefaultFee(cfg, 'TKR'),
      TSM: computeMajorDefaultFee(cfg, 'TSM'),
      TITL: computeMajorDefaultFee(cfg, 'TITL'),
      DKV: computeMajorDefaultFee(cfg, 'DKV'),
    };
  } catch {
    return {
      TKR: computeMajorDefaultFee(DEFAULT_PPDB_CONFIG, 'TKR'),
      TSM: computeMajorDefaultFee(DEFAULT_PPDB_CONFIG, 'TSM'),
      TITL: computeMajorDefaultFee(DEFAULT_PPDB_CONFIG, 'TITL'),
      DKV: computeMajorDefaultFee(DEFAULT_PPDB_CONFIG, 'DKV'),
    };
  }
}
