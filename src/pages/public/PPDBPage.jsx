/* ============================================================
   PPDBPage.jsx — Formulir Pendaftaran Siswa Baru (4-Step Wizard)
   Clean minimalist, spacious step-by-step flow ("Next / Kembali"),
   unified typography across all steps, highlighted step cards,
   encouraging teen-friendly guidance, no upfront fee pressure,
   auto-download PDF & one-time QR packet on completion.
   ============================================================ */

import { useEffect, useMemo, useRef, useState } from 'react';
import { getPPDBPublicConfig, submitPPDB } from '../../services/api';
import {
  buildCommitteeWhatsappUrl,
  buildWhatsappReminderUrl,
  downloadPpdbPacketPdf,
} from '../../utils/ppdbPacketPdf';
import PpdbDocumentSheet from '../../components/shared/PpdbDocumentSheet';
import { buildPpdbChecklistRows } from '../../utils/verifierLogic';
import PpdbTutorialModal, {
  getConfiguredTutorialLinks,
  PlayCircleIcon,
} from '../../components/public/PpdbTutorialModal';
import ppdbFormIllustration from '../../assets/images/ppdb_student_form_1797248494120.jpg';
import ppdbSuccessIllustration from '../../assets/images/ppdb_student_success_v2_1797248520688.jpg';
import ppdbFlowIsiFormImg from '../../assets/images/ppdb_flow_isi_form_1797559047781.jpg';
import ppdbFlowSiapkanBerkasImg from '../../assets/images/ppdb_flow_siapkan_berkas_1797559047931.jpg';
import ppdbFlowKumpulBerkasImg from '../../assets/images/ppdb_flow_kumpul_berkas_1797559048473.jpg';
import ppdbFlowDaftarUlangImg from '../../assets/images/ppdb_flow_daftar_ulang_1797559050810.jpg';

const PPDB_REGISTRATION_FLOW = [
  {
    step: '01',
    title: 'Isi Formulir',
    desc: 'Daftar online 2 menit atau langsung ke loket sekolah.',
    image: ppdbFlowIsiFormImg,
    alt: 'Ilustrasi mengisi formulir PPDB secara online atau datang langsung ke loket sekolah',
  },
  {
    step: '02',
    title: 'Siapkan Berkas',
    desc: 'Fotokopi Ijazah/SKL, KK, Akta, KTP wali, dan pas foto 3×4.',
    image: ppdbFlowSiapkanBerkasImg,
    alt: 'Ilustrasi siswa menyiapkan kelengkapan berkas pendaftaran PPDB',
  },
  {
    step: '03',
    title: 'Kumpul ke Sekolah',
    desc: 'Serahkan berkas ke panitia — bisa langsung diverifikasi di hari yang sama.',
    image: ppdbFlowKumpulBerkasImg,
    alt: 'Ilustrasi siswa menyerahkan berkas pendaftaran kepada panitia PPDB sekolah',
  },
  {
    step: '04',
    title: 'Verifikasi & Daftar Ulang',
    desc: 'Setelah data diterima, admin dapat langsung melakukan verifikasi.',
    image: ppdbFlowDaftarUlangImg,
    alt: 'Ilustrasi siswa menerima kartu penerimaan resmi setelah verifikasi dan daftar ulang',
  },
];

const MAJOR_DESCRIPTIONS = {
  TKR: 'Belajar perawatan mesin, kelistrikan, dan servis mobil modern bersama teknisi berpengalaman.',
  TSM: 'Menguasai servis motor injeksi, kelistrikan, dan teknologi sepeda motor masa kini.',
  TITL: 'Ahli instalasi listrik bangunan, otomasi industri, dan sistem tenaga listrik aman.',
  DKV: 'Berkarya lewat desain grafis, fotografi, video kreatif, dan branding digital.',
};

const TRACK_OPTIONS = [
  { value: 'Reguler', label: 'Jalur Reguler', hint: 'Untuk semua lulusan SMP / MTs.' },
  { value: 'Prestasi', label: 'Jalur Prestasi', hint: 'Punya piagam lomba akademik, olahraga, atau seni.' },
];

const ACHIEVEMENT_LEVELS = ['Sekolah', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional'];

const WIZARD_STEPS = [
  {
    num: 1,
    shortLabel: 'Jurusan',
    title: 'Pilih Program Keahlian & Jalur',
    description:
      'Klik jurusan dan jalur pendaftaran yang kamu pilih. Tidak ada pilihan otomatis sebelum kamu memilih sendiri.',
  },
  {
    num: 2,
    shortLabel: 'Data Diri',
    title: 'Lengkapi Data Dirimu',
    description:
      'Isi nama lengkap, jenis kelamin, dan asal sekolahmu. Jika memilih jalur Prestasi, isi juga keterangan piagam prestasimu.',
  },
  {
    num: 3,
    shortLabel: 'Wali & Kontak',
    title: 'Data Orang Tua / Wali & Kontak',
    description:
      'Lengkapi nama orang tua/wali, pekerjaan, nomor WhatsApp aktif, dan alamat rumah untuk memudahkan koordinasi Panitia.',
  },
  {
    num: 4,
    shortLabel: 'Kirim',
    title: 'Cek Kembali & Kirim Pendaftaran',
    description:
      'Periksa kembali seluruh datamu di bawah ini supaya tidak ada yang salah ketik, lalu kirim pendaftaranmu.',
  },
];

const INITIAL_FORM = {
  name: '',
  gender: '',
  schoolOrigin: '',
  majorChoice: '',
  track: '',
  achievementTitle: '',
  achievementLevel: '',
  achievementProof: '',
  fatherName: '',
  motherName: '',
  guardianJob: '',
  phoneStudent: '',
  phoneParent: '',
  address: '',
  challengeAnswer: '',
  website: '', // honeypot anti-bot
};

/* --- Minimalist Modern Thin-Stroke Icons (Functional Only) --- */
function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

function ShareNoteIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}


function ClockPinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

const WAVE_STATUS_BADGE = {
  dibuka: {
    label: 'Sedang Dibuka',
    bg: '#ECFDF5',
    color: '#065F46',
    border: '#A7F3D0',
  },
  segera: {
    label: 'Akan Datang',
    bg: '#EFF6FF',
    color: '#1E40AF',
    border: '#BFDBFE',
  },
  ditutup: {
    label: 'Ditutup',
    bg: '#F1F5F9',
    color: '#64748B',
    border: '#CBD5E1',
  },
};

function ArrowLeftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

/* --- Unified Typography & Field Tokens (100% Consistent Across All Steps) --- */
const stepOverlineStyle = {
  fontSize: '0.78rem',
  fontWeight: 700,
  color: '#1D4ED8',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  marginBottom: '6px',
};

const stepHeadingStyle = {
  margin: '0 0 8px',
  fontSize: 'clamp(1.35rem, 2.6vw, 1.7rem)',
  fontWeight: 800,
  color: '#0F254A',
  letterSpacing: '-0.025em',
  lineHeight: 1.25,
};

const stepDescStyle = {
  margin: 0,
  fontSize: '0.95rem',
  color: '#475569',
  lineHeight: 1.65,
};

const announcementHeaderAccentStyle = {
  borderLeft: '3.5px solid #1D4ED8',
  paddingLeft: '12px',
  marginBottom: '14px',
};

const announcementSectionHeadingStyle = {
  margin: 0,
  fontSize: 'clamp(1.06rem, 2.2vw, 1.22rem)',
  fontWeight: 800,
  color: '#0F254A',
  letterSpacing: '-0.02em',
  lineHeight: 1.3,
};

const announcementSectionSubtitleStyle = {
  margin: '4px 0 0',
  fontSize: '0.85rem',
  color: '#475569',
  lineHeight: 1.55,
};

const fieldLabelStyle = {
  display: 'block',
  fontSize: '0.92rem',
  fontWeight: 700,
  color: '#0F172A',
  lineHeight: 1.25,
  borderLeft: '3px solid #1D4ED8',
  paddingLeft: '9px',
  marginBottom: '8px',
};

const fieldHintStyle = {
  fontSize: '0.8rem',
  color: '#64748B',
  marginTop: '6px',
  lineHeight: 1.45,
};

const inputBaseStyle = {
  width: '100%',
  minHeight: '50px',
  padding: '12px 15px',
  borderRadius: '10px',
  border: '1.5px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#0F172A',
  fontSize: '16px',
  lineHeight: 1.45,
  outline: 'none',
  transition: 'border-color 150ms ease, box-shadow 150ms ease',
};

const primaryBtnStyle = {
  minHeight: '50px',
  padding: '0 24px',
  borderRadius: '10px',
  background: '#1D4ED8',
  color: '#FFFFFF',
  border: '1px solid #1D4ED8',
  fontSize: '0.95rem',
  fontWeight: 700,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  cursor: 'pointer',
};

