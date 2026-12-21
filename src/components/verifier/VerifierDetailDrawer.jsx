import { useEffect, useState } from 'react';
import {
  computeCompleteness,
  computePaymentSummary,
  formatRupiah,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  maskSensitiveDigits,
  normalizeDigits,
} from '../../utils/verifierLogic';
import {
  fsGetVerifierIdentity,
  fsListVerifierDocuments,
  fsListVerifierPayments,
  fsRecordVerifierPayment,
  fsSaveQuickVerification,
  fsSaveVerifierDocument,
} from '../../services/verifierService';
import { compressEditorialPhoto } from '../../utils/imageCompress';

const SCAN_ITEMS = [
  { key: 'ijazahSkl', label: 'Scan Ijazah / SKL' },
  { key: 'kk', label: 'Scan Kartu Keluarga (KK)' },
  { key: 'akte', label: 'Scan Akte Kelahiran' },
  { key: 'ktpOrtu', label: 'Scan KTP Orang Tua / Wali' },
  { key: 'kip', label: 'Scan Kartu / Buku KIP (Bila Punya)' },
];

const EXTRA_CHECK_ITEMS = [
  { key: 'formulirFisik', label: 'Formulir Fisik' },
  { key: 'pasFoto', label: 'Pas Foto 3×4' },
];

