/* ============================================================
   KejuruanPage — Profil Program Keahlian SMK Muhammadiyah 04 Bangsri
   ============================================================ */

import ProgramKeahlianSection from '../../components/public/ProgramKeahlianSection';

export default function KejuruanPage() {
  return (
    <div style={{ background: '#F8FAFC', minHeight: '100vh' }}>
      <ProgramKeahlianSection
        titlePrefix="Program Keahlian"
        titleAccent="SMK Muhammadiyah 04 Bangsri"
        subtitle="Pilih jurusan vokasi unggulan yang membekali siswa dengan praktik industri nyata, sertifikasi nasional, dan kesiapan kerja langsung."
      />
    </div>
  );
}