const secondaryBtnStyle = {
  minHeight: '50px',
  padding: '0 20px',
  borderRadius: '10px',
  background: '#FFFFFF',
  color: '#334155',
  border: '1px solid #CBD5E1',
  fontSize: '0.95rem',
  fontWeight: 600,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  cursor: 'pointer',
};

export default function PPDBPage() {
  const [config, setConfig] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [stepDirection, setStepDirection] = useState('next');
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedPacket, setSubmittedPacket] = useState(null);
  const [autoDownloadState, setAutoDownloadState] = useState('idle');
  const [hasSavedPacket, setHasSavedPacket] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [refreshingChallenge, setRefreshingChallenge] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [showPreFormFloatingDock, setShowPreFormFloatingDock] = useState(false);

  const wizardTopRef = useRef(null);
  const announcementCardRef = useRef(null);
  const bottomCtaBandRef = useRef(null);
  const autoDownloadTimerRef = useRef(null);

  const loadConfig = async () => {
    setLoadingConfig(true);
    const res = await getPPDBPublicConfig();
    if (res?.success && res?.data) {
      setConfig(res.data);
    }
    setLoadingConfig(false);
  };

  const refreshChallenge = async () => {
    setRefreshingChallenge(true);
    const res = await getPPDBPublicConfig();
    if (res?.success && res?.data) {
      setConfig((prev) => ({ ...(prev || {}), ...res.data }));
      setForm((prev) => ({ ...prev, challengeAnswer: '' }));
      setErrorMsg('');
    }
    setRefreshingChallenge(false);
  };

  useEffect(() => {
    loadConfig();
    return () => {
      if (autoDownloadTimerRef.current) clearTimeout(autoDownloadTimerRef.current);
    };
  }, []);

  // Ensure math verification question is always ready when entering Step 4
  useEffect(() => {
    if (currentStep === 4 && !loadingConfig && !config?.challenge?.question && !refreshingChallenge) {
      refreshChallenge();
    }
  }, [currentStep, loadingConfig, config?.challenge?.question]);

  // Warn student before leaving tab if they registered but haven't saved yet
  useEffect(() => {
    if (!submittedPacket || hasSavedPacket) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [submittedPacket, hasSavedPacket]);

  // Show flying action dock automatically once user scrolls into the PPDB announcement
  useEffect(() => {
    if (loadingConfig || showRegistrationForm || submittedPacket || config?.ppdbOpen === false) {
      setShowPreFormFloatingDock(false);
      return undefined;
    }

    const evaluateFloatingDock = () => {
      const announcementEl = announcementCardRef.current;
      if (!announcementEl) {
        setShowPreFormFloatingDock(false);
        return;
      }
      const announcementRect = announcementEl.getBoundingClientRect();
      const bottomCtaRect = bottomCtaBandRef.current?.getBoundingClientRect();

      const scrolledIntoAnnouncement =
        window.scrollY > 110 &&
        announcementRect.top <= window.innerHeight * 0.72 &&
        announcementRect.bottom > 140;

      const isBottomCtaVisible = bottomCtaRect
        ? bottomCtaRect.top < window.innerHeight - 36 && bottomCtaRect.bottom > 60
        : false;

      setShowPreFormFloatingDock(scrolledIntoAnnouncement && !isBottomCtaVisible);
    };

    evaluateFloatingDock();
    window.addEventListener('scroll', evaluateFloatingDock, { passive: true });
    window.addEventListener('resize', evaluateFloatingDock, { passive: true });
    return () => {
      window.removeEventListener('scroll', evaluateFloatingDock);
      window.removeEventListener('resize', evaluateFloatingDock);
    };
  }, [loadingConfig, showRegistrationForm, submittedPacket, config?.ppdbOpen]);

  const majorsList = useMemo(() => {
    const map = config?.ppdbFeesByMajor || {
      TKR: { majorCode: 'TKR', majorName: 'Teknik Kendaraan Ringan' },
      TSM: { majorCode: 'TSM', majorName: 'Teknik Sepeda Motor' },
      TITL: { majorCode: 'TITL', majorName: 'Teknik Instalasi Tenaga Listrik' },
      DKV: { majorCode: 'DKV', majorName: 'Desain Komunikasi Visual' },
    };
    return Object.entries(map).map(([code, data]) => ({
      code,
      name: data?.majorName || code,
      description: MAJOR_DESCRIPTIONS[code] || '',
    }));
  }, [config]);

  const selectedMajor = useMemo(
    () => majorsList.find((m) => m.code === form.majorChoice) || null,
    [majorsList, form.majorChoice]
  );

  const activeStepMeta = WIZARD_STEPS[currentStep - 1] || WIZARD_STEPS[0];

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const scrollToWizardTop = () => {
    if (wizardTopRef.current) {
      const top = wizardTopRef.current.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const validateStep = (stepNumber) => {
    if (stepNumber === 1) {
      if (!form.majorChoice) return 'Silakan pilih salah satu jurusan yang kamu inginkan.';
      if (!form.track) return 'Silakan pilih jalur pendaftaran (Reguler atau Prestasi).';
      return '';
    }
    if (stepNumber === 2) {
      if (form.name.trim().length < 3) {
        return 'Yuk tulis nama lengkapmu minimal 3 huruf sesuai Ijazah atau Kartu Keluarga.';
      }
      if (!form.gender) {
        return 'Silakan pilih jenis kelamin terlebih dahulu.';
      }
      if (form.schoolOrigin.trim().length < 3) {
        return 'Tuliskan nama sekolah asalmu (SMP / MTs) dengan jelas.';
      }
      if (form.track === 'Prestasi') {
        if (form.achievementTitle.trim().length < 3) {
          return 'Karena memilih jalur Prestasi, tuliskan jenis atau nama prestasi / lomba yang diraih.';
        }
        if (!form.achievementLevel) {
          return 'Silakan pilih tingkat prestasi (Sekolah, Kecamatan, Kabupaten, Provinsi, atau Nasional).';
        }
      }
      return '';
    }
    if (stepNumber === 3) {
      if (form.fatherName.trim().length < 2) {
        return 'Tuliskan nama ayah kandung / wali dengan jelas.';
      }
      if (form.motherName.trim().length < 2) {
        return 'Tuliskan nama ibu kandung / wali dengan jelas.';
      }
      if (form.guardianJob.trim().length < 2) {
        return 'Tuliskan pekerjaan orang tua / wali.';
      }
      const studentDigits = form.phoneStudent.replace(/[^\d]/g, '');
      const parentDigits = form.phoneParent.replace(/[^\d]/g, '');
      if (studentDigits.length < 9) {
        return 'Pastikan nomor WhatsApp kamu sudah lengkap (minimal 9 digit angka).';
      }
      if (parentDigits.length < 9) {
        return 'Pastikan nomor WhatsApp orang tua / wali sudah lengkap (minimal 9 digit angka).';
      }
      if (form.address.trim().length < 6) {
        return 'Tuliskan alamat rumah singkat (minimal nama desa dan kecamatan).';
      }
      return '';
    }
    return '';
  };

  const handleNextStep = () => {
    const stepErr = validateStep(currentStep);
    if (stepErr) {
      setErrorMsg(stepErr);
      return;
    }
    setErrorMsg('');
    setStepDirection('next');
    setCurrentStep((prev) => Math.min(WIZARD_STEPS.length, prev + 1));
    scrollToWizardTop();
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    setStepDirection('prev');
    setCurrentStep((prev) => Math.max(1, prev - 1));
    scrollToWizardTop();
  };

  const handleJumpToStep = (targetStep) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setErrorMsg('');
      setStepDirection('prev');
      setCurrentStep(targetStep);
      scrollToWizardTop();
      return;
    }
    // Validate intermediate steps when jumping forward
    for (let s = currentStep; s < targetStep; s += 1) {
      const err = validateStep(s);
      if (err) {
        setErrorMsg(err);
        return;
      }
    }
    setErrorMsg('');
    setStepDirection('next');
    setCurrentStep(targetStep);
    scrollToWizardTop();
  };

  const triggerPdfDownload = async (packet, isAuto = false) => {
    if (!packet?.record) return;
    if (isAuto) setAutoDownloadState('downloading');
    try {
      await downloadPpdbPacketPdf({
        record: packet.record,
        feeBreakdown: packet.feeBreakdown,
        ppdbMeta: packet.ppdbMeta,
        packetToken: packet.packetToken,
      });
      setHasSavedPacket(true);
      setAutoDownloadState('done');
    } catch {
      setAutoDownloadState('failed');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (currentStep < 4) {
      handleNextStep();
      return;
    }

    setErrorMsg('');
    for (let s = 1; s <= 3; s += 1) {
      const err = validateStep(s);
      if (err) {
        setCurrentStep(s);
        setErrorMsg(err);
        scrollToWizardTop();
        return;
      }
    }

    if (!form.challengeAnswer.trim()) {
      setErrorMsg('Jawab pertanyaan hitung sederhana di bawah dulu sebelum mengirim formulir.');
      return;
    }

    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    let result;
    try {
      result = await submitPPDB({
        name: form.name.trim(),
        gender: form.gender,
        schoolOrigin: form.schoolOrigin.trim(),
        majorChoice: form.majorChoice,
        track: form.track,
        fatherName: form.fatherName.trim(),
        motherName: form.motherName.trim(),
        guardianJob: form.guardianJob.trim(),
        achievementTitle: form.track === 'Prestasi' ? form.achievementTitle.trim() : '',
        achievementLevel: form.track === 'Prestasi' ? form.achievementLevel : '',
        achievementProof: form.track === 'Prestasi' ? form.achievementProof.trim() : '',
        phoneStudent: form.phoneStudent.trim(),
        phoneParent: form.phoneParent.trim(),
        address: form.address.trim(),
        notes: '',
        website: form.website,
        challengeToken: config?.challenge?.challengeToken || config?.challenge?.token || '',
        challengeAnswer: form.challengeAnswer.trim(),
      });
    } catch (err) {
      result = {
        success: false,
        error: err?.message || 'Pendaftaran belum berhasil dikirim. Silakan coba lagi sebentar.',
      };
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }

    if (result?.nextChallenge) {
      setConfig((prev) => ({ ...(prev || {}), challenge: result.nextChallenge }));
    }

    const savedRecord = result?.data || result?.record || null;
    if (!result?.success || !savedRecord) {
      setErrorMsg(result?.error || 'Pendaftaran belum berhasil dikirim. Silakan cek kembali isianmu.');
      if (result?.nextChallenge) {
        setForm((prev) => ({ ...prev, challengeAnswer: '' }));
      }
      return;
    }

    const packet = {
      record: savedRecord,
      packetToken: result.packetToken || null,
      feeBreakdown: result.feeBreakdown || null,
      ppdbMeta: result.ppdbMeta || {
        ppdbYear: config?.ppdbYear || '2026/2027',
        ppdbContactWhatsapp: config?.ppdbContactWhatsapp,
        ppdbAcceptanceNote: config?.ppdbAcceptanceNote,
        ppdbRequirements: config?.ppdbRequirements,
      },
    };

    setSubmittedPacket(packet);
    setHasSavedPacket(false);
    setConfirmReset(false);
    setAutoDownloadState('downloading');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    autoDownloadTimerRef.current = setTimeout(() => {
      triggerPdfDownload(packet, true);
    }, 650);
  };

  const handleResetForm = () => {
    setSubmittedPacket(null);
    setHasSavedPacket(false);
    setConfirmReset(false);
    setAutoDownloadState('idle');
    setErrorMsg('');
    setCurrentStep(1);
    setShowRegistrationForm(true);
    setForm(INITIAL_FORM);
    loadConfig();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const committeeWaUrl = buildCommitteeWhatsappUrl(
    config?.ppdbContactWhatsapp || '085225678900',
    'Halo Panitia PPDB SMK Muhammadiyah 04 Bangsri, saya ingin bertanya tentang pendaftaran siswa baru.'
  );

  const tutorialLinks = getConfiguredTutorialLinks(config?.ppdbTutorialVideos);
  const singleTutorialLink = tutorialLinks.length === 1 ? tutorialLinks[0] : null;

  const openRegistrationForm = () => {
    setShowRegistrationForm(true);
    setTimeout(scrollToWizardTop, 40);
  };

  // ============================================================
  // VIEW 1: SUCCESS SCREEN WITH AUTO-DOWNLOAD PDF & ONE-TIME QR
  // ============================================================
  if (submittedPacket) {
    const waReminderUrl = buildWhatsappReminderUrl({
      record: submittedPacket.record,
      ppdbMeta: submittedPacket.ppdbMeta,
      feeBreakdown: submittedPacket.feeBreakdown,
    });

    return (
      <div style={{ background: '#F8FAFC', minHeight: '85vh', padding: 'clamp(2rem, 4vw, 3.5rem) 1rem 4.5rem' }}>
        <div style={{ maxWidth: '980px', margin: '0 auto' }}>
          <div
            className="ppdb-no-print"
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '16px',
              padding: 'clamp(1.5rem, 4vw, 2.5rem)',
              marginBottom: '24px',
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '24px',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={stepOverlineStyle}>Pendaftaran Berhasil Tercatat</div>
                <h1
                  style={{
                    margin: '0 0 10px',
                    fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                    fontWeight: 800,
                    color: '#0F254A',
                    letterSpacing: '-0.025em',
                    lineHeight: 1.2,
                  }}
                >
                  Selamat, {submittedPacket.record.name}
                </h1>
                <p style={{ margin: '0 0 16px', fontSize: '0.95rem', color: '#475569', lineHeight: 1.65 }}>
                  Datamu sudah masuk ke database sekolah. Bukti pendaftaran, surat penerimaan, dan rincian biaya jurusanmu sudah siap di bawah ini.
                </p>

                <div
                  style={{
                    background: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    marginBottom: '14px',
                  }}
                >
                  <div style={{ fontSize: '0.78rem', color: '#1E40AF', fontWeight: 600 }}>
                    Nomor Pendaftaran Kamu
                  </div>
                  <div
                    style={{
                      fontSize: '1.65rem',
                      fontWeight: 800,
                      color: '#0F254A',
                      fontFamily: 'monospace',
                      fontVariantNumeric: 'tabular-nums',
                      letterSpacing: '0.03em',
                      marginTop: '2px',
                    }}
                  >
                    {submittedPacket.record.regNumber}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: '0.86rem',
                    color: autoDownloadState === 'failed' ? '#B45309' : '#0F766E',
                    fontWeight: 600,
                  }}
                >
                  {autoDownloadState === 'downloading' && 'Berkas PDF resmi sedang diunduh otomatis ke perangkatmu...'}
                  {autoDownloadState === 'done' && 'Berkas PDF resmi sudah terunduh otomatis. Cek folder Unduhan (Downloads) di HP atau laptopmu.'}
                  {autoDownloadState === 'failed' && 'Unduhan otomatis diblokir browser. Tekan tombol "Unduh Berkas PDF" di bawah untuk menyimpan berkas.'}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <img
                  src={ppdbSuccessIllustration}
                  alt="Ilustrasi siswa menerima berkas pendaftaran PPDB"
                  style={{
                    width: '100%',
                    maxWidth: '300px',
                    borderRadius: '12px',
                    objectFit: 'contain',
                  }}
                />
              </div>
            </div>

            <div
              role="note"
              style={{
                marginTop: '20px',
                padding: '16px 18px',
                background: '#F0F9FF',
                border: '1px solid #BAE6FD',
                borderLeft: '4px solid #0284C7',
                borderRadius: '12px',
                fontSize: '0.88rem',
                color: '#0C4A6E',
                lineHeight: 1.6,
              }}
            >
              <strong style={{ color: '#0F254A', display: 'block', marginBottom: '8px', fontSize: '0.94rem' }}>
                2 Cara Mudah Mendapatkan Bukti Pendaftaran (Jangan Khawatir Jika Belum Punya Printer)
              </strong>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                  gap: '10px',
                  marginBottom: '10px',
                }}
              >
                <div
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E0F2FE',
                    borderRadius: '10px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ fontWeight: 800, color: '#0F254A', fontSize: '0.84rem', marginBottom: '2px' }}>
                    1. Cetak Mandiri (Print Sendiri)
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#334155' }}>
                    Unduh file PDF atau klik Cetak di bawah ini untuk dicetak sendiri di rumah / fotokopian.
                  </div>
                </div>
                <div
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E0F2FE',
                    borderRadius: '10px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ fontWeight: 800, color: '#0F254A', fontSize: '0.84rem', marginBottom: '2px' }}>
                    2. Datang Langsung ke SMK (Print Offline)
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#334155' }}>
                    Cukup datang ke Sekretariat SMK dan sebutkan <strong>Nama</strong> atau <strong>Nomor Pendaftaran ({submittedPacket.record.regNumber})</strong> — Panitia akan mencetakkan gratis &amp; membantu kelengkapan berkasmu.
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                Catatan privasi: QR barcode pada halaman ini berlaku 30 menit untuk diunduh dari perangkat lain. Jika sudah habis masa berlakunya, datamu tetap aman tersimpan di Panitia Sekolah.
              </div>
            </div>

            <div style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <button
                type="button"
                onClick={() => triggerPdfDownload(submittedPacket, false)}
                style={primaryBtnStyle}
              >
                <DownloadIcon />
                Unduh Berkas PDF
              </button>

              <button
                type="button"
                onClick={() => {
                  setHasSavedPacket(true);
                  window.print();
                }}
                style={secondaryBtnStyle}
              >
                <PrintIcon />
                Cetak Dokumen
              </button>

              <a
                href={waReminderUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setHasSavedPacket(true)}
                style={{
                  ...secondaryBtnStyle,
                  color: '#0F766E',
                  borderColor: '#99F6E4',
                  textDecoration: 'none',
                }}
              >
                <ShareNoteIcon />
                Simpan Catatan ke WhatsApp
              </a>
            </div>
          </div>

          <PpdbDocumentSheet
            record={submittedPacket.record}
            feeBreakdown={submittedPacket.feeBreakdown}
            ppdbMeta={submittedPacket.ppdbMeta}
            packetToken={submittedPacket.packetToken}
          />

          <div
            className="ppdb-no-print"
            style={{
              marginTop: '24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                style={{ ...secondaryBtnStyle, minHeight: '42px', fontSize: '0.88rem' }}
              >
                Daftarkan Siswa Lain
              </button>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  background: '#FFFFFF',
                  border: '1px solid #FDE68A',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  fontSize: '0.86rem',
                  color: '#78350F',
                }}
              >
                <span>Sudah yakin file PDF atau nomor pendaftaran tersimpan?</span>
                <button
                  type="button"
                  onClick={handleResetForm}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    background: '#1D4ED8',
                    color: '#FFFFFF',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  Ya, Buka Form Baru
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    background: '#F1F5F9',
                    color: '#475569',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  Batal
                </button>
              </div>
            )}

            {committeeWaUrl && (
              <a
                href={committeeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.88rem', color: '#1D4ED8', fontWeight: 600 }}
              >
                Ada kendala? Hubungi Panitia PPDB
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // VIEW 2: SPACIOUS 4-STEP REGISTRATION WIZARD
  // ============================================================
  const progressPercent = (currentStep / WIZARD_STEPS.length) * 100;

  return (
    <div style={{ background: '#F8FAFC', minHeight: '85vh', paddingBottom: '5rem' }}>
      {/* Clean Welcoming Hero Band (No Fee Pressure Upfront) */}
      <section
        style={{
          background: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          padding: 'clamp(1.75rem, 4vw, 3rem) 1rem',
        }}
      >
        <div
          style={{
            maxWidth: '1160px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
            gap: 'clamp(1.5rem, 4vw, 3rem)',
            alignItems: 'center',
          }}
        >
          <div style={{ textAlign: 'left' }}>
            <div style={stepOverlineStyle}>
              PPDB Tahun Ajaran {config?.ppdbYear || '2026/2027'}
            </div>
            <h1
              style={{
                margin: '0 0 10px',
                fontSize: 'clamp(1.5rem, 3.6vw, 2.45rem)',
                fontWeight: 800,
                color: '#0F254A',
                letterSpacing: '-0.025em',
                lineHeight: 1.2,
              }}
            >
              Langkah Awal Menuju Masa Depanmu di SMK Muhammadiyah 04 Bangsri
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: 'clamp(0.92rem, 1.8vw, 0.98rem)',
                color: '#475569',
                lineHeight: 1.65,
                maxWidth: '500px',
              }}
            >
              Pendaftaran sangat mudah dan dipandu langkah demi langkah. Cukup isi data dasar dalam 2 menit — tidak perlu NIK atau NISN dulu.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <img
              src={ppdbFormIllustration}
              alt="Ilustrasi siswa mengisi formulir pendaftaran online"
              className="ppdb-hero-art"
            />
          </div>
        </div>
      </section>

      {/* Main Stepped Wizard Container */}
      <div
        ref={wizardTopRef}
        style={{
          maxWidth: showRegistrationForm ? '860px' : '1160px',
          margin: 'clamp(1.75rem, 3.5vw, 2.5rem) auto 0',
          padding: '0 1rem',
          transition: 'max-width 200ms ease',
        }}
      >
        {loadingConfig ? (
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '16px',
              padding: '3.25rem 1.5rem',
              textAlign: 'center',
              color: '#64748B',
              fontSize: '0.95rem',
            }}
          >
            Menyiapkan formulir pendaftaran...
          </div>
        ) : config && config.ppdbOpen === false ? (
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '16px',
              padding: 'clamp(2rem, 4vw, 3rem)',
              textAlign: 'center',
            }}
          >
            <div style={{ ...stepOverlineStyle, color: '#B45309' }}>
              Pendaftaran Ditutup Sementara
            </div>
            <h2 style={{ ...stepHeadingStyle, textAlign: 'center' }}>
              Formulir PPDB Online Sedang Tidak Dibuka
            </h2>
            <p style={{ ...stepDescStyle, maxWidth: '500px', margin: '0 auto 24px' }}>
              {config.ppdbClosedMessage ||
                'Pendaftaran PPDB online sedang ditutup sementara. Silakan hubungi Panitia PPDB sekolah untuk informasi gelombang berikutnya.'}
            </p>
            {committeeWaUrl && (
              <a
                href={committeeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...primaryBtnStyle, textDecoration: 'none' }}
              >
                <ShareNoteIcon />
                Hubungi Panitia via WhatsApp
              </a>
            )}
          </div>
        ) : !showRegistrationForm ? (
          /* ── PRE-FORM OFFICIAL ANNOUNCEMENT, WAVES & REQUIRED DOCUMENTS ── */
          <div
            ref={announcementCardRef}
            style={{
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '18px',
              overflow: 'hidden',
              boxShadow: '0 8px 28px -12px rgba(15, 37, 74, 0.08)',
            }}
          >
            {/* Header Pengumuman Resmi */}
            <div
              style={{
                background: '#EFF6FF',
                borderBottom: '1px solid #DBEAFE',
                borderTop: '4px solid #1D4ED8',
                padding: 'clamp(1.4rem, 3.5vw, 2.2rem) clamp(1.4rem, 4vw, 2.5rem)',
              }}
            >
              <div style={stepOverlineStyle}>
                Pengumuman Resmi • SPMB / PPDB {config?.ppdbYear || '2026/2027'}
              </div>
              <h2 style={stepHeadingStyle}>
                {config?.ppdbAnnouncementTitle || 'Pengumuman & Jadwal Resmi SPMB / PPDB'}
              </h2>
              {config?.ppdbAnnouncementBody && (
                <p
                  style={{
                    ...stepDescStyle,
                    whiteSpace: 'pre-line',
                    color: '#334155',
                  }}
                >
                  {config.ppdbAnnouncementBody}
                </p>
              )}
            </div>

            <div
              style={{
                padding: 'clamp(1.5rem, 4vw, 2.5rem)',
                display: 'flex',
                flexDirection: 'column',
                gap: '28px',
              }}
            >
              {/* 0. Alur Pendaftaran Visual (4 Langkah Mudah) */}
              <div>
                <div style={announcementHeaderAccentStyle}>
                  <h3 style={announcementSectionHeadingStyle}>
                    Alur Pendaftaran <span style={{ color: '#1D4ED8' }}>PPDB</span>
                  </h3>
                  <p style={announcementSectionSubtitleStyle}>
                    Ikuti 4 langkah mudah dari daftar hingga resmi diterima.
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                    gap: '14px',
                  }}
                >
                  {PPDB_REGISTRATION_FLOW.map((item) => (
                    <div
                      key={item.step}
                      style={{
                        border: '1px solid #DBEAFE',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <div
                        style={{
                          background: '#FFFFFF',
                          borderBottom: '1px solid #EFF6FF',
                          padding: '12px 12px 8px',
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          aspectRatio: '4 / 3',
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.alt}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />
                      </div>
                      <div style={{ padding: '14px 16px', flex: 1, background: '#F8FAFF' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            color: '#1D4ED8',
                            marginBottom: '5px',
                          }}
                        >
                          <span style={{ fontFamily: 'var(--font-mono)' }}>Langkah {item.step}</span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.95rem',
                            fontWeight: 800,
                            color: '#0F254A',
                            lineHeight: 1.35,
                            marginBottom: '5px',
                          }}
                        >
                          {item.title}
                        </div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.83rem',
                            color: '#475569',
                            lineHeight: 1.55,
                          }}
                        >
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 1. Jadwal Gelombang Pendaftaran */}
              <div>
                <div style={announcementHeaderAccentStyle}>
                  <h3 style={announcementSectionHeadingStyle}>
                    Jadwal <span style={{ color: '#1D4ED8' }}>Gelombang</span>
                  </h3>
                  <p style={announcementSectionSubtitleStyle}>
                    Cek periode gelombang yang sedang dibuka sebelum mendaftar.
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                    gap: '14px',
                  }}
                >
                  {(Array.isArray(config?.ppdbWaves) && config.ppdbWaves.length > 0
                    ? config.ppdbWaves
                    : [
                        {
                          id: 'default-wave-1',
                          name: 'Gelombang 1 (Inden)',
                          dateRange: '1 Januari – 31 Maret 2026',
                          note: 'Prioritas pemilihan jurusan dan potongan biaya daftar ulang.',
                          status: 'dibuka',
                        },
                      ]
                  ).map((wave, idx) => {
                    const badge = WAVE_STATUS_BADGE[wave.status] || WAVE_STATUS_BADGE.segera;
                    const isOpenWave = wave.status === 'dibuka';
                    return (
                      <div
                        key={wave.id || idx}
                        style={{
                          border: isOpenWave ? '1.5px solid #1D4ED8' : '1px solid #E2E8F0',
                          background: isOpenWave ? '#F8FAFF' : '#FFFFFF',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '8px',
                          }}
                        >
                          <div style={{ fontWeight: 800, color: '#0F254A', fontSize: '0.94rem' }}>
                            {wave.name}
                          </div>
                          <span
                            style={{
                              flexShrink: 0,
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                            }}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.88rem',
                            fontWeight: 700,
                            color: '#1D4ED8',
                          }}
                        >
                          {wave.dateRange}
                        </div>
                        {wave.note && (
                          <div style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                            {wave.note}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Kelengkapan Berkas Verifikasi & Daftar Ulang */}
              <div>
                <div style={{ ...announcementHeaderAccentStyle, textAlign: 'left' }}>
                  <h3 style={{ ...announcementSectionHeadingStyle, textAlign: 'left' }}>
                    Syarat <span style={{ color: '#1D4ED8' }}>Berkas Fisik</span>
                  </h3>
                  <p style={{ ...announcementSectionSubtitleStyle, textAlign: 'left' }}>
                    Tanpa upload saat daftar online — bawa berkas berikut saat verifikasi ke sekolah:
                  </p>
                </div>

                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: 'clamp(1rem, 3vw, 1.4rem)',
                    background: '#F8FAFC',
                    textAlign: 'left',
                  }}
                >
                  <ol
                  style={{
                    listStyle: 'none',
                    margin: 0,
                    padding: 0,
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    textAlign: 'left',
                  }}
                >
                  {buildPpdbChecklistRows(config?.ppdbRequirements).map((item, idx, arr) => (
                    <li
                      key={item.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '11px 14px',
                        borderBottom: idx === arr.length - 1 ? 'none' : '1px solid #F1F5F9',
                        fontSize: '0.9rem',
                        color: '#1E293B',
                        lineHeight: 1.45,
                        textAlign: 'left',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          minWidth: 0,
                          textAlign: 'left',
                        }}
                      >
                        <span
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '6px',
                            background: item.optional ? '#F1F5F9' : '#EFF6FF',
                            color: item.optional ? '#64748B' : '#1D4ED8',
                            border: item.optional ? '1px solid #E2E8F0' : '1px solid #DBEAFE',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span style={{ textAlign: 'left', fontWeight: 500, color: '#0F172A' }}>
                          {item.label}
                        </span>
                      </div>
                      <span
                        style={{
                          flexShrink: 0,
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          color: item.optional ? '#64748B' : '#0F254A',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.optional ? 'Opsional' : 'Wajib'}
                      </span>
                    </li>
                  ))}
                </ol>

                {config?.ppdbVerificationNote && (
                  <div
                    style={{
                      marginTop: '14px',
                      paddingTop: '12px',
                      borderTop: '1px solid #E2E8F0',
                      fontSize: '0.84rem',
                      color: '#334155',
                      lineHeight: 1.55,
                      textAlign: 'left',
                    }}
                  >
                    <strong style={{ color: '#0F254A' }}>Alur Verifikasi: </strong>
                    {config.ppdbVerificationNote}
                  </div>
                )}
                </div>
              </div>

              {/* 3. Dua Pilihan Mudah Bukti Pendaftaran (Agar Siswa Tidak Takut Berkas Kurang) */}
              <div>
                <div style={{ ...announcementHeaderAccentStyle, textAlign: 'left' }}>
                  <h3 style={{ ...announcementSectionHeadingStyle, textAlign: 'left' }}>
                    Cetak <span style={{ color: '#1D4ED8' }}>Bukti Pendaftaran</span>
                  </h3>
                  <p style={{ ...announcementSectionSubtitleStyle, textAlign: 'left' }}>
                    Belum punya printer atau berkas kurang? Pilih cara termudah:
                  </p>
                </div>

                <div
                  style={{
                    border: '1px solid #BFDBFE',
                    borderRadius: '14px',
                    padding: 'clamp(1rem, 3vw, 1.4rem)',
                    background: '#F8FAFF',
                  }}
                >
                  <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #DBEAFE',
                      borderRadius: '10px',
                      padding: '14px 16px',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-block',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#1D4ED8',
                        background: '#EFF6FF',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        marginBottom: '8px',
                      }}
                    >
                      Cara 1 • Mandiri
                    </div>
                    <div style={{ fontWeight: 800, color: '#0F254A', fontSize: '0.94rem', marginBottom: '4px' }}>
                      Cetak Sendiri
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', lineHeight: 1.55 }}>
                      Unduh file <strong>Bukti Pendaftaran (PDF)</strong> setelah mengisi formulir, lalu cetak mandiri untuk dibawa saat daftar ulang.
                    </p>
                  </div>

                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #A7F3D0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-block',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#065F46',
                        background: '#ECFDF5',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        marginBottom: '8px',
                      }}
                    >
                      Cara 2 • Dibantu Sekolah
                    </div>
                    <div style={{ fontWeight: 800, color: '#0F254A', fontSize: '0.94rem', marginBottom: '4px' }}>
                      Cetak Gratis di Sekolah
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', lineHeight: 1.55 }}>
                      Datang langsung ke Sekretariat SMK Muhammadiyah 04 Bangsri dan sebutkan nama. Panitia siap mencetakkan gratis dan membantu berkasmu.
                    </p>
                  </div>
                </div>
                </div>
              </div>

              {/* 4. Jam Layanan Sekretariat & Kontak Panitia */}
              {(config?.ppdbServiceHours || committeeWaUrl) && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    background: '#FFFFFF',
                  }}
                >
                  {config?.ppdbServiceHours && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '0.86rem',
                        color: '#1E293B',
                        fontWeight: 600,
                      }}
                    >
                      <span style={{ color: '#1D4ED8', display: 'inline-flex', flexShrink: 0 }}>
                        <ClockPinIcon />
                      </span>
                      <span>{config.ppdbServiceHours}</span>
                    </div>
                  )}
                  {committeeWaUrl && (
                    <a
                      href={committeeWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: '#0F766E',
                        textDecoration: 'none',
                      }}
                    >
                      <ShareNoteIcon />
                      Tanya Panitia via WhatsApp
                    </a>
                  )}
                </div>
              )}

              {/* HIGHLIGHTED CTA BAND: PENDAFTARAN ISI FORM DI BAWAH PENGUMUMAN */}
              <div
                ref={bottomCtaBandRef}
                style={{
                  background: 'linear-gradient(135deg, #0F254A 0%, #1D4ED8 100%)',
                  borderRadius: '14px',
                  padding: 'clamp(1.25rem, 3.5vw, 1.75rem)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '16px',
                  boxShadow: '0 14px 30px -14px rgba(29, 78, 216, 0.55)',
                }}
              >
                <div style={{ flex: '1 1 280px' }}>
                  <div
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: '#BFDBFE',
                      marginBottom: '4px',
                    }}
                  >
                    Siap Mendaftar Sekarang?
                  </div>
                  <div
                    style={{
                      fontSize: 'clamp(1.08rem, 2.5vw, 1.28rem)',
                      fontWeight: 800,
                      color: '#FFFFFF',
                      lineHeight: 1.25,
                      marginBottom: '4px',
                    }}
                  >
                    Mulai Pendaftaran — Isi Formulir Online
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#DBEAFE', lineHeight: 1.5 }}>
                    Gratis, cepat (± 2 menit), tanpa upload berkas di awal. Berkas fisik menyusul saat verifikasi di sekolah.
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                  {singleTutorialLink ? (
                    <a
                      href={singleTutorialLink.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        minHeight: '50px',
                        padding: '0 18px',
                        borderRadius: '12px',
                        background: 'rgba(255, 255, 255, 0.12)',
                        color: '#FFFFFF',
                        border: '1.5px solid rgba(255, 255, 255, 0.4)',
                        fontSize: '0.9rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        textDecoration: 'none',
                        flexShrink: 0,
                      }}
                    >
                      <PlayCircleIcon size={18} />
                      <span>Lihat Tutorial</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowTutorialModal(true)}
                      style={{
                        minHeight: '50px',
                        padding: '0 18px',
                        borderRadius: '12px',
                        background: 'rgba(255, 255, 255, 0.12)',
                        color: '#FFFFFF',
                        border: '1.5px solid rgba(255, 255, 255, 0.4)',
                        fontSize: '0.9rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <PlayCircleIcon size={18} />
                      <span>Lihat Tutorial</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openRegistrationForm}
                    style={{
                      minHeight: '54px',
                      padding: '0 26px',
                      borderRadius: '12px',
                      background: '#FFFFFF',
                      color: '#0F254A',
                      border: '2px solid #FFFFFF',
                      fontSize: '0.96rem',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      cursor: 'pointer',
                      boxShadow: '0 6px 16px rgba(15, 23, 42, 0.22)',
                      flexShrink: 0,
                    }}
                  >
                    <span>Isi Formulir Pendaftaran</span>
                    <ArrowRightIcon />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {/* Tautan cepat kembali baca Pengumuman & Berkas tanpa menghapus isian form */}
            <div style={{ marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  setShowRegistrationForm(false);
                  setTimeout(scrollToWizardTop, 40);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: '4px 0',
                  color: '#1D4ED8',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>&larr;</span>
                <span>Lihat Kembali Pengumuman, Jadwal Gelombang &amp; Berkas</span>
              </button>
            </div>

            {/* Clean Animated Accordion Stepper (Expands active step in full on mobile) */}
            <div style={{ marginBottom: '20px' }}>
              <div className="ppdb-stepper-row" role="tablist" aria-label="Tahapan Pendaftaran PPDB">
                {WIZARD_STEPS.map((step) => {
                  const isActive = step.num === currentStep;
                  const isCompleted = step.num < currentStep;
                  const pillClasses = [
                    'ppdb-step-pill',
                    isActive ? 'is-active' : '',
                    isCompleted ? 'is-completed' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <button
                      key={step.num}
                      type="button"
                      onClick={() => handleJumpToStep(step.num)}
                      aria-current={isActive ? 'step' : undefined}
                      aria-label={`Langkah ${step.num}: ${step.shortLabel}`}
                      className={pillClasses}
                    >
                      <span className="ppdb-step-badge">
                        {isCompleted ? <CheckIcon /> : step.num}
                      </span>
                      <span className="ppdb-step-label">
                        {step.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Thin Smooth Progress Line */}
              <div
                style={{
                  height: '5px',
                  width: '100%',
                  background: '#E2E8F0',
                  borderRadius: '999px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${progressPercent}%`,
                    background: '#1D4ED8',
                    borderRadius: '999px',
                    transition: 'width 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </div>
            </div>

            {/* Main Highlighted Active Step Card */}
            <form
              onSubmit={handleSubmit}
              autoComplete="off"
              style={{
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '18px',
                overflow: 'hidden',
                boxShadow: '0 8px 28px -12px rgba(15, 37, 74, 0.08)',
              }}
            >
              {/* Hidden Honeypot Anti-Bot Field */}
              <div
                style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}
                aria-hidden="true"
              >
                <label htmlFor="ppdb-website">Website</label>
                <input
                  id="ppdb-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => updateField('website', e.target.value)}
                />
              </div>

              {/* Highlighted Step Banner Header */}
              <div
                style={{
                  background: '#EFF6FF',
                  borderBottom: '1px solid #DBEAFE',
                  padding: 'clamp(1.4rem, 3.5vw, 2rem) clamp(1.4rem, 4vw, 2.5rem)',
                }}
              >
                <h2 style={{ ...stepHeadingStyle, margin: '0 0 6px' }}>{activeStepMeta.title}</h2>
                <p style={stepDescStyle}>{activeStepMeta.description}</p>
              </div>

              {/* Spacious Step Body with Smooth Directional Slide Animation */}
              <div
                key={currentStep}
                className={stepDirection === 'prev' ? 'ppdb-step-enter-prev' : 'ppdb-step-enter-next'}
                style={{
                  padding: 'clamp(1.5rem, 4vw, 2.5rem)',
                }}
              >
                {/* Friendly Validation / Error Banner */}
                {errorMsg && (
                  <div
                    role="alert"
                    style={{
                      marginBottom: '22px',
                      padding: '14px 16px',
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      borderLeft: '4px solid #DC2626',
                      borderRadius: '10px',
                      color: '#991B1B',
                      fontSize: '0.92rem',
                      lineHeight: 1.55,
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                {/* ── STEP 1: PILIH JURUSAN & JALUR (NO FEE CLUTTER) ── */}
                {currentStep === 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                    <div>
                      <label style={fieldLabelStyle}>
                        1. Pilih Jurusan yang Kamu Inginkan *
                      </label>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                          gap: '12px',
                          marginTop: '10px',
                        }}
                      >
                        {majorsList.map((major) => {
                          const selected = form.majorChoice === major.code;
                          return (
                            <button
                              key={major.code}
                              type="button"
                              onClick={() => updateField('majorChoice', major.code)}
                              aria-pressed={selected}
                              style={{
                                textAlign: 'left',
                                padding: '18px',
                                borderRadius: '12px',
                                border: selected ? '2px solid #1D4ED8' : '1.5px solid #CBD5E1',
                                background: selected ? '#EFF6FF' : '#FFFFFF',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '8px',
                                transition: 'border-color 150ms ease, background-color 150ms ease',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span
                                  style={{
                                    fontSize: '0.82rem',
                                    fontWeight: 800,
                                    color: selected ? '#1D4ED8' : '#475569',
                                    letterSpacing: '0.06em',
                                  }}
                                >
                                  {major.code}
                                </span>
                                {selected && (
                                  <span
                                    style={{
                                      width: '24px',
                                      height: '24px',
                                      borderRadius: '999px',
                                      background: '#1D4ED8',
                                      color: '#FFFFFF',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <CheckIcon />
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#0F254A', lineHeight: 1.3 }}>
                                {major.name}
                              </div>
                              {major.description && (
                                <div style={{ fontSize: '0.84rem', color: '#475569', lineHeight: 1.5 }}>
                                  {major.description}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label style={fieldLabelStyle}>
                        2. Pilih Jalur Pendaftaran *
                      </label>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                          gap: '12px',
                          marginTop: '10px',
                        }}
                      >
                        {TRACK_OPTIONS.map((t) => {
                          const active = form.track === t.value;
                          return (
                            <button
                              key={t.value}
                              type="button"
                              onClick={() => updateField('track', t.value)}
                              aria-pressed={active}
                              style={{
                                textAlign: 'left',
                                padding: '14px 16px',
                                borderRadius: '12px',
                                border: active ? '2px solid #1D4ED8' : '1.5px solid #CBD5E1',
                                background: active ? '#EFF6FF' : '#FFFFFF',
                                cursor: 'pointer',
                              }}
                            >
                              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: active ? '#1D4ED8' : '#0F172A' }}>
                                {t.label}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px', lineHeight: 1.45 }}>
                                {t.hint}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── STEP 2: DATA DIRI CALON SISWA (+ LANJUTAN PRESTASI BILA DIPILIH) ── */}
                {currentStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    <div>
                      <label htmlFor="ppdb-name" style={fieldLabelStyle}>
                        Nama Lengkap Kamu *
                      </label>
                      <input
                        id="ppdb-name"
                        type="text"
                        required
                        autoComplete="off"
                        value={form.name}
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder="Contoh: Ahmad Fauzi Pratama"
                        style={inputBaseStyle}
                      />
                      <div style={fieldHintStyle}>
                        Tulis sesuai nama di Ijazah SMP/MTs atau Kartu Keluarga (tanpa singkatan).
                      </div>
                    </div>

                    <div>
                      <label style={fieldLabelStyle}>Jenis Kelamin *</label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        {[
                          { val: 'L', label: 'Laki-laki' },
                          { val: 'P', label: 'Perempuan' },
                        ].map((opt) => {
                          const active = form.gender === opt.val;
                          return (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => updateField('gender', opt.val)}
                              aria-pressed={active}
                              style={{
                                minHeight: '52px',
                                borderRadius: '10px',
                                border: active ? '2px solid #1D4ED8' : '1.5px solid #CBD5E1',
                                background: active ? '#EFF6FF' : '#FFFFFF',
                                color: active ? '#1D4ED8' : '#334155',
                                fontWeight: 700,
                                fontSize: '0.96rem',
                                cursor: 'pointer',
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ppdb-school" style={fieldLabelStyle}>
                        Asal Sekolah (SMP / MTs) *
                      </label>
                      <input
                        id="ppdb-school"
                        type="text"
                        required
                        autoComplete="off"
                        value={form.schoolOrigin}
                        onChange={(e) => updateField('schoolOrigin', e.target.value)}
                        placeholder="Contoh: SMP Negeri 1 Bangsri"
                        style={inputBaseStyle}
                      />
                      <div style={fieldHintStyle}>
                        Tulis nama sekolah tempatmu lulus atau sedang belajar di kelas IX.
                      </div>
                    </div>

                    {/* Data & Berkas Lanjutan Khusus Jalur Prestasi */}
                    {form.track === 'Prestasi' && (
                      <div
                        style={{
                          padding: '18px',
                          borderRadius: '14px',
                          background: '#F8FAFF',
                          border: '1px solid #BFDBFE',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '16px',
                        }}
                      >
                        <div
                          style={{
                            borderLeft: '3.5px solid #1D4ED8',
                            paddingLeft: '12px',
                          }}
                        >
                          <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0F254A', lineHeight: 1.3 }}>
                            Data &amp; Berkas Lanjutan Jalur Prestasi
                          </div>
                          <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px', lineHeight: 1.5 }}>
                            Karena kamu memilih <strong>Jalur Prestasi</strong>, isi keterangan piagam/sertifikat di bawah. Berkas fisik tetap dibawa saat verifikasi ke sekolah.
                          </div>
                        </div>

                        <div>
                          <label htmlFor="ppdb-achievement-title" style={fieldLabelStyle}>
                            Nama / Jenis Prestasi *
                          </label>
                          <input
                            id="ppdb-achievement-title"
                            type="text"
                            required
                            autoComplete="off"
                            value={form.achievementTitle}
                            onChange={(e) => updateField('achievementTitle', e.target.value)}
                            placeholder="Contoh: Juara 1 Lomba Pidato / Futsal / Sains 2025"
                            style={inputBaseStyle}
                          />
                        </div>

                        <div>
                          <label style={fieldLabelStyle}>Tingkat Prestasi *</label>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                              gap: '8px',
                            }}
                          >
                            {ACHIEVEMENT_LEVELS.map((lvl) => {
                              const active = form.achievementLevel === lvl;
                              return (
                                <button
                                  key={lvl}
                                  type="button"
                                  onClick={() => updateField('achievementLevel', lvl)}
                                  aria-pressed={active}
                                  style={{
                                    minHeight: '44px',
                                    padding: '0 10px',
                                    borderRadius: '9px',
                                    border: active ? '2px solid #1D4ED8' : '1.5px solid #CBD5E1',
                                    background: active ? '#EFF6FF' : '#FFFFFF',
                                    color: active ? '#1D4ED8' : '#334155',
                                    fontSize: '0.86rem',
                                    fontWeight: active ? 700 : 600,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {lvl}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label htmlFor="ppdb-achievement-proof" style={fieldLabelStyle}>
                            Link Foto / PDF Piagam (Opsional)
                          </label>
                          <input
                            id="ppdb-achievement-proof"
                            type="text"
                            autoComplete="off"
                            value={form.achievementProof}
                            onChange={(e) => updateField('achievementProof', e.target.value)}
                            placeholder="Boleh isi link Google Drive atau tulis: Dibawa saat verifikasi"
                            style={inputBaseStyle}
                          />
                          <div style={fieldHintStyle}>
                            Tidak wajib diunggah sekarang — fotokopi piagam/sertifikat cukup diserahkan saat datang ke sekolah.
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── STEP 3: DATA ORANG TUA / WALI, WHATSAPP & ALAMAT ── */}
                {currentStep === 3 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                        gap: '16px',
                      }}
                    >
                      <div>
                        <label htmlFor="ppdb-father-name" style={fieldLabelStyle}>
                          Nama Ayah *
                        </label>
                        <input
                          id="ppdb-father-name"
                          type="text"
                          required
                          autoComplete="off"
                          value={form.fatherName}
                          onChange={(e) => updateField('fatherName', e.target.value)}
                          placeholder="Contoh: Budi Santoso"
                          style={inputBaseStyle}
                        />
                      </div>

                      <div>
                        <label htmlFor="ppdb-mother-name" style={fieldLabelStyle}>
                          Nama Ibu *
                        </label>
                        <input
                          id="ppdb-mother-name"
                          type="text"
                          required
                          autoComplete="off"
                          value={form.motherName}
                          onChange={(e) => updateField('motherName', e.target.value)}
                          placeholder="Contoh: Siti Aminah"
                          style={inputBaseStyle}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ppdb-guardian-job" style={fieldLabelStyle}>
                        Pekerjaan Orang Tua / Wali *
                      </label>
                      <input
                        id="ppdb-guardian-job"
                        type="text"
                        required
                        autoComplete="off"
                        value={form.guardianJob}
                        onChange={(e) => updateField('guardianJob', e.target.value)}
                        placeholder="Contoh: Karyawan Swasta / Wiraswasta / Petani / PNS"
                        style={inputBaseStyle}
                      />
                    </div>

                    <div>
                      <label htmlFor="ppdb-phone-student" style={fieldLabelStyle}>
                        Nomor WhatsApp Kamu (Siswa) *
                      </label>
                      <input
                        id="ppdb-phone-student"
                        type="tel"
                        inputMode="tel"
                        required
                        autoComplete="off"
                        value={form.phoneStudent}
                        onChange={(e) => updateField('phoneStudent', e.target.value)}
                        placeholder="Contoh: 081234567890"
                        style={inputBaseStyle}
                      />
                      <div style={fieldHintStyle}>
                        Jika belum punya nomor sendiri, boleh isi nomor WhatsApp kakak atau orang tua.
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ppdb-phone-parent" style={fieldLabelStyle}>
                        Nomor WhatsApp Orang Tua / Wali *
                      </label>
                      <input
                        id="ppdb-phone-parent"
                        type="tel"
                        inputMode="tel"
                        required
                        autoComplete="off"
                        value={form.phoneParent}
                        onChange={(e) => updateField('phoneParent', e.target.value)}
                        placeholder="Contoh: 085234567890"
                        style={inputBaseStyle}
                      />
                      <div style={fieldHintStyle}>
                        Digunakan Panitia untuk memberi kabar penting seputar daftar ulang kepada orang tua.
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ppdb-address" style={fieldLabelStyle}>
                        Alamat Rumah Singkat *
                      </label>
                      <textarea
                        id="ppdb-address"
                        rows={3}
                        required
                        autoComplete="off"
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="Contoh: Desa Bangsri RT 02 / RW 04, Kec. Bangsri, Kab. Jepara"
                        style={{ ...inputBaseStyle, minHeight: '96px', resize: 'vertical' }}
                      />
                      <div style={fieldHintStyle}>
                        Cukup tuliskan nama desa, RT/RW, dan kecamatan tempat tinggalmu.
                      </div>
                    </div>
                  </div>
                )}

                {/* ── STEP 4: CEK KEMBALI & KIRIM PENDAFTARAN ── */}
                {currentStep === 4 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Clean Summary Review Blocks with Quick Edit Links */}
                    <div
                      style={{
                        border: '1px solid #E2E8F0',
                        borderRadius: '12px',
                        overflow: 'hidden',
                      }}
                    >
                      {/* Summary Row 1: Jurusan & Jalur */}
                      <div
                        style={{
                          padding: '16px 18px',
                          borderBottom: '1px solid #E2E8F0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '12px',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Program Keahlian & Jalur
                          </div>
                          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#1D4ED8', marginTop: '4px' }}>
                            {selectedMajor ? `${selectedMajor.code} — ${selectedMajor.name}` : '-'}
                          </div>
                          <div style={{ fontSize: '0.88rem', color: '#475569', marginTop: '2px' }}>
                            Jalur {form.track || '-'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleJumpToStep(1)}
                          style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1D4ED8', cursor: 'pointer', padding: '4px 8px' }}
                        >
                          Ubah
                        </button>
                      </div>

                      {/* Summary Row 2: Data Diri (+ Prestasi) */}
                      <div
                        style={{
                          padding: '16px 18px',
                          borderBottom: '1px solid #E2E8F0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '12px',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Data Diri Calon Siswa
                          </div>
                          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A', marginTop: '4px' }}>
                            {form.name}
                          </div>
                          <div style={{ fontSize: '0.88rem', color: '#475569', marginTop: '2px' }}>
                            {form.gender === 'P' ? 'Perempuan' : form.gender === 'L' ? 'Laki-laki' : '-'} · {form.schoolOrigin}
                          </div>
                          {form.track === 'Prestasi' && (
                            <div style={{ fontSize: '0.86rem', color: '#1E40AF', marginTop: '6px', lineHeight: 1.5 }}>
                              <strong>Prestasi ({form.achievementLevel}):</strong> {form.achievementTitle}
                              {form.achievementProof.trim() ? ` · Bukti: ${form.achievementProof.trim()}` : ''}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleJumpToStep(2)}
                          style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1D4ED8', cursor: 'pointer', padding: '4px 8px' }}
                        >
                          Ubah
                        </button>
                      </div>

                      {/* Summary Row 3: Orang Tua / Wali, Kontak & Alamat */}
                      <div
                        style={{
                          padding: '16px 18px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '12px',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Orang Tua / Wali, Kontak &amp; Alamat
                          </div>
                          <div style={{ fontSize: '0.92rem', color: '#0F172A', marginTop: '4px', lineHeight: 1.55 }}>
                            Ayah: <strong>{form.fatherName}</strong> · Ibu: <strong>{form.motherName}</strong>
                            <br />
                            Pekerjaan Wali: <strong>{form.guardianJob}</strong>
                          </div>
                          <div style={{ fontSize: '0.9rem', color: '#0F172A', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
                            WA Siswa: <strong>{form.phoneStudent}</strong> · WA Ortu: <strong>{form.phoneParent}</strong>
                          </div>
                          <div style={{ fontSize: '0.88rem', color: '#475569', marginTop: '3px', lineHeight: 1.5 }}>
                            {form.address}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleJumpToStep(3)}
                          style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1D4ED8', cursor: 'pointer', padding: '4px 8px' }}
                        >
                          Ubah
                        </button>
                      </div>
                    </div>

                    {/* Simple Math Verification */}
                    <div
                      style={{
                        padding: '18px',
                        borderRadius: '12px',
                        background: '#F8FAFC',
                        border: '1px solid #CBD5E1',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '10px',
                        }}
                      >
                        <label htmlFor="ppdb-challenge" style={{ ...fieldLabelStyle, marginBottom: 0 }}>
                          Verifikasi Singkat:{' '}
                          <span style={{ color: '#1D4ED8', fontVariantNumeric: 'tabular-nums' }}>
                            {config?.challenge?.question
                              ? `Berapa hasil dari ${config.challenge.question} = ?`
                              : 'Memuat soal penjumlahan...'}
                          </span>{' '}
                          *
                        </label>
                        <button
                          type="button"
                          onClick={refreshChallenge}
                          disabled={refreshingChallenge}
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            color: '#1D4ED8',
                            cursor: refreshingChallenge ? 'wait' : 'pointer',
                            opacity: refreshingChallenge ? 0.6 : 1,
                          }}
                        >
                          {refreshingChallenge ? 'Memuat...' : 'Ganti soal'}
                        </button>
                      </div>
                      <input
                        id="ppdb-challenge"
                        type="text"
                        inputMode="numeric"
                        required
                        autoComplete="off"
                        value={form.challengeAnswer}
                        onChange={(e) => updateField('challengeAnswer', e.target.value)}
                        placeholder="Ketik angka jawabanmu di sini"
                        style={{ ...inputBaseStyle, maxWidth: '260px' }}
                      />
                      <div style={fieldHintStyle}>
                        Setelah klik tombol daftar, berkas PDF resmi (bukti QR, surat penerimaan, dan rincian biaya jurusanmu) akan langsung terunduh otomatis.
                      </div>
                    </div>
                  </div>
                )}

                {/* ── WIZARD NAVIGATION FOOTER (ALWAYS SIDE-BY-SIDE ON MOBILE & DESKTOP) ── */}
                <div className={`ppdb-wizard-footer${currentStep === 1 ? ' is-single' : ''}`}>
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="ppdb-btn-back"
                      style={{ ...secondaryBtnStyle, padding: undefined }}
                    >
                      <ArrowLeftIcon />
                      <span>Kembali</span>
                    </button>
                  )}

                  {currentStep < 4 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="ppdb-btn-next"
                      style={{ ...primaryBtnStyle, padding: undefined }}
                    >
                      <span className="ppdb-label-desktop">
                        {currentStep === 1 && 'Lanjut ke Data Diri'}
                        {currentStep === 2 && 'Lanjut ke Wali & Kontak'}
                        {currentStep === 3 && 'Lanjut ke Cek Data'}
                      </span>
                      <span className="ppdb-label-mobile">Selanjutnya</span>
                      <ArrowRightIcon />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="ppdb-btn-next"
                      style={{
                        ...primaryBtnStyle,
                        padding: undefined,
                        background: submitting ? '#93C5FD' : '#1D4ED8',
                        cursor: submitting ? 'wait' : 'pointer',
                      }}
                    >
                      <span className="ppdb-label-desktop">
                        {submitting
                          ? 'Menyimpan Data & Menyiapkan Berkas PDF...'
                          : 'Daftar Sekarang & Unduh Berkas'}
                      </span>
                      <span className="ppdb-label-mobile">
                        {submitting ? 'Menyimpan...' : 'Daftar & Unduh'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </form>

            {/* Subtle Help Link Below Card */}
            <p
              style={{
                margin: '16px 0 0',
                fontSize: '0.84rem',
                color: '#64748B',
                textAlign: 'center',
                lineHeight: 1.6,
              }}
            >
              Pendaftaran formulir 100% gratis. Butuh bantuan mengisi?{' '}
              {committeeWaUrl ? (
                <a
                  href={committeeWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#1D4ED8', fontWeight: 600 }}
                >
                  Chat Panitia PPDB di WhatsApp
                </a>
              ) : (
                'Datang langsung ke Sekretariat PPDB Sekolah.'
              )}
            </p>
          </div>
        )}
      </div>

      {/* FLYING DOCK: Muncul otomatis saat scroll ke Pengumuman PPDB */}
      {!loadingConfig && !showRegistrationForm && config?.ppdbOpen !== false && showPreFormFloatingDock && (
        <div
          className="ppdb-no-print"
          role="region"
          aria-label="Aksi Cepat Pendaftaran PPDB"
          style={{
            position: 'fixed',
            bottom: 'max(16px, env(safe-area-inset-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 250,
            width: 'max-content',
            maxWidth: 'calc(100vw - 24px)',
            background: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '8px',
            boxShadow: '0 16px 38px -10px rgba(15, 37, 74, 0.28)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {singleTutorialLink ? (
            <a
              href={singleTutorialLink.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '11px',
                background: '#EFF6FF',
                color: '#1D4ED8',
                border: '1px solid #BFDBFE',
                fontSize: '0.86rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <PlayCircleIcon size={17} />
              <span>Tutorial</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setShowTutorialModal(true)}
              style={{
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '11px',
                background: '#EFF6FF',
                color: '#1D4ED8',
                border: '1px solid #BFDBFE',
                fontSize: '0.86rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <PlayCircleIcon size={17} />
              <span>Tutorial</span>
            </button>
          )}

          <button
            type="button"
            onClick={openRegistrationForm}
            style={{
              minHeight: '44px',
              padding: '0 18px',
              borderRadius: '11px',
              background: '#1D4ED8',
              color: '#FFFFFF',
              border: '1px solid #1D4ED8',
              fontSize: '0.88rem',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              boxShadow: '0 6px 16px -6px rgba(29, 78, 216, 0.7)',
              whiteSpace: 'nowrap',
            }}
          >
            <span>Isi Formulir</span>
            <ArrowRightIcon />
          </button>
        </div>
      )}

      {/* FLYING TUTORIAL PILL: Saat sedang mengisi form Step 1-4 */}
      {!loadingConfig && showRegistrationForm && config?.ppdbOpen !== false && (
        <div
          className="ppdb-no-print"
          style={{
            position: 'fixed',
            right: '16px',
            bottom: 'max(16px, env(safe-area-inset-bottom))',
            zIndex: 250,
          }}
        >
          {singleTutorialLink ? (
            <a
              href={singleTutorialLink.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                minHeight: '44px',
                padding: '0 15px',
                borderRadius: '999px',
                background: 'rgba(15, 37, 74, 0.94)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                textDecoration: 'none',
                boxShadow: '0 12px 26px -8px rgba(15, 23, 42, 0.45)',
              }}
            >
              <PlayCircleIcon size={17} />
              <span>Tutorial Video</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setShowTutorialModal(true)}
              style={{
                minHeight: '44px',
                padding: '0 15px',
                borderRadius: '999px',
                background: 'rgba(15, 37, 74, 0.94)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                cursor: 'pointer',
                boxShadow: '0 12px 26px -8px rgba(15, 23, 42, 0.45)',
              }}
            >
              <PlayCircleIcon size={17} />
              <span>Tutorial Video</span>
            </button>
          )}
        </div>
      )}

      <PpdbTutorialModal
        isOpen={showTutorialModal}
        onClose={() => setShowTutorialModal(false)}
        tutorialVideos={config?.ppdbTutorialVideos}
        contactWhatsapp={config?.ppdbContactWhatsapp}
        onStartForm={showRegistrationForm ? null : openRegistrationForm}
      />
    </div>
  );
}