function buildWaHref(rawPhone) {
  const digits = String(rawPhone || '').replace(/[^\d]/g, '');
  if (!digits || digits.length < 9) return '';
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

function getDigitCounterClass(value, target) {
  const len = String(value || '').length;
  if (len === 0) return 'vrf-counter';
  return len === target ? 'vrf-counter is-ok' : 'vrf-counter is-warn';
}

export default function VerifierDetailDrawer({ record, onClose, onRecordUpdated }) {
  const [localRecord, setLocalRecord] = useState(record);
  const [draftChecklist, setDraftChecklist] = useState(() => ({ ...(record?.checklist || {}) }));
  const [mapLocation, setMapLocation] = useState(record?.mapLocation || '');
  const [notes, setNotes] = useState(record?.notes || '');
  const [feeInput, setFeeInput] = useState(String(record?.feeTotal || 0));

  // Split private identity (lazy-loaded on open, never cached in localStorage)
  const [nik, setNik] = useState('');
  const [noKk, setNoKk] = useState('');
  const [nisn, setNisn] = useState('');
  const [editingNisn, setEditingNisn] = useState(false);
  const [editingKkIds, setEditingKkIds] = useState(false);
  const [idLoading, setIdLoading] = useState(true);
  const [quickSaving, setQuickSaving] = useState(false);
  const [extraSaving, setExtraSaving] = useState(false);

  // Per-document scan metadata & instant upload state
  const [docMap, setDocMap] = useState({});
  const [scanUploadingKey, setScanUploadingKey] = useState('');
  const [linkOpenKey, setLinkOpenKey] = useState('');

  // Append-only payments ledger
  const [payments, setPayments] = useState([]);
  const [payLoading, setPayLoading] = useState(true);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('tunai');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payReceipt, setPayReceipt] = useState('');
  const [payNote, setPayNote] = useState('');
  const [showPayExtra, setShowPayExtra] = useState(false);
  const [paySaving, setPaySaving] = useState(false);

  const [confirmDeleteScan, setConfirmDeleteScan] = useState(null);
  const [mainWarning, setMainWarning] = useState('');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!record?.regNumber) return;
    let active = true;
    setLocalRecord(record);
    setDraftChecklist({ ...(record.checklist || {}) });
    setMapLocation(record.mapLocation || '');
    setNotes(record.notes || '');
    setFeeInput(String(record.feeTotal || 0));
    setEditingNisn(false);
    setEditingKkIds(false);
    setLinkOpenKey('');
    setShowPayExtra(false);
    setConfirmDeleteScan(null);
    setMainWarning('');
    setFeedback(null);
    setIdLoading(true);
    setPayLoading(true);

    Promise.all([
      fsGetVerifierIdentity(record.regNumber),
      fsListVerifierDocuments(record.regNumber),
      fsListVerifierPayments(record.regNumber),
    ])
      .then(([identity, docs, payRows]) => {
        if (!active) return;
        const nextNik = identity?.nik || '';
        const nextKk = identity?.noKk || '';
        const nextNisn = identity?.nisn || '';
        setNik(nextNik);
        setNoKk(nextKk);
        setNisn(nextNisn);
        // Open input immediately when missing, keep masked when already saved
        setEditingNisn(nextNisn.length !== 10);
        setEditingKkIds(nextNik.length !== 16);
        setDocMap(docs || {});
        setPayments(Array.isArray(payRows) ? payRows : []);
      })
      .catch(() => {
        if (!active) return;
        setFeedback({ type: 'error', text: 'Sebagian detail gagal dimuat. Periksa koneksi Anda.' });
      })
      .finally(() => {
        if (!active) return;
        setIdLoading(false);
        setPayLoading(false);
      });

    return () => {
      active = false;
    };
  }, [record?.regNumber]);

  if (!localRecord) return null;

  const hasIjazah = draftChecklist.ijazahSkl === 'ada';
  const hasKk = draftChecklist.kk === 'ada';
  const hasAkte = draftChecklist.akte === 'ada';
  const hasKtpOrtu = draftChecklist.ktpOrtu === 'ada';
  const hasKip = draftChecklist.kip === 'ada';
  const paySummary = computePaymentSummary(localRecord.feeTotal, localRecord.paidTotal);
  const completeness = computeCompleteness(localRecord.checklist, {
    hasNik: localRecord.hasNik,
    hasKkNumber: localRecord.hasKkNumber,
    hasNisn: localRecord.hasNisn,
  });

  const extraDoneCount = EXTRA_CHECK_ITEMS.filter(
    (item) => (draftChecklist[item.key] || 'belum') === 'ada'
  ).length;

  const toggleMainDoc = (key, checked) => {
    setMainWarning('');
    setDraftChecklist((prev) => ({ ...prev, [key]: checked ? 'ada' : 'belum' }));
    if (key === 'ijazahSkl' && checked && nisn.length !== 10) {
      setEditingNisn(true);
    }
    if (key === 'kk' && checked && nik.length !== 16) {
      setEditingKkIds(true);
    }
  };

  const handleSaveMain = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setMainWarning('');

    const missingMsgs = [];
    if (draftChecklist.ijazahSkl === 'ada' && nisn.length !== 10) {
      missingMsgs.push('NISN (10 digit)');
      setEditingNisn(true);
    }
    if (draftChecklist.kk === 'ada' && nik.length !== 16) {
      missingMsgs.push('NIK (16 digit)');
      setEditingKkIds(true);
    }
    if (missingMsgs.length > 0) {
      const msg = `Harap isi ${missingMsgs.join(' dan ')} terlebih dahulu sebelum menyimpan.`;
      setMainWarning(msg);
      setFeedback({ type: 'error', text: msg });
      return;
    }

    setQuickSaving(true);
    try {
      const res = await fsSaveQuickVerification(localRecord.regNumber, {
        checklist: draftChecklist,
        nik,
        noKk,
        nisn,
      });
      if (!res?.success) {
        setMainWarning(res?.error || 'Gagal menyimpan data verifikasi.');
        setFeedback({ type: 'error', text: res?.error || 'Gagal menyimpan data verifikasi.' });
        return;
      }
      if (res.record) {
        setLocalRecord(res.record);
        setDraftChecklist({ ...(res.record.checklist || {}) });
        onRecordUpdated?.(res.record);
      }
      if (res.identity) {
        setNik(res.identity.nik);
        setNoKk(res.identity.noKk);
        setNisn(res.identity.nisn);
        if (res.identity.nisn.length === 10) setEditingNisn(false);
        if (res.identity.nik.length === 16) {
          setEditingKkIds(false);
        }
      }
      setFeedback({ type: 'success', text: 'Identitas & berkas utama tersimpan.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan data verifikasi.' });
    } finally {
      setQuickSaving(false);
    }
  };

  const handleSaveExtra = async () => {
    setFeedback(null);
    setExtraSaving(true);
    try {
      const nextFee = Math.max(0, Math.round(Number(String(feeInput).replace(/[^\d]/g, '')) || 0));
      const res = await fsSaveQuickVerification(localRecord.regNumber, {
        checklist: draftChecklist,
        mapLocation,
        notes,
        feeTotal: nextFee,
      });
      if (res?.success && res.record) {
        setLocalRecord(res.record);
        setDraftChecklist({ ...(res.record.checklist || {}) });
        onRecordUpdated?.(res.record);
        setFeedback({ type: 'success', text: 'Lokasi map, berkas lain & catatan tersimpan.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan rincian tambahan.' });
    } finally {
      setExtraSaving(false);
    }
  };

  const handleScanPick = async (docKey, file) => {
    if (!file) return;
    setFeedback(null);
    setScanUploadingKey(docKey);
    try {
      const compressed = await compressEditorialPhoto(file);
      const currentDoc = docMap[docKey] || {};
      const nextStatus = 'ada';
      const res = await fsSaveVerifierDocument(localRecord.regNumber, docKey, {
        status: nextStatus,
        note: currentDoc.note || '',
        scanRef: currentDoc.scanRef || '',
        scanDataUrl: compressed.dataUrl,
      });
      if (!res?.success) {
        setFeedback({ type: 'error', text: res?.error || 'Gagal menyimpan scan berkas.' });
        return;
      }
      setDocMap((prev) => ({
        ...prev,
        [docKey]: {
          ...currentDoc,
          docKey,
          status: nextStatus,
          scanDataUrl: compressed.dataUrl,
        },
      }));
      if (res.record) {
        setLocalRecord(res.record);
        setDraftChecklist((prev) => ({ ...prev, [docKey]: nextStatus }));
        onRecordUpdated?.(res.record);
      }
      setFeedback({
        type: 'success',
        text: `Scan tersimpan (${compressed.compressedSizeKb} KB).`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal mengunggah foto scan.' });
    } finally {
      setScanUploadingKey('');
    }
  };

  const handleRemoveScan = async (docKey) => {
    setFeedback(null);
    setScanUploadingKey(docKey);
    try {
      const currentDoc = docMap[docKey] || {};
      const keepStatus = draftChecklist[docKey] || currentDoc.status || 'belum';
      const res = await fsSaveVerifierDocument(localRecord.regNumber, docKey, {
        status: keepStatus,
        note: currentDoc.note || '',
        scanRef: currentDoc.scanRef || '',
        clearScanDataUrl: true,
      });
      if (!res?.success) {
        setFeedback({ type: 'error', text: res?.error || 'Gagal menghapus foto scan.' });
        return;
      }
      setDocMap((prev) => ({
        ...prev,
        [docKey]: { ...currentDoc, scanDataUrl: '' },
      }));
      setFeedback({ type: 'success', text: 'Foto scan dihapus.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menghapus foto scan.' });
    } finally {
      setScanUploadingKey('');
    }
  };

  const handleSaveScanLink = async (docKey) => {
    setFeedback(null);
    setScanUploadingKey(docKey);
    try {
      const currentDoc = docMap[docKey] || {};
      const nextStatus = currentDoc.scanRef ? 'ada' : (draftChecklist[docKey] || 'belum');
      const res = await fsSaveVerifierDocument(localRecord.regNumber, docKey, {
        status: nextStatus,
        note: currentDoc.note || '',
        scanRef: currentDoc.scanRef || '',
      });
      if (!res?.success) {
        setFeedback({ type: 'error', text: res?.error || 'Tautan scan tidak valid.' });
        return;
      }
      if (res.record) {
        setLocalRecord(res.record);
        setDraftChecklist((prev) => ({ ...prev, [docKey]: nextStatus }));
        onRecordUpdated?.(res.record);
      }
      setLinkOpenKey('');
      setFeedback({ type: 'success', text: 'Tautan scan tersimpan.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan tautan scan.' });
    } finally {
      setScanUploadingKey('');
    }
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setPaySaving(true);
    try {
      const res = await fsRecordVerifierPayment(localRecord.regNumber, {
        amount: payAmount,
        method: payMethod,
        paidAt: payDate,
        receiptNo: payReceipt,
        note: payNote,
      });
      if (!res?.success) {
        setFeedback({ type: 'error', text: res?.error || 'Gagal mencatat pembayaran.' });
        return;
      }
      setPayAmount('');
      setPayReceipt('');
      setPayNote('');
      setShowPayExtra(false);
      if (res.record) {
        setLocalRecord(res.record);
        onRecordUpdated?.(res.record);
      }
      if (res.payment) {
        setPayments((prev) => [res.payment, ...prev]);
      }
      setFeedback({ type: 'success', text: 'Setoran tercatat.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal mencatat pembayaran.' });
    } finally {
      setPaySaving(false);
    }
  };

  const studentWa = buildWaHref(localRecord.phoneStudent);
  const parentWa = buildWaHref(localRecord.phoneParent);

  return (
    <div
      className="vrf-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Verifikasi ${localRecord.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="vrf-drawer">
        <header className="vrf-drawer-head">
          <div style={{ minWidth: 0 }}>
            <div className="vrf-mono" style={{ fontSize: '0.8rem', color: '#0F254A', fontWeight: 600 }}>
              {localRecord.regNumber}
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: '1.12rem', fontWeight: 700, color: '#0F172A' }}>
              {localRecord.name}
            </h2>
            <div className="vrf-meta-line" style={{ marginTop: '4px' }}>
              <span>{localRecord.majorChoice}</span>
              <span className="vrf-sep">·</span>
              <span>{localRecord.schoolOrigin}</span>
              <span className="vrf-sep">·</span>
              <span className={completeness.status === 'lengkap' ? 'vrf-status-ok' : 'vrf-status-warn'}>
                {completeness.status === 'lengkap'
                  ? 'Lengkap'
                  : `Kurang ${completeness.missingItems.length}`}
              </span>
            </div>
            {(studentWa || parentWa) && (
              <div className="vrf-wa-row">
                {studentWa && (
                  <a href={studentWa} target="_blank" rel="noopener noreferrer" className="vrf-btn-wa">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                    WA Siswa
                  </a>
                )}
                {parentWa && (
                  <a href={parentWa} target="_blank" rel="noopener noreferrer" className="vrf-btn-wa vrf-btn-wa-outline">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                    WA Ortu
                  </a>
                )}
              </div>
            )}
          </div>
          <button type="button" className="vrf-btn vrf-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </header>

        <div className="vrf-drawer-body">
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`vrf-alert ${feedback.type === 'error' ? 'vrf-alert-error' : 'vrf-alert-success'}`}
            >
              {feedback.text}
            </div>
          )}

          {/* 1. BERKAS UTAMA & INPUT IDENTITAS (Centang → Muncul Input) */}
          <form onSubmit={handleSaveMain} className="vrf-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <h3 className="vrf-section-title">1. Berkas Utama &amp; Identitas</h3>
              <span className="vrf-muted" style={{ fontSize: '0.76rem' }}>
                Centang untuk mengisi angka
              </span>
            </div>

            {idLoading ? (
              <div className="vrf-muted">Memuat data identitas...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Ijazah / SKL -> NISN */}
                <div className={`vrf-check-card ${hasIjazah ? 'is-checked' : ''}`}>
                  <label className="vrf-check-toggle">
                    <div className="vrf-check-left">
                      <input
                        type="checkbox"
                        className="vrf-checkbox"
                        checked={hasIjazah}
                        onChange={(e) => toggleMainDoc('ijazahSkl', e.target.checked)}
                      />
                      <div>
                        <div className="vrf-check-title">Ada Berkas Ijazah / SKL</div>
                        <div className="vrf-check-hint">
                          {nisn.length === 10
                            ? `NISN tersimpan: ${maskSensitiveDigits(nisn)}`
                            : 'Centang untuk wajib mengisi NISN (10 digit)'}
                        </div>
                      </div>
                    </div>
                    <span className={nisn.length === 10 ? 'vrf-status-ok' : 'vrf-muted'} style={{ fontSize: '0.78rem' }}>
                      {nisn.length === 10 ? 'NISN Ok' : 'Belum'}
                    </span>
                  </label>

                  {hasIjazah && (
                    <div className="vrf-id-fields">
                      <div>
                        <div className="vrf-label-row">
                          <label className="vrf-label" htmlFor="vrf-nisn">NISN (Wajib)</label>
                          <span className={getDigitCounterClass(nisn, 10)}>
                            {nisn.length}/10 digit
                          </span>
                        </div>
                        {!editingNisn && nisn.length === 10 ? (
                          <div className="vrf-masked-row">
                            <span className="vrf-mono" style={{ fontSize: '0.92rem' }}>
                              {maskSensitiveDigits(nisn)}
                            </span>
                            <button
                              type="button"
                              className="vrf-link-btn"
                              onClick={() => setEditingNisn(true)}
                            >
                              Ubah
                            </button>
                          </div>
                        ) : (
                          <input
                            id="vrf-nisn"
                            className="vrf-input vrf-mono"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={10}
                            value={nisn}
                            onChange={(e) => {
                              setMainWarning('');
                              setNisn(normalizeDigits(e.target.value, 10));
                            }}
                            placeholder="10 digit angka NISN"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* KK -> NIK */}
                <div className={`vrf-check-card ${hasKk ? 'is-checked' : ''}`}>
                  <label className="vrf-check-toggle">
                    <div className="vrf-check-left">
                      <input
                        type="checkbox"
                        className="vrf-checkbox"
                        checked={hasKk}
                        onChange={(e) => toggleMainDoc('kk', e.target.checked)}
                      />
                      <div>
                        <div className="vrf-check-title">Ada Berkas Kartu Keluarga (KK)</div>
                        <div className="vrf-check-hint">
                          {nik.length === 16
                            ? `NIK tersimpan: ${maskSensitiveDigits(nik)}`
                            : 'Centang untuk wajib mengisi NIK (16 digit)'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={nik.length === 16 ? 'vrf-status-ok' : 'vrf-muted'}
                      style={{ fontSize: '0.78rem' }}
                    >
                      {nik.length === 16 ? 'NIK Ok' : 'Belum'}
                    </span>
                  </label>

                  {hasKk && (
                    <div className="vrf-id-fields">
                      <div>
                        <div className="vrf-label-row">
                          <label className="vrf-label" htmlFor="vrf-nik">NIK Siswa (Wajib)</label>
                          <span className={getDigitCounterClass(nik, 16)}>
                            {nik.length}/16 digit
                          </span>
                        </div>
                        {!editingKkIds && nik.length === 16 ? (
                          <div className="vrf-masked-row">
                            <span className="vrf-mono" style={{ fontSize: '0.92rem' }}>
                              {maskSensitiveDigits(nik)}
                            </span>
                            <button
                              type="button"
                              className="vrf-link-btn"
                              onClick={() => setEditingKkIds(true)}
                            >
                              Ubah
                            </button>
                          </div>
                        ) : (
                          <input
                            id="vrf-nik"
                            className="vrf-input vrf-mono"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={16}
                            value={nik}
                            onChange={(e) => {
                              setMainWarning('');
                              setNik(normalizeDigits(e.target.value, 16));
                            }}
                            placeholder="16 digit NIK"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Akte Kelahiran */}
                <div className={`vrf-check-card ${hasAkte ? 'is-checked' : ''}`}>
                  <label className="vrf-check-toggle">
                    <div className="vrf-check-left">
                      <input
                        type="checkbox"
                        className="vrf-checkbox"
                        checked={hasAkte}
                        onChange={(e) => toggleMainDoc('akte', e.target.checked)}
                      />
                      <div>
                        <div className="vrf-check-title">Ada Berkas Akte Kelahiran</div>
                        <div className="vrf-check-hint">
                          {hasAkte ? 'Berkas akte sudah dicek' : 'Centang jika berkas akte tersedia'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={hasAkte ? 'vrf-status-ok' : 'vrf-muted'}
                      style={{ fontSize: '0.78rem' }}
                    >
                      {hasAkte ? 'Ada' : 'Belum'}
                    </span>
                  </label>
                </div>

                {/* Fotokopi KTP Orang Tua / Wali */}
                <div className={`vrf-check-card ${hasKtpOrtu ? 'is-checked' : ''}`}>
                  <label className="vrf-check-toggle">
                    <div className="vrf-check-left">
                      <input
                        type="checkbox"
                        className="vrf-checkbox"
                        checked={hasKtpOrtu}
                        onChange={(e) => toggleMainDoc('ktpOrtu', e.target.checked)}
                      />
                      <div>
                        <div className="vrf-check-title">Ada Fotokopi KTP Orang Tua / Wali</div>
                        <div className="vrf-check-hint">
                          {hasKtpOrtu ? 'Fotokopi KTP wali sudah dicek' : 'Centang jika fotokopi KTP wali tersedia'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={hasKtpOrtu ? 'vrf-status-ok' : 'vrf-muted'}
                      style={{ fontSize: '0.78rem' }}
                    >
                      {hasKtpOrtu ? 'Ada' : 'Belum'}
                    </span>
                  </label>
                </div>

                {/* Fotokopi Kartu / Buku KIP (Opsional - Bila Punya) */}
                <div className={`vrf-check-card ${hasKip ? 'is-checked' : ''}`}>
                  <label className="vrf-check-toggle">
                    <div className="vrf-check-left">
                      <input
                        type="checkbox"
                        className="vrf-checkbox"
                        checked={hasKip}
                        onChange={(e) => toggleMainDoc('kip', e.target.checked)}
                      />
                      <div>
                        <div className="vrf-check-title">Ada Fotokopi Kartu / Buku KIP</div>
                        <div className="vrf-check-hint">
                          {hasKip ? 'Berkas KIP sudah dicek' : 'Opsional — centang bila siswa memiliki KIP'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={hasKip ? 'vrf-status-ok' : 'vrf-muted'}
                      style={{ fontSize: '0.78rem' }}
                    >
                      {hasKip ? 'Ada' : 'Opsional'}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {mainWarning && (
              <div className="vrf-alert vrf-alert-error" role="alert">
                {mainWarning}
              </div>
            )}

            <div>
              <button
                type="submit"
                className="vrf-btn vrf-btn-primary"
                style={{ width: '100%' }}
                disabled={quickSaving || idLoading}
              >
                {quickSaving ? 'Menyimpan...' : 'Simpan Data Utama'}
              </button>
            </div>
          </form>

          {/* 2. SCAN BERKAS (Ijazah, KK, KTP Ortu) */}
          <section className="vrf-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <h3 className="vrf-section-title">2. Scan Berkas</h3>
              <span className="vrf-muted" style={{ fontSize: '0.76rem' }}>
                Otomatis simpan saat pilih foto
              </span>
            </div>

            <div className="vrf-scan-list">
              {SCAN_ITEMS.map((item) => {
                const detail = docMap[item.key] || {};
                const isBusy = scanUploadingKey === item.key;
                const hasFile = Boolean(detail.scanDataUrl);
                const hasLink = Boolean(detail.scanRef);
                const isLinkOpen = linkOpenKey === item.key;

                return (
                  <div key={item.key} className="vrf-scan-row">
                    <div className="vrf-scan-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        {hasFile && (
                          <img
                            src={detail.scanDataUrl}
                            alt={item.label}
                            className="vrf-scan-thumb"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.label}</div>
                          <div className="vrf-meta-line" style={{ marginTop: '2px' }}>
                            <span className={hasFile || hasLink ? 'vrf-status-ok' : 'vrf-muted'}>
                              {isBusy
                                ? 'Mengunggah...'
                                : hasFile
                                  ? 'Foto tersimpan'
                                  : hasLink
                                    ? 'Link tersimpan'
                                    : 'Belum ada'}
                            </span>
                            {hasLink && (
                              <>
                                <span className="vrf-sep">·</span>
                                <a href={detail.scanRef} target="_blank" rel="noopener noreferrer" style={{ color: '#0F254A', fontWeight: 600 }}>
                                  Buka
                                </a>
                              </>
                            )}
                            <span className="vrf-sep">·</span>
                            <button
                              type="button"
                              className="vrf-link-btn"
                              onClick={() => setLinkOpenKey(isLinkOpen ? '' : item.key)}
                            >
                              {isLinkOpen ? 'Tutup link' : 'Link Drive'}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="vrf-scan-actions">
                        <label
                          htmlFor={`vrf-scan-${item.key}`}
                          className={`vrf-file-trigger ${isBusy ? 'is-disabled' : ''}`}
                        >
                          {hasFile ? 'Ganti' : 'Foto / Scan'}
                        </label>
                        <input
                          id={`vrf-scan-${item.key}`}
                          type="file"
                          className="vrf-sr-only"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={isBusy}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            handleScanPick(item.key, f);
                          }}
                        />
                        {hasFile && (
                          <button
                            type="button"
                            className="vrf-link-btn"
                            style={{ color: '#B91C1C', fontSize: '0.78rem' }}
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteScan({ key: item.key, label: item.label })}
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>

                    {isLinkOpen && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                          className="vrf-input"
                          style={{ flex: '1 1 200px', minHeight: '38px' }}
                          placeholder="Tempel tautan Drive privat (https://...)"
                          value={detail.scanRef || ''}
                          onChange={(e) =>
                            setDocMap((prev) => ({
                              ...prev,
                              [item.key]: {
                                ...(prev[item.key] || { docKey: item.key }),
                                scanRef: e.target.value,
                              },
                            }))
                          }
                          maxLength={400}
                        />
                        <button
                          type="button"
                          className="vrf-btn vrf-btn-secondary"
                          style={{ minHeight: '38px' }}
                          disabled={isBusy}
                          onClick={() => handleSaveScanLink(item.key)}
                        >
                          Simpan Link
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. SETOR UANG (Input Minimal & Cepat) */}
          <section className="vrf-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <h3 className="vrf-section-title">3. Setor Uang</h3>
              <span
                className={paySummary.status === 'lunas' ? 'vrf-status-ok' : 'vrf-status-warn'}
                style={{ fontSize: '0.8rem' }}
              >
                {getPaymentStatusLabel(paySummary.status)}
              </span>
            </div>

            <div className="vrf-pay-bar">
              <div>
                <div className="vrf-pay-stat-label">Total</div>
                <div className="vrf-pay-stat-val">{formatRupiah(paySummary.feeTotal)}</div>
              </div>
              <div>
                <div className="vrf-pay-stat-label">Dibayar</div>
                <div className="vrf-pay-stat-val vrf-status-ok">{formatRupiah(paySummary.paidTotal)}</div>
              </div>
              <div>
                <div className="vrf-pay-stat-label">Sisa</div>
                <div
                  className={`vrf-pay-stat-val ${
                    paySummary.remaining === 0 && paySummary.feeTotal > 0 ? 'vrf-status-ok' : 'vrf-status-warn'
                  }`}
                >
                  {formatRupiah(paySummary.remaining)}
                </div>
              </div>
            </div>

            <form onSubmit={handleAddPayment} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="vrf-pay-quick">
                <input
                  id="vrf-pay-amt"
                  className="vrf-input vrf-mono"
                  inputMode="numeric"
                  value={payAmount}
                  onChange={(e) => setPayAmount(normalizeDigits(e.target.value, 9))}
                  placeholder="Nominal setor (Rp), mis. 250000"
                  aria-label="Nominal setor uang"
                  required
                />
                <select
                  className="vrf-select"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  aria-label="Metode pembayaran"
                >
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                  <option value="qris">QRIS</option>
                </select>
                <button
                  type="submit"
                  className="vrf-btn vrf-btn-primary vrf-pay-quick-btn"
                  disabled={paySaving}
                >
                  {paySaving ? 'Mencatat...' : 'Catat'}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  className="vrf-link-btn"
                  onClick={() => setShowPayExtra((prev) => !prev)}
                >
                  {showPayExtra ? 'Sembunyikan detail kuitansi' : '+ Tanggal / kuitansi / catatan'}
                </button>
                {payAmount && (
                  <span className="vrf-muted vrf-mono" style={{ fontSize: '0.78rem' }}>
                    {formatRupiah(Number(payAmount) || 0)}
                  </span>
                )}
              </div>

              {showPayExtra && (
                <div className="vrf-field-grid">
                  <input
                    type="date"
                    className="vrf-input"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    aria-label="Tanggal bayar"
                  />
                  <input
                    className="vrf-input vrf-mono"
                    value={payReceipt}
                    onChange={(e) => setPayReceipt(e.target.value)}
                    placeholder="No. kuitansi (opsional)"
                    maxLength={60}
                  />
                  <input
                    className="vrf-input"
                    style={{ gridColumn: '1 / -1' }}
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Keterangan singkat (opsional)"
                    maxLength={240}
                  />
                </div>
              )}
            </form>

            {payLoading ? (
              <div className="vrf-muted">Memuat riwayat setoran...</div>
            ) : payments.length > 0 ? (
              <div>
                {payments.map((p) => (
                  <div key={p.id} className="vrf-ledger-row">
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {p.paidAt} · {getPaymentMethodLabel(p.method)}
                        {p.receiptNo ? ` · ${p.receiptNo}` : ''}
                      </div>
                      <div className="vrf-muted" style={{ fontSize: '0.76rem', marginTop: '2px' }}>
                        {p.recordedByName}{p.note ? ` · ${p.note}` : ''}
                      </div>
                    </div>
                    <div className="vrf-mono vrf-status-ok" style={{ whiteSpace: 'nowrap' }}>
                      {formatRupiah(p.amount)}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* 4. OPSIONAL RINGKAS: Lokasi Map, Berkas Lain & Catatan */}
          <details className="vrf-disclosure">
            <summary className="vrf-disclosure-summary">
              <span>Lokasi map, berkas lain &amp; catatan</span>
              <span className="vrf-muted" style={{ fontSize: '0.78rem', fontWeight: 500 }}>
                {localRecord.mapLocation ? `${localRecord.mapLocation} · ` : ''}
                {extraDoneCount}/{EXTRA_CHECK_ITEMS.length} berkas
              </span>
            </summary>
            <div className="vrf-disclosure-body">
              <div className="vrf-field-grid">
                <div>
                  <label className="vrf-label" htmlFor="vrf-map-loc">Lokasi Map Fisik</label>
                  <input
                    id="vrf-map-loc"
                    className="vrf-input"
                    value={mapLocation}
                    onChange={(e) => setMapLocation(e.target.value)}
                    placeholder="Mis. Rak A - Map 12"
                    maxLength={60}
                  />
                </div>
                <div>
                  <label className="vrf-label" htmlFor="vrf-fee-total">Total Biaya (Rp)</label>
                  <input
                    id="vrf-fee-total"
                    className="vrf-input vrf-mono"
                    inputMode="numeric"
                    value={feeInput}
                    onChange={(e) => setFeeInput(normalizeDigits(e.target.value, 9))}
                  />
                </div>
              </div>

              <div>
                <div className="vrf-label">Berkas Pelengkap</div>
                <div className="vrf-mini-checks">
                  {EXTRA_CHECK_ITEMS.map((item) => {
                    const checked = draftChecklist[item.key] === 'ada';
                    return (
                      <label key={item.key} className={`vrf-mini-check ${checked ? 'is-checked' : ''}`}>
                        <input
                          type="checkbox"
                          className="vrf-checkbox"
                          style={{ width: '16px', height: '16px' }}
                          checked={checked}
                          onChange={(e) =>
                            setDraftChecklist((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked ? 'ada' : 'belum',
                            }))
                          }
                        />
                        {item.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="vrf-label" htmlFor="vrf-notes">Catatan Verifikator</label>
                <textarea
                  id="vrf-notes"
                  className="vrf-textarea"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan kekurangan / jadwal susulan..."
                  maxLength={600}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="vrf-muted" style={{ fontSize: '0.76rem' }}>
                  {localRecord.verifiedByName ? `Update: ${localRecord.verifiedByName}` : ''}
                </span>
                <button
                  type="button"
                  className="vrf-btn vrf-btn-secondary"
                  disabled={extraSaving}
                  onClick={handleSaveExtra}
                >
                  {extraSaving ? 'Menyimpan...' : 'Simpan Rincian'}
                </button>
              </div>
            </div>
          </details>
        </div>
      </div>

      {confirmDeleteScan && (
        <div
          className="vrf-modal-backdrop"
          role="alertdialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus berkas scan"
          onClick={(e) => {
            if (e.target === e.currentTarget && !scanUploadingKey) setConfirmDeleteScan(null);
          }}
        >
          <div className="vrf-modal-card">
            <h3 className="vrf-modal-title">Hapus Berkas Scan?</h3>
            <p className="vrf-muted" style={{ margin: '10px 0 0', lineHeight: 1.55 }}>
              Apakah Anda yakin ingin menghapus <strong>{confirmDeleteScan.label}</strong>? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '18px' }}>
              <button
                type="button"
                className="vrf-btn vrf-btn-secondary"
                disabled={Boolean(scanUploadingKey)}
                onClick={() => setConfirmDeleteScan(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="vrf-btn"
                style={{ background: '#B91C1C', color: '#FFFFFF' }}
                disabled={Boolean(scanUploadingKey)}
                onClick={async () => {
                  const targetKey = confirmDeleteScan.key;
                  await handleRemoveScan(targetKey);
                  setConfirmDeleteScan(null);
                }}
              >
                {scanUploadingKey ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
