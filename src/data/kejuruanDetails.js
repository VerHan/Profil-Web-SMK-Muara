/* ============================================================
   kejuruanDetails.js — Data Lengkap 4 Program Keahlian
   Mencakup visi, misi, praktikum, fasilitas, materi utama,
   output lulusan, prospek karier, sertifikasi, dan mitra industri.
   Urutan tampilan dropdown: TKR, TSM, DKV, TITL.
   ============================================================ */

export const KEJURUAN_ORDER = ['tkr', 'tsm', 'dkv', 'titl'];

export const KEJURUAN_DETAILS = {
  tkr: {
    id: 'tkr',
    shortName: 'TKR',
    name: 'Teknik Kendaraan Ringan',
    category: 'Otomotif Roda 4',
    image: '/images/jurusan_tkr.jpg?v=real1',
    tagline: 'Menguasai diagnosis, perawatan, dan perbaikan kendaraan roda empat modern sesuai standar bengkel resmi.',
    overview:
      'Program Keahlian Teknik Kendaraan Ringan (TKR) membekali siswa dengan keterampilan teknis menyeluruh mulai dari mesin bensin & diesel, sistem injeksi elektronik, transmisi, sasis, hingga kelistrikan bodi dan AC mobil dengan porsi praktik dominan di bengkel.',
    visi:
      'Mencetak teknisi otomotif roda empat yang terampil, jujur, disiplin, berkarakter Islami, serta mampu bersaing di jaringan bengkel resmi nasional maupun berwirausaha mandiri.',
    misi: [
      'Menyelenggarakan praktik perawatan dan perbaikan kendaraan roda empat sesuai SOP bengkel resmi.',
      'Melatih kemampuan analisis gangguan mesin menggunakan diagnostic scanner dan alat ukur presisi.',
      'Menanamkan budaya kerja K3 (Keselamatan dan Kesehatan Kerja) serta etika pelayanan pelanggan.',
      'Menumbuhkan kemandirian technopreneur di bidang servis, perawatan, dan suku cadang otomotif.',
    ],
    praktikum: [
      {
        title: 'Engine Tune-Up & Overhaul',
        desc: 'Pembongkaran, pengukuran komponen, perakitan ulang mesin bensin/diesel, serta penyetelan sistem bahan bakar dan injeksi EFI.',
      },
      {
        title: 'Diagnosis Elektronik (Scanner OBD)',
        desc: 'Membaca kode kerusakan ECU, mengecek sensor mesin, aktuator, dan kalibrasi performa kendaraan modern.',
      },
      {
        title: 'Transmisi, Chasis & Pemindah Tenaga',
        desc: 'Perawatan kopling, transmisi manual dan otomatis, sistem kemudi, suspensi, spooring dasar, serta sistem pengereman ABS.',
      },
      {
        title: 'Kelistrikan Bodi & AC Mobil',
        desc: 'Troubleshooting sistem starter, pengisian, penerangan, pengkabelan bodi, hingga pengisian dan perawatan sistem pendingin kabin.',
      },
    ],
    fasilitas: [
      'Hydraulic Two-Post Car Lift untuk praktik kolong & chasis',
      'Unit mobil praktik sistem injeksi elektronik (EFI)',
      'Engine stand bensin & diesel untuk latihan overhaul',
      'Diagnostic scanner OBD-II & multimeter otomotif',
      'Set kunci mekanik, torque wrench & alat ukur presisi',
      'Unit simulator kelistrikan bodi dan AC kendaraan',
    ],
    kurikulum: [
      { phase: 'Kelas X', title: 'Dasar Otomotif & K3', desc: 'Pengenalan alat tangan, alat ukur presisi, gambar teknik, dan dasar mesin konvensional.' },
      { phase: 'Kelas XI', title: 'Perawatan Mesin & Sasis', desc: 'Tune-up mesin, sistem kelistrikan dasar, transmisi, kopling, rem, dan suspensi.' },
      { phase: 'Kelas XII', title: 'Diagnosis Modern & PKL', desc: 'Sistem EFI lanjutan, AC mobil, manajemen bengkel, Uji Kompetensi Keahlian (UKK), dan PKL industri.' },
    ],
    outputLulusan: [
      'Mampu melakukan perawatan berkala dan servis ringan kendaraan roda empat sesuai SOP industri.',
      'Terampil mendiagnosis kerusakan mesin dan kelistrikan menggunakan alat uji elektronik.',
      'Menguasai standar keselamatan kerja bengkel dan penyusunan estimasi pekerjaan servis.',
      'Siap mengikuti seleksi teknisi bengkel resmi, pabrik perakitan, atau membuka usaha servis mandiri.',
    ],
    prospekKarier: [
      'Teknisi / Mekanik Bengkel Resmi ATPM',
      'Diagnostic Technician & Service Advisor',
      'Operator Perakitan & Quality Control Pabrik Otomotif',
      'Teknisi AC & Kelistrikan Mobil',
      'Wirausaha Bengkel Servis & Detailing Kendaraan',
    ],
    sertifikasi: 'Uji Kompetensi Keahlian (UKK) & Sertifikasi BNSP Otomotif',
    employmentRate: '96% Siap Kerja & Wirausaha',
    mitraIndustri: ['PT Astra International Tbk', 'PT Astra Daihatsu Motor', 'Jaringan Bengkel Resmi & Umum Jepara'],
  },

  tsm: {
    id: 'tsm',
    shortName: 'TSM',
    name: 'Teknik Sepeda Motor',
    category: 'Otomotif Roda 2',
    image: '/images/jurusan_tsm.jpg?v=real1',
    tagline: 'Ahli perawatan, tune-up injeksi, kelistrikan, dan manajemen bengkel sepeda motor masa kini.',
    overview:
      'Program Keahlian Teknik Sepeda Motor (TSM) menyiapkan lulusan yang mahir menangani servis berkala, perbaikan mesin manual maupun matic, sistem bahan bakar injeksi (PGM-FI/EFI), hingga dasar pengelolaan usaha bengkel roda dua secara profesional.',
    visi:
      'Menjadi program keahlian roda dua unggulan yang menghasilkan mekanik andal, berakhlak mulia, adaptif terhadap teknologi kendaraan listrik dan injeksi, serta berjiwa wirausaha.',
    misi: [
      'Mengembangkan keterampilan servis berkala dan perbaikan berat sepeda motor standar ATPM.',
      'Mengenalkan teknologi injeksi terbaru, sistem CVT, dan dasar perawatan kelistrikan motor modern.',
      'Membekali siswa dengan etika pelayanan, kerapian area kerja (5R), dan keselamatan bengkel.',
      'Mendorong siswa membangun peluang usaha bengkel mandiri dan layanan sparepart.',
    ],
    praktikum: [
      {
        title: 'Servis Berkala & Tune-Up',
        desc: 'Pemeriksaan menyeluruh mesin, pengereman, pelumasan, rantai roda, dan penyetelan komponen sesuai jadwal servis resmi.',
      },
      {
        title: 'Sistem Injeksi Elektronik (EFI)',
        desc: 'Reset ECM/ECU, pembersihan injector, pemeriksaan fuel pump, serta pembacaan indikator kerusakan (MIL).',
      },
      {
        title: 'Mesin, Kopling & Transmisi CVT',
        desc: 'Bongkar pasang silinder dan katup, perawatan transmisi manual, kopling otomatis, dan servis CVT motor matic.',
      },
      {
        title: 'Kelistrikan & Pengisian Motor',
        desc: 'Pengujian sistem starter, pengapian, pengisian aki, lampu LED, klakson, serta instalasi aksesori kelistrikan aman.',
      },
    ],
    fasilitas: [
      'Bike lift hidrolik multi-bay standar bengkel resmi',
      'Unit sepeda motor injeksi matic & manual praktik',
      'Alat diagnostik injeksi & injector cleaner',
      'Tool cabinet lengkap per kelompok kerja siswa',
      'Area simulasi penerimaan servis & kasir bengkel',
      'Peralatan las dasar, kompresor & penguji aki',
    ],
    kurikulum: [
      { phase: 'Kelas X', title: 'Dasar Mesin & Perkakas', desc: 'K3 bengkel, penggunaan alat ukur, gambar teknik, dan perawatan dasar sepeda motor.' },
      { phase: 'Kelas XI', title: 'Mesin, Sasis & Kelistrikan', desc: 'Overhaul mesin, servis CVT, sistem rem/suspensi, dan troubleshooting kelistrikan bodi.' },
      { phase: 'Kelas XII', title: 'Teknologi Injeksi & Wirausaha', desc: 'Perawatan sistem injeksi, manajemen bengkel, persiapan UKK, dan praktik industri (PKL).' },
    ],
    outputLulusan: [
      'Mahir melakukan servis berkala, overhaul mesin, dan perbaikan sistem CVT secara sistematis.',
      'Mampu mendiagnosis gangguan sistem injeksi dan kelistrikan sepeda motor modern.',
      'Memahami tata kelola layanan pelanggan, inventaris suku cadang, dan administrasi bengkel.',
      'Siap bekerja di jaringan bengkel resmi maupun merintis bengkel sepeda motor mandiri.',
    ],
    prospekKarier: [
      'Mekanik Bengkel Resmi (Honda / Yamaha / Suzuki)',
      'Service Advisor & Front Desk Bengkel',
      'Teknisi Perakitan & QC Industri Roda Dua',
      'Spesialis Kelistrikan & Injeksi Sepeda Motor',
      'Pemilik Bengkel & Toko Suku Cadang Mandiri',
    ],
    sertifikasi: 'Uji Kompetensi Keahlian (UKK) & Uji Kompetensi Injeksi EFI',
    employmentRate: '94% Siap Kerja & Wirausaha',
    mitraIndustri: ['PT Yamaha Indonesia Motor', 'Jaringan Bengkel Resmi Honda & Yamaha', 'Bengkel Rekanan Jepara & Sekitarnya'],
  },

  dkv: {
    id: 'dkv',
    shortName: 'DKV',
    name: 'Desain Komunikasi Visual',
    category: 'Kreatif & Multimedia',
    image: '/images/jurusan_dkv.jpg?v=real1',
    tagline: 'Menggabungkan kreativitas desain grafis, fotografi, video komersial, dan branding digital berstandar agensi.',
    overview:
      'Program Keahlian Desain Komunikasi Visual (DKV) melatih siswa memproduksi karya visual yang komunikatif dan bernilai komersial—mulai dari identitas merek, desain kemasan, konten media sosial, fotografi produk, hingga produksi serta editing video kreatif.',
    visi:
      'Mencetak desainer dan kreator media visual yang inovatif, beretika Islami, peka terhadap tren industri digital, serta mampu menghasilkan karya profesional yang bermanfaat.',
    misi: [
      'Membekali siswa dengan penguasaan prinsip desain, tipografi, warna, dan komunikasi visual.',
      'Melatih praktik produksi fotografi studio, videografi, motion graphic, dan editing profesional.',
      'Membiasakan kerja berbasis proyek klien nyata (project-based learning) dan penyusunan portofolio.',
      'Mengembangkan kesiapan berkarier di industri kreatif maupun membangun agensi/freelance mandiri.',
    ],
    praktikum: [
      {
        title: 'Desain Grafis & Identitas Merek',
        desc: 'Perancangan logo, brand guideline, poster promosi, desain kemasan produk, dan materi cetak siap produksi.',
      },
      {
        title: 'Fotografi Produk & Studio',
        desc: 'Pengaturan pencahayaan studio, komposisi kamera DSLR/mirrorless, foto katalog produk, dan retouching digital.',
      },
      {
        title: 'Videografi & Editing Kreatif',
        desc: 'Penyusunan storyboard, pengambilan gambar sinematik, color grading, audio mixing, dan editing video promosi.',
      },
      {
        title: 'Konten Digital & Motion Graphic',
        desc: 'Pembuatan aset media sosial, animasi 2D sederhana, serta dasar perancangan tampilan antarmuka digital (UI/UX).',
      },
    ],
    fasilitas: [
      'Laboratorium komputer spesifikasi desain & editing',
      'Perangkat kamera DSLR/mirrorless, lensa & tripod',
      'Studio foto mini dengan lampu softbox & backdrop',
      'Peralatan produksi video, gimbal & mikrofon',
      'Akses perangkat lunak desain, foto & video standar industri',
      'Area presentasi karya dan display portofolio siswa',
    ],
    kurikulum: [
      { phase: 'Kelas X', title: 'Fondasi Seni & Desain', desc: 'Dasar-dasar DKV, sketsa manual, teori warna, tipografi, dan pengenalan perangkat lunak desain.' },
      { phase: 'Kelas XI', title: 'Produksi Visual & Media', desc: 'Desain publikasi & kemasan, fotografi studio, videografi, serta strategi konten digital.' },
      { phase: 'Kelas XII', title: 'Proyek Klien & Portofolio', desc: 'Motion graphic, manajemen proyek kreatif, sidang portofolio/UKK, dan magang di studio/agensi.' },
    ],
    outputLulusan: [
      'Memiliki portofolio karya nyata di bidang desain grafis, fotografi, dan produksi video.',
      'Mampu menerjemahkan kebutuhan klien menjadi solusi visual yang rapi, tepat sasaran, dan siap cetak/tayang.',
      'Terbiasa bekerja sesuai tenggat waktu industri serta berkolaborasi dalam tim produksi kreatif.',
      'Siap berkarier di agensi, perusahaan media, percetakan modern, atau menjadi kreator freelance.',
    ],
    prospekKarier: [
      'Graphic Designer & Brand Identity Designer',
      'Fotografer Produk & Videografer Komersial',
      'Video Editor & Motion Graphic Artist',
      'Social Media Specialist & Content Creator',
      'UI/UX Junior Designer & Freelance Creative Studio',
    ],
    sertifikasi: 'Uji Kompetensi Keahlian (UKK) DKV & Portofolio Standar Industri',
    employmentRate: '93% Siap Kerja Agensi & Freelance',
    mitraIndustri: ['Jepara Creative Digital Hub', 'Studio Fotografi & Agensi Kreatif', 'Industri Percetakan & UMKM Digital'],
  },

  titl: {
    id: 'titl',
    shortName: 'TITL',
    name: 'Teknik Instalasi Tenaga Listrik',
    category: 'Kelistrikan & Otomasi',
    image: '/images/jurusan_titl.jpg?v=real1',
    tagline: 'Menguasai instalasi listrik gedung, perakitan panel daya 3 fasa, motor industri, dan otomasi kendali PLC.',
    overview:
      'Program Keahlian Teknik Instalasi Tenaga Listrik (TITL) membekali siswa dengan kompetensi instalasi penerangan dan daya listrik aman sesuai PUIL, perakitan panel distribusi industri, pengoperasian motor listrik, serta sistem kontrol otomatis berbasis PLC.',
    visi:
      'Menghasilkan tenaga teknik ketenagalistrikan dan otomasi industri yang kompeten, mengutamakan keselamatan kerja K3, berkarakter Islami, serta siap mendukung kebutuhan industri dan BUMN.',
    misi: [
      'Melatih keterampilan pemasangan instalasi penerangan dan daya listrik gedung sesuai standar PUIL.',
      'Mengembangkan kompetensi perakitan panel kendali 1 fasa dan 3 fasa serta motor listrik industri.',
      'Membekali penguasaan sistem otomasi modern berbasis PLC dan dasar smart building.',
      'Menanamkan disiplin tinggi terhadap prosedur keselamatan kelistrikan (K3) dan ketelitian kerja.',
    ],
    praktikum: [
      {
        title: 'Instalasi Penerangan Gedung',
        desc: 'Perancangan denah listrik, pemasangan saklar, stop kontak, lampu, grounding, dan pengujian tahanan isolasi.',
      },
      {
        title: 'Panel Distribusi Daya 3 Fasa',
        desc: 'Perakitan panel hubung bagi (PHB), pemasangan MCB/MCCB/ELCB, penataan kabel rapi, dan penyeimbangan beban.',
      },
      {
        title: 'Kontrol Motor Listrik Industri',
        desc: 'Merangkai kendali Direct On Line (DOL), forward-reverse, dan star-delta menggunakan kontaktor serta relay termal.',
      },
      {
        title: 'Otomasi PLC & Smart Home',
        desc: 'Pemrograman dasar Programmable Logic Controller (PLC), sensor industri, dan instalasi saklar pintar berbasis IoT dasar.',
      },
    ],
    fasilitas: [
      'Papan latih instalasi penerangan gedung & grounding',
      'Trainer panel hubung bagi (PHB) 1 fasa & 3 fasa',
      'Unit trainer kontrol motor listrik & kontaktor industri',
      'Perangkat praktikum PLC & simulator sensor otomasi',
      'Alat ukur listrik lengkap (clamp meter, megger, multimeter)',
      'Perlengkapan APD dan standar keselamatan kerja kelistrikan',
    ],
    kurikulum: [
      { phase: 'Kelas X', title: 'Dasar Kelistrikan & K3', desc: 'Teori listrik dasar, gambar teknik kelistrikan, alat ukur, dan prosedur keselamatan kerja.' },
      { phase: 'Kelas XI', title: 'Instalasi Gedung & Panel', desc: 'Instalasi penerangan, tenaga 1/3 fasa, perakitan panel PHB, serta dasar motor listrik.' },
      { phase: 'Kelas XII', title: 'Otomasi Industri & PKL', desc: 'Kontrol motor lanjut, pemrograman PLC, perawatan peralatan listrik, UKK, dan PKL industri.' },
    ],
    outputLulusan: [
      'Mampu membaca diagram skematik dan memasang instalasi listrik gedung sesuai standar keamanan PUIL.',
      'Terampil merakit, menguji, dan merawat panel distribusi daya maupun kendali motor listrik.',
      'Menguasai logika dasar otomasi PLC untuk mendukung lini produksi manufaktur modern.',
      'Siap bekerja di sektor industri, kontraktor kelistrikan, BUMN energi, atau jasa instalasi mandiri.',
    ],
    prospekKarier: [
      'Teknisi Instalasi Listrik Gedung & Komersial',
      'Teknisi Panel & Maintenance Pabrik Manufaktur',
      'Operator / Teknisi Otomasi Industri & PLC',
      'Petugas Teknis Distribusi Kelistrikan & Energi',
      'Kontraktor & Penyedia Jasa Instalasi Listrik Mandiri',
    ],
    sertifikasi: 'Uji Kompetensi Keahlian (UKK) & Standar K3 Kelistrikan',
    employmentRate: '95% Siap Kerja Industri & BUMN',
    mitraIndustri: ['PT PLN (Persero) Rayon Bangsri', 'PT Kayu Lapis Indonesia', 'Kontraktor Elektrikal & Industri Jawa Tengah'],
  },
};

export const KEJURUAN_NAV_ITEMS = KEJURUAN_ORDER.map((id) => ({
  id,
  shortName: KEJURUAN_DETAILS[id].shortName,
  name: KEJURUAN_DETAILS[id].name,
  category: KEJURUAN_DETAILS[id].category,
  path: `/kejuruan/${id}`,
}));
