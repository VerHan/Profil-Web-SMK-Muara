import { useEffect, useState } from 'react';
import {
  CHECKLIST_ITEMS,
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
  fsSaveVerifierDocument,
  fsSaveVerifierIdentity,
  fsUpdateVerifierWorkspace,
} from '../../services/verifierService';
import { compressEditorialPhoto } from '../../utils/imageCompress';

function buildWaHref(rawPhone) {
  const digits = String(rawPhone || '').replace(/[^\d]/g, '');
  if (!digits || digits.length < 9) return '';
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

export default function VerifierDetailDrawer({ record, onClose, onRecordUpdated }) {
  const [localRecord, setLocalRecord] = useState(record);
  const [mapLocation, setMapLocation] = useState(record?.mapLocation || '');
  const [notes, setNotes] = useState(record?.notes || '');
  const [feeInput, setFeeInput] = useState(String(record?.feeTotal || 0));

  // Split private identity (lazy-loaded on open, never cached in localStorage)
  const [nik, setNik] = useState('');
  const [noKk, setNoKk] = useState('');
  const [nisn, setNisn] = useState('');
  const [showSensitive, setShowSensitive] = useState(false);
  const [idLoading, setIdLoading] = useState(true);
  const [idSaving, setIdSaving] = useState(false);

  // Per-document detail metadata & optional compressed scan preview
  const [docMap, setDocMap] = useState({});
  const [expandedDoc, setExpandedDoc] = useState('');
  const [docSavingKey, setDocSavingKey] = useState('');

  // Append-only payments ledger
  const [payments, setPayments] = useState([]);
  const [payLoading, setPayLoading] = useState(true);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('tunai');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payReceipt, setPayReceipt] = useState('');
  const [payNote, setPayNote] = useState('');
  const [paySaving, setPaySaving] = useState(false);

  const [workspaceSaving, setWorkspaceSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!record?.regNumber) return;
    let active = true;
    setLocalRecord(record);
    setMapLocation(record.mapLocation || '');
    setNotes(record.notes || '');
    setFeeInput(String(record.feeTotal || 0));
    setShowSensitive(false);
    setFeedback(null);
    setExpandedDoc('');
    setIdLoading(true);
    setPayLoading(true);

    Promise.all([
      fsGetVerifierIdentity(record.regNumber),
      fsListVerifierDocuments(record.regNumber),
      fsListVerifierPayments(record.regNumber),
    ])
      .then(([identity, docs, payRows]) => {
        if (!active) return;
        setNik(identity.nik || '');
        setNoKk(identity.noKk || '');
        setNisn(identity.nisn || '');
        setDocMap(docs || {});
        setPayments(Array.isArray(payRows) ? payRows : []);
      })
      .catch(() => {
        if (!active) return;
        setFeedback({ type: 'error', text: 'Sebagian detail gagal dimuat. Periksa koneksi internet Anda.' });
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

  const paySummary = computePaymentSummary(localRecord.feeTotal, localRecord.paidTotal);
  const completeness = computeCompleteness(localRecord.checklist, {
    hasNik: localRecord.hasNik,
    hasKkNumber: localRecord.hasKkNumber,
    hasNisn: localRecord.hasNisn,
  });

  const handleSaveWorkspace = async (overrideChecklist = null) => {
    setFeedback(null);
    setWorkspaceSaving(true);
    try {
      const nextFee = Math.max(0, Math.round(Number(String(feeInput).replace(/[^\d]/g, '')) || 0));
      const res = await fsUpdateVerifierWorkspace(localRecord.regNumber, {
        mapLocation,
        notes,
        feeTotal: nextFee,
        checklist: overrideChecklist || localRecord.checklist,
      });
      if (res?.success && res.record) {
        setLocalRecord(res.record);
        onRecordUpdated?.(res.record);
        setFeedback({ type: 'success', text: res.message });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan perubahan berkas.' });
    } finally {
      setWorkspaceSaving(false);
    }
  };

  const handleQuickChecklist = async (docKey, nextStatus) => {
    const nextChecklist = { ...(localRecord.checklist || {}), [docKey]: nextStatus };
    setLocalRecord((prev) => ({ ...prev, checklist: nextChecklist }));
    await handleSaveWorkspace(nextChecklist);
  };

  const handleDocFieldChange = (docKey, field, value) => {
    setDocMap((prev) => ({
      ...prev,
      [docKey]: {
        ...(prev[docKey] || { docKey, status: localRecord.checklist?.[docKey] || 'belum', note: '', scanRef: '', scanDataUrl: '' }),
        [field]: value,
      },
    }));
  };

  const handleDocFileChange = async (docKey, file) => {
    if (!file) return;
    setFeedback(null);
    try {
      const compressed = await compressEditorialPhoto(file);
      handleDocFieldChange(docKey, 'scanDataUrl', compressed.dataUrl);
      handleDocFieldChange(docKey, 'clearScanDataUrl', false);
      setFeedback({
        type: 'success',
        text: `Scan foto siap disimpan (${compressed.compressedSizeKb} KB). Klik "Simpan Detail" untuk mengunggah.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Foto scan tidak valid.' });
    }
  };

  const handleSaveDocDetail = async (docKey) => {
    const d = docMap[docKey] || {};
    const status = localRecord.checklist?.[docKey] || d.status || 'belum';
    setFeedback(null);
    setDocSavingKey(docKey);
    try {
      const res = await fsSaveVerifierDocument(localRecord.regNumber, docKey, {
        status,
        note: d.note || '',
        scanRef: d.scanRef || '',
        scanDataUrl: d.scanDataUrl || '',
        clearScanDataUrl: Boolean(d.clearScanDataUrl),
      });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      if (res.record) {
        setLocalRecord(res.record);
        onRecordUpdated?.(res.record);
      }
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan detail berkas.' });
    } finally {
      setDocSavingKey('');
    }
  };

  const handleSaveIdentity = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setIdSaving(true);
    try {
      const res = await fsSaveVerifierIdentity(localRecord.regNumber, { nik, noKk, nisn });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      if (res.record) {
        setLocalRecord(res.record);
        onRecordUpdated?.(res.record);
      }
      setShowSensitive(false);
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan identitas sensitif.' });
    } finally {
      setIdSaving(false);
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
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setPayAmount('');
      setPayReceipt('');
      setPayNote('');
      if (res.record) {
        setLocalRecord(res.record);
        onRecordUpdated?.(res.record);
      }
      if (res.payment) {
        setPayments((prev) => [res.payment, ...prev]);
      }
      setFeedback({ type: 'success', text: res.message });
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
            <div className="vrf-mono" style={{ fontSize: '0.82rem', color: '#0F254A', fontWeight: 600 }}>
              {localRecord.regNumber}
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.15rem', fontWeight: 700, color: '#0F172A' }}>
              {localRecord.name}
            </h2>
            <div className="vrf-meta-line" style={{ marginTop: '4px' }}>
              <span>{localRecord.majorChoice}</span>
              <span className="vrf-sep">·</span>
              <span>{localRecord.schoolOrigin}</span>
              <span className="vrf-sep">·</span>
              <span className={completeness.status === 'lengkap' ? 'vrf-status-ok' : 'vrf-status-warn'}>
                {completeness.status === 'lengkap'
                  ? 'Berkas Lengkap'
                  : `Kurang ${completeness.missingItems.length} Item`}
              </span>
            </div>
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

          {/* Ringkasan Kekurangan & Kontak Cepat */}
          <section className="vrf-section">
            <h3 className="vrf-section-title">Posisi Map &amp; Kontak</h3>
            {completeness.missingItems.length > 0 && (
              <div className="vrf-alert vrf-alert-warn">
                <strong>Kekurangan saat ini:</strong> {completeness.missingItems.join(', ')}
              </div>
            )}
            <div className="vrf-field-grid">
              <div>
                <label className="vrf-label" htmlFor="vrf-map-loc">Lokasi Map Fisik (Rak / Urutan)</label>
                <input
                  id="vrf-map-loc"
                  className="vrf-input"
                  value={mapLocation}
                  onChange={(e) => setMapLocation(e.target.value)}
                  placeholder="Contoh: Rak A - Map 12"
                  maxLength={60}
                />
              </div>
              <div>
                <label className="vrf-label" htmlFor="vrf-fee-total">Total Biaya Daftar Ulang (Rp)</label>
                <input
                  id="vrf-fee-total"
                  className="vrf-input vrf-mono"
                  inputMode="numeric"
                  value={feeInput}
                  onChange={(e) => setFeeInput(normalizeDigits(e.target.value, 9))}
                />
              </div>
            </div>
            <div className="vrf-meta-line">
              <span>Ortu: {localRecord.fatherName || '-'} / {localRecord.motherName || '-'}</span>
              {studentWa && (
                <>
                  <span className="vrf-sep">·</span>
                  <a href={studentWa} target="_blank" rel="noopener noreferrer" style={{ color: '#0F254A', fontWeight: 600 }}>
                    WA Siswa
                  </a>
                </>
              )}
              {parentWa && (
                <>
                  <span className="vrf-sep">·</span>
                  <a href={parentWa} target="_blank" rel="noopener noreferrer" style={{ color: '#0F254A', fontWeight: 600 }}>
                    WA Ortu
                  </a>
                </>
              )}
            </div>
            <div>
              <button
                type="button"
                className="vrf-btn vrf-btn-primary"
                disabled={workspaceSaving}
                onClick={() => handleSaveWorkspace()}
              >
                {workspaceSaving ? 'Menyimpan...' : 'Simpan Lokasi Map & Biaya'}
              </button>
            </div>
          </section>

          {/* Checklist Kelengkapan Berkas */}
          <section className="vrf-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <h3 className="vrf-section-title">Checklist Kelengkapan Berkas</h3>
              <span className="vrf-muted vrf-num">{completeness.doneCount}/{completeness.totalCount} terpenuhi</span>
            </div>

            <div>
              {CHECKLIST_ITEMS.map((item) => {
                const status = localRecord.checklist?.[item.key] || 'belum';
                const detail = docMap[item.key] || {};
                const isExpanded = expandedDoc === item.key;

                return (
                  <div key={item.key} className="vrf-checklist-item">
                    <div className="vrf-checklist-top">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.label}</div>
                        {detail.note && (
                          <div className="vrf-muted" style={{ fontSize: '0.78rem', marginTop: '2px' }}>
                            Catatan: {detail.note}
                          </div>
                        )}
                      </div>
                      <div className="vrf-status-btns">
                        <button
                          type="button"
                          className={`vrf-status-opt ${status === 'belum' ? 'is-belum' : ''}`}
                          onClick={() => handleQuickChecklist(item.key, 'belum')}
                        >
                          Belum
                        </button>
                        <button
                          type="button"
                          className={`vrf-status-opt ${status === 'ada' ? 'is-ada' : ''}`}
                          onClick={() => handleQuickChecklist(item.key, 'ada')}
                        >
                          Ada
                        </button>
                        <button
                          type="button"
                          className={`vrf-status-opt ${status === 'revisi' ? 'is-revisi' : ''}`}
                          onClick={() => handleQuickChecklist(item.key, 'revisi')}
                        >
                          Revisi
                        </button>
                      </div>
                    </div>

                    <div className="vrf-meta-line">
                      <button
                        type="button"
                        onClick={() => setExpandedDoc(isExpanded ? '' : item.key)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#0F254A',
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        {isExpanded ? 'Tutup detail scan' : 'Tambah catatan / scan berkas'}
                      </button>
                      {detail.scanRef && (
                        <>
                          <span className="vrf-sep">·</span>
                          <a href={detail.scanRef} target="_blank" rel="noopener noreferrer" style={{ color: '#0F254A' }}>
                            Buka link scan
                          </a>
                        </>
                      )}
                      {detail.scanDataUrl && (
                        <>
                          <span className="vrf-sep">·</span>
                          <span className="vrf-status-ok">Foto tersimpan</span>
                        </>
                      )}
                    </div>

                    {isExpanded && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '6px' }}>
                        <input
                          className="vrf-input"
                          placeholder="Catatan singkat (mis. fotokopi kurang jelas)"
                          value={detail.note || ''}
                          onChange={(e) => handleDocFieldChange(item.key, 'note', e.target.value)}
                          maxLength={240}
                        />
                        <input
                          className="vrf-input"
                          placeholder="Tautan penyimpanan privat (opsional, https://...)"
                          value={detail.scanRef || ''}
                          onChange={(e) => handleDocFieldChange(item.key, 'scanRef', e.target.value)}
                          maxLength={400}
                        />
                        <div>
                          <label className="vrf-label" htmlFor={`scan-file-${item.key}`}>
                            Unggah pratinjau scan (JPG/PNG/WebP, otomatis dikompres &le; 320 KB)
                          </label>
                          <input
                            id={`scan-file-${item.key}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => handleDocFileChange(item.key, e.target.files?.[0])}
                          />
                        </div>
                        {detail.scanDataUrl && (
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                            <img
                              src={detail.scanDataUrl}
                              alt={`Pratinjau ${item.label}`}
                              className="vrf-scan-preview"
                              referrerPolicy="no-referrer"
                            />
                            <button
                              type="button"
                              className="vrf-btn vrf-btn-secondary"
                              onClick={() => {
                                handleDocFieldChange(item.key, 'scanDataUrl', '');
                                handleDocFieldChange(item.key, 'clearScanDataUrl', true);
                              }}
                            >
                              Hapus Foto
                            </button>
                          </div>
                        )}
                        <div>
                          <button
                            type="button"
                            className="vrf-btn vrf-btn-primary"
                            disabled={docSavingKey === item.key}
                            onClick={() => handleSaveDocDetail(item.key)}
                          >
                            {docSavingKey === item.key ? 'Menyimpan...' : 'Simpan Detail'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Identitas Sensitif Terpisah (NIK, No. KK, NISN) */}
          <section className="vrf-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <h3 className="vrf-section-title">Identitas Sensitif (NIK, KK, NISN)</h3>
              <button
                type="button"
                className="vrf-btn vrf-btn-secondary"
                style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.78rem' }}
                onClick={() => setShowSensitive((prev) => !prev)}
              >
                {showSensitive ? 'Sembunyikan' : 'Tampilkan / Edit'}
              </button>
            </div>
            <p className="vrf-muted" style={{ margin: 0 }}>
              Disimpan di dokumen privat terpisah, tidak ikut tampil di daftar rekap maupun ekspor CSV.
            </p>

            {idLoading ? (
              <div className="vrf-muted">Memuat status identitas...</div>
            ) : !showSensitive ? (
              <div className="vrf-field-grid">
                <div>
                  <div className="vrf-label">NIK Siswa</div>
                  <div className="vrf-mono" style={{ fontSize: '0.92rem' }}>{maskSensitiveDigits(nik)}</div>
                </div>
                <div>
                  <div className="vrf-label">Nomor KK</div>
                  <div className="vrf-mono" style={{ fontSize: '0.92rem' }}>{maskSensitiveDigits(noKk)}</div>
                </div>
                <div>
                  <div className="vrf-label">NISN</div>
                  <div className="vrf-mono" style={{ fontSize: '0.92rem' }}>{maskSensitiveDigits(nisn)}</div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveIdentity} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="vrf-field-grid">
                  <div>
                    <label className="vrf-label" htmlFor="vrf-nik">NIK Siswa (16 digit)</label>
                    <input
                      id="vrf-nik"
                      className="vrf-input vrf-mono"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={16}
                      value={nik}
                      onChange={(e) => setNik(normalizeDigits(e.target.value, 16))}
                      placeholder="Kosongkan jika belum ada"
                    />
                  </div>
                  <div>
                    <label className="vrf-label" htmlFor="vrf-kk">Nomor KK (16 digit)</label>
                    <input
                      id="vrf-kk"
                      className="vrf-input vrf-mono"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={16}
                      value={noKk}
                      onChange={(e) => setNoKk(normalizeDigits(e.target.value, 16))}
                      placeholder="Kosongkan jika belum ada"
                    />
                  </div>
                  <div>
                    <label className="vrf-label" htmlFor="vrf-nisn">NISN (10 digit)</label>
                    <input
                      id="vrf-nisn"
                      className="vrf-input vrf-mono"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={10}
                      value={nisn}
                      onChange={(e) => setNisn(normalizeDigits(e.target.value, 10))}
                      placeholder="Kosongkan jika belum ada"
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className="vrf-btn vrf-btn-primary" disabled={idSaving}>
                    {idSaving ? 'Menyimpan...' : 'Simpan Identitas'}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Riwayat Pembayaran & Input Setoran */}
          <section className="vrf-section">
            <h3 className="vrf-section-title">Pembayaran &amp; Cicilan</h3>
            <div className="vrf-meta-line" style={{ fontSize: '0.88rem' }}>
              <span>Total: <strong className="vrf-num">{formatRupiah(paySummary.feeTotal)}</strong></span>
              <span className="vrf-sep">·</span>
              <span>Dibayar: <strong className="vrf-num vrf-status-ok">{formatRupiah(paySummary.paidTotal)}</strong></span>
              <span className="vrf-sep">·</span>
              <span>Sisa: <strong className={`vrf-num ${paySummary.remaining === 0 && paySummary.feeTotal > 0 ? 'vrf-status-ok' : 'vrf-status-warn'}`}>{formatRupiah(paySummary.remaining)}</strong></span>
              <span className="vrf-sep">·</span>
              <span>{getPaymentStatusLabel(paySummary.status)}</span>
            </div>

            <form onSubmit={handleAddPayment} style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '14px' }}>
              <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Catat Setoran Baru (Tercatat Permanen)</div>
              <div className="vrf-field-grid">
                <div>
                  <label className="vrf-label" htmlFor="vrf-pay-amt">Nominal (Rp)</label>
                  <input
                    id="vrf-pay-amt"
                    className="vrf-input vrf-mono"
                    inputMode="numeric"
                    value={payAmount}
                    onChange={(e) => setPayAmount(normalizeDigits(e.target.value, 9))}
                    placeholder="Contoh: 250000"
                    required
                  />
                </div>
                <div>
                  <label className="vrf-label" htmlFor="vrf-pay-method">Metode</label>
                  <select
                    id="vrf-pay-method"
                    className="vrf-select"
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                  >
                    <option value="tunai">Tunai (Loket)</option>
                    <option value="transfer">Transfer Bank</option>
                    <option value="qris">QRIS</option>
                  </select>
                </div>
                <div>
                  <label className="vrf-label" htmlFor="vrf-pay-date">Tanggal Bayar</label>
                  <input
                    id="vrf-pay-date"
                    type="date"
                    className="vrf-input"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="vrf-label" htmlFor="vrf-pay-receipt">No. Kuitansi (Opsional)</label>
                  <input
                    id="vrf-pay-receipt"
                    className="vrf-input vrf-mono"
                    value={payReceipt}
                    onChange={(e) => setPayReceipt(e.target.value)}
                    placeholder="Mis. KWT-001"
                    maxLength={60}
                  />
                </div>
              </div>
              <input
                className="vrf-input"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Keterangan (mis. DP seragam & atribut)"
                maxLength={240}
              />
              <div>
                <button type="submit" className="vrf-btn vrf-btn-primary" disabled={paySaving}>
                  {paySaving ? 'Mencatat...' : 'Catat Pembayaran'}
                </button>
              </div>
            </form>

            {payLoading ? (
              <div className="vrf-muted">Memuat riwayat pembayaran...</div>
            ) : payments.length === 0 ? (
              <div className="vrf-muted">Belum ada transaksi pembayaran yang tercatat.</div>
            ) : (
              <div>
                {payments.map((p) => (
                  <div key={p.id} className="vrf-ledger-row">
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {p.paidAt} · {getPaymentMethodLabel(p.method)}
                        {p.receiptNo ? ` · ${p.receiptNo}` : ''}
                      </div>
                      <div className="vrf-muted" style={{ fontSize: '0.78rem', marginTop: '2px' }}>
                        Oleh {p.recordedByName}{p.note ? ` · ${p.note}` : ''}
                      </div>
                    </div>
                    <div className="vrf-mono vrf-status-ok" style={{ whiteSpace: 'nowrap' }}>
                      {formatRupiah(p.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Catatan Verifikator */}
          <section className="vrf-section">
            <label className="vrf-label" htmlFor="vrf-notes" style={{ fontSize: '0.92rem', color: '#0F172A', fontWeight: 700 }}>
              Catatan Verifikator
            </label>
            <textarea
              id="vrf-notes"
              className="vrf-textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Wali berjanji menyusulkan fotokopi Akte hari Senin."
              maxLength={600}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span className="vrf-muted" style={{ fontSize: '0.78rem' }}>
                {localRecord.verifiedByName ? `Terakhir diperbarui oleh ${localRecord.verifiedByName}` : ''}
              </span>
              <button
                type="button"
                className="vrf-btn vrf-btn-secondary"
                disabled={workspaceSaving}
                onClick={() => handleSaveWorkspace()}
              >
                Simpan Catatan
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
