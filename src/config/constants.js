/* ============================================================
   Konstanta Aplikasi SIA SMK Muhammadiyah 04 Bangsri (Pure SIA)
   ============================================================ */

export const SCHOOL_INFO = {
  name: 'SMK Muhammadiyah 04 Bangsri',
  shortName: 'SMK MU4RA',
  description: 'Sistem Informasi Akademik & Media Resmi Sekolah',
  address: 'Wedelan, Kec. Bangsri, Kab. Jepara, Jawa Tengah 59453',
  phone: '(0291) 772-1044',
  email: 'info@smkmuh04bangsri.sch.id',
  website: 'https://smkmuh04bangsri.sch.id',
  visi: 'Menjadi SMK Unggul Berbasis Karakter Islami, Berjiwa Wirausaha, dan Berdaya Saing Global di Era Industri Modern.',
  misi: [
    'Menyelenggarakan pendidikan kejuruan berlandaskan nilai-nilai Al-Islam dan Kemuhammadiyahan.',
    'Menerapkan kurikulum berbasis industri dan teknologi terkini yang relevan dengan kebutuhan dunia kerja.',
    'Membina jiwa kewirausahaan (technopreneurship) yang mandiri, kreatif, dan inovatif.',
    'Mewujudkan iklim sekolah yang asri, disiplin, berakhlak mulia, dan berwawasan lingkungan.',
  ],
};

/* --- Navigasi Publik Website Profil --- */
export const PUBLIC_NAV_ITEMS = [
  { label: 'Beranda', path: '/' },
  { label: 'Profil', path: '/profil' },
  { label: 'Kejuruan', path: '/kejuruan' },
  { label: 'Berita', path: '/berita' },
  { label: 'Pendaftaran PPDB', path: '/ppdb' },
];

/* --- Koordinat GPS Lokasi Sekolah & Geofencing --- */
export const SCHOOL_GEOFENCE = {
  latitude: -6.5194526,   /* Koordinat resmi Dapodik SMK Muhammadiyah 04 Bangsri (Wedelan) */
  longitude: 110.7783316,
  radiusMeters: 250,      /* Radius 250 meter mencakup seluruh area gedung sekolah */
};

/* --- Definisi Role Pengguna --- */
export const USER_ROLES = {
  ADMIN: 'admin',
  GURU: 'guru',
  STAFF: 'staff',
  KEPSEK: 'kepsek',
  WALI_MURID: 'wali_murid',
};

export const ROLE_LABELS = {
  [USER_ROLES.ADMIN]: 'Administrator',
  [USER_ROLES.GURU]: 'Guru',
  [USER_ROLES.STAFF]: 'Staff Tata Usaha',
  [USER_ROLES.KEPSEK]: 'Kepala Sekolah',
  [USER_ROLES.WALI_MURID]: 'Wali Murid',
};

/* --- Role Fungsional Inti Akun Guru (Multi-Role) --- */
export const FUNCTIONAL_ROLES = {
  KEPSEK: 'kepsek',
  WAKASEK_KESISWAAN: 'wakasek_kesiswaan',
  WAKASEK_KURIKULUM: 'wakasek_kurikulum',
  GURU_PIKET: 'guru_piket',
  WALI_KELAS: 'wali_kelas',
  GURU_MAPEL: 'guru_mapel',
};

export const FUNCTIONAL_ROLE_META = {
  [FUNCTIONAL_ROLES.KEPSEK]: {
    key: FUNCTIONAL_ROLES.KEPSEK,
    label: 'Kepsek / Pengawas Kelas',
    shortLabel: 'Pengawas Kelas',
    color: '#D97706',
    bg: '#FFFBEB',
    border: '#FDE68A',
    description: 'Memantau kelas secara live (guru, mapel, jam pelajaran, dan status absen) serta mengirim info internal.',
  },
  [FUNCTIONAL_ROLES.WAKASEK_KESISWAAN]: {
    key: FUNCTIONAL_ROLES.WAKASEK_KESISWAAN,
    label: 'Wakasek / Kesiswaan',
    shortLabel: 'Kesiswaan',
    color: '#0F766E',
    bg: '#F0FDFA',
    border: '#99F6E4',
    description: 'Membuat berita kegiatan sekolah (Publik) serta menerbitkan pengumuman & edaran Internal di Client SIA.',
  },
  [FUNCTIONAL_ROLES.WAKASEK_KURIKULUM]: {
    key: FUNCTIONAL_ROLES.WAKASEK_KURIKULUM,
    label: 'Wakasek / Kurikulum',
    shortLabel: 'Kurikulum',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#BFDBFE',
    description: 'Membuat berita akademik (Publik) serta menerbitkan info jadwal, evaluasi, dan rapat Internal di Client SIA.',
  },
  [FUNCTIONAL_ROLES.GURU_PIKET]: {
    key: FUNCTIONAL_ROLES.GURU_PIKET,
    label: 'Guru Piket',
    shortLabel: 'Piket',
    color: '#0284C7',
    bg: '#F0F9FF',
    border: '#BAE6FD',
    description: 'Menginput absensi piket harian siswa (sesi pagi & sore) dan memantau keterlambatan.',
  },
  [FUNCTIONAL_ROLES.WALI_KELAS]: {
    key: FUNCTIONAL_ROLES.WALI_KELAS,
    label: 'Wali Kelas',
    shortLabel: 'Wali Kelas',
    color: '#059669',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    description: 'Memantau kondisi kehadiran siswa kelas binaan (gabungan absen piket & absen mapel). Hanya ditetapkan Admin.',
  },
  [FUNCTIONAL_ROLES.GURU_MAPEL]: {
    key: FUNCTIONAL_ROLES.GURU_MAPEL,
    label: 'Guru Mapel',
    shortLabel: 'Guru Mapel',
    color: '#4F46E5',
    bg: '#EEF2FF',
    border: '#C7D2FE',
    description: 'Menginput absensi mapel, nilai siswa, dan membagikan dokumentasi kegiatan pembelajaran ke Antrean Berita.',
  },
};

export const FUNCTIONAL_ROLE_LIST = [
  FUNCTIONAL_ROLE_META[FUNCTIONAL_ROLES.KEPSEK],
  FUNCTIONAL_ROLE_META[FUNCTIONAL_ROLES.WAKASEK_KESISWAAN],
  FUNCTIONAL_ROLE_META[FUNCTIONAL_ROLES.WAKASEK_KURIKULUM],
  FUNCTIONAL_ROLE_META[FUNCTIONAL_ROLES.GURU_PIKET],
  FUNCTIONAL_ROLE_META[FUNCTIONAL_ROLES.WALI_KELAS],
  FUNCTIONAL_ROLE_META[FUNCTIONAL_ROLES.GURU_MAPEL],
];

/* --- Menu Sidebar Dashboard — GROUPED --- */
export const DASHBOARD_NAV_ITEMS = [
  /* === MASTER DATA === */
  {
    label: 'Dashboard',
    path: '/dashboard/ringkasan',
    icon: 'layout-dashboard',
    group: 'Master Data',
    roles: [USER_ROLES.ADMIN, USER_ROLES.GURU, USER_ROLES.STAFF, USER_ROLES.KEPSEK, USER_ROLES.WALI_MURID],
  },
  {
    label: 'Tahun Ajar',
    path: '/dashboard/tahun-ajar',
    icon: 'calendar-range',
    group: 'Master Data',
    roles: [USER_ROLES.ADMIN],
  },
  {
    label: 'Mata Pelajaran',
    path: '/dashboard/mata-pelajaran',
    icon: 'book-open',
    group: 'Master Data',
    roles: [USER_ROLES.ADMIN],
  },
  {
    label: 'Manajemen Jadwal',
    path: '/dashboard/manajemen-jadwal',
    icon: 'calendar-clock',
    group: 'Akademik',
    roles: [USER_ROLES.ADMIN],
  },
  {
    label: 'Data Siswa',
    path: '/dashboard/siswa',
    icon: 'user-graduate',
    group: 'Akademik',
    roles: [USER_ROLES.ADMIN, USER_ROLES.STAFF, USER_ROLES.GURU, USER_ROLES.KEPSEK],
  },
  {
    label: 'Data Guru & Tugas',
    path: '/dashboard/guru',
    icon: 'user-tie',
    group: 'Akademik',
    roles: [USER_ROLES.ADMIN],
  },
  {
    label: 'Kelas & Wali Kelas',
    path: '/dashboard/wali-kelas',
    icon: 'school',
    group: 'Akademik',
    roles: [USER_ROLES.ADMIN, USER_ROLES.GURU, USER_ROLES.KEPSEK, USER_ROLES.STAFF],
    requiredCapability: 'canMonitorHomeroom',
  },
  {
    label: 'Lihat Jadwal Mengajar',
    path: '/dashboard/jadwal',
    icon: 'calendar-clock',
    group: 'Akademik',
    roles: [USER_ROLES.GURU, USER_ROLES.KEPSEK],
  },

  /* === MONITORING === */
  {
    label: 'Absensi Siswa',
    path: '/dashboard/absensi',
    icon: 'clipboard-check',
    group: 'Monitoring',
    roles: [USER_ROLES.ADMIN, USER_ROLES.GURU, USER_ROLES.KEPSEK, USER_ROLES.STAFF],
  },
  {
    label: 'Absensi Guru',
    path: '/dashboard/absensi-guru',
    icon: 'clipboard-list',
    group: 'Monitoring',
    roles: [USER_ROLES.ADMIN, USER_ROLES.KEPSEK],
    requiredCapability: 'canSuperviseClasses',
  },
  {
    label: 'Nilai Siswa',
    path: '/dashboard/nilai',
    icon: 'chart-bar',
    group: 'Monitoring',
    roles: [USER_ROLES.ADMIN, USER_ROLES.GURU, USER_ROLES.KEPSEK, USER_ROLES.WALI_MURID],
  },
  {
    label: 'Pengawas Kelas Live',
    path: '/dashboard/monitoring-mapel',
    icon: 'layout-dashboard',
    group: 'Monitoring',
    roles: [USER_ROLES.ADMIN, USER_ROLES.GURU, USER_ROLES.KEPSEK],
    requiredCapability: 'canSuperviseClasses',
  },
  {
    label: 'Poin Sikap',
    path: '/dashboard/poin-sikap',
    icon: 'star',
    group: 'Monitoring',
    roles: [USER_ROLES.ADMIN, USER_ROLES.GURU, USER_ROLES.KEPSEK],
  },

  /* === GURU TOOLS === */
  {
    label: 'Absen Guru (GPS)',
    path: '/dashboard/absen-guru',
    icon: 'map-pin',
    group: 'Guru',
    roles: [USER_ROLES.GURU, USER_ROLES.STAFF, USER_ROLES.KEPSEK],
  },
  {
    label: 'Input Absen Piket',
    path: '/dashboard/guru-absen-piket',
    icon: 'clipboard-list',
    group: 'Guru',
    roles: [USER_ROLES.GURU, USER_ROLES.ADMIN, USER_ROLES.STAFF, USER_ROLES.KEPSEK],
    requiredCapability: 'canInputPiket',
  },
  {
    label: 'Input Absen Mapel',
    path: '/dashboard/guru-absen-mapel',
    icon: 'book-open-check',
    group: 'Guru',
    roles: [USER_ROLES.GURU, USER_ROLES.ADMIN, USER_ROLES.KEPSEK],
    requiredCapability: 'canTeachSubjects',
  },

  /* === PUBLIKASI & PPDB === */
  {
    label: 'Manajemen Berita',
    path: '/dashboard/berita',
    icon: 'newspaper',
    group: 'Publikasi & PPDB',
    roles: [USER_ROLES.ADMIN, USER_ROLES.STAFF],
  },
  {
    label: 'Verifikasi PPDB',
    path: '/dashboard/ppdb',
    icon: 'file-check',
    group: 'Publikasi & PPDB',
    roles: [USER_ROLES.ADMIN, USER_ROLES.STAFF],
  },

  /* === SISTEM === */
  {
    label: 'Manajemen Akun',
    path: '/dashboard/akun',
    icon: 'users',
    group: 'Sistem',
    roles: [USER_ROLES.ADMIN],
  },
  {
    label: 'Pengaturan',
    path: '/dashboard/pengaturan',
    icon: 'settings',
    group: 'Sistem',
    roles: [USER_ROLES.ADMIN],
  },
];

export const ATTENDANCE_STATUS = {
  HADIR: 'hadir',
  IZIN: 'izin',
  SAKIT: 'sakit',
  ALPHA: 'alpha',
};

export const PAYMENT_STATUS = {
  LUNAS: 'lunas',
  CICILAN: 'cicilan',
  BELUM: 'belum',
};

export const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export const SUBJECT_GROUPS = [];

export const TEACHER_DUTY_TYPES = [
  { value: 'wali_kelas', label: 'Wali Kelas' },
  { value: 'piket', label: 'Piket' },
  { value: 'pembina', label: 'Pembina' },
];

export const TEACHER_ATTENDANCE_STATUS = [
  { value: 'hadir', label: 'Hadir', color: '#10B981' },
  { value: 'izin', label: 'Izin', color: '#3B82F6' },
  { value: 'sakit', label: 'Sakit', color: '#F59E0B' },
  { value: 'tugas_luar', label: 'Tugas Luar', color: '#8B5CF6' },
  { value: 'alpha', label: 'Alpha', color: '#EF4444' },
];

export const JURUSAN_LIST = [
  {
    id: 'tkr',
    shortName: 'TKR',
    name: 'Teknik Kendaraan Ringan',
    description: 'Keahlian teknik diagnosis mesin mobil, transmisi, overhaul sistem injeksi, kelistrikan bodi, dan standarisasi manajemen bengkel resmi modern.',
    image: '/images/jurusan_tkr.jpg?v=real1',
    images: [
      {
        src: '/images/jurusan_tkr.jpg?v=real1',
        alt: 'Praktik kelistrikan bodi siswa TKR SMK Muhammadiyah 04 Bangsri',
        label: 'Praktik Kelistrikan Bodi',
      },
      {
        src: '/images/jurusan_tkr_transmisi.jpg',
        alt: 'Praktik transmisi mobil siswa TKR SMK Muhammadiyah 04 Bangsri',
        label: 'Praktik Overhaul Transmisi',
      },
    ],
    badge: 'Otomotif Roda 4',
    icon: 'car',
    color: '#EF4444',
    certBadge: '🏆 Sertifikasi BNSP Otomotif',
    partnerBadge: '🚗 Rekanan Bengkel Resmi & ATPM',
    employmentRate: '96% Siap Kerja & Wirausaha',
    highlights: ['Diagnosis Mesin Mobil Injeksi', 'Overhaul Transmisi & Chasis', 'Kelistrikan Bodi & AC Mobil', 'Standarisasi Bengkel Resmi Astra/Daihatsu']
  },
  {
    id: 'tsm',
    shortName: 'TSM',
    name: 'Teknik Sepeda Motor',
    description: 'Kompetensi perawatan, tune-up, dan perbaikan mesin sepeda motor berteknologi injeksi (PGM-FI), rangka, kelistrikan, serta wirausaha bengkel mandiri.',
    image: '/images/jurusan_tsm.jpg?v=real1',
    images: [
      {
        src: '/images/jurusan_tsm.jpg?v=real1',
        alt: 'Praktik perawatan dan servis sepeda motor Yamaha Mio siswa TSM SMK Muhammadiyah 04 Bangsri',
        label: 'Praktik Servis & Tune-Up Motor',
      },
      {
        src: '/images/jurusan_tsm_injeksi.jpg',
        alt: 'Praktik trainer kelistrikan dan injeksi Mio M3 siswa TSM SMK Muhammadiyah 04 Bangsri',
        label: 'Trainer Kelistrikan & Injeksi',
      },
    ],
    badge: 'Otomotif Roda 2',
    icon: 'wrench',
    color: '#F59E0B',
    certBadge: '🏍️ Uji Kompetensi Injeksi EFI',
    partnerBadge: '🛠️ Standar Servis Honda & Yamaha',
    employmentRate: '94% Siap Kerja & Wirausaha',
    highlights: ['Perawatan Mesin Injeksi (FI)', 'Bongkar Pasang Transmisi Matic & Manual', 'Troubleshooting Kelistrikan Motor', 'Kewirausahaan Bengkel Roda Dua']
  },
  {
    id: 'titl',
    shortName: 'TITL',
    name: 'Teknik Instalasi Tenaga Listrik',
    description: 'Penguasaan instalasi penerangan gedung bertingkat, perakitan panel distribusi daya 3 fasa, motor listrik industri, dan sistem otomasi kendali PLC.',
    image: '/images/jurusan_titl.jpg?v=real1',
    images: [
      {
        src: '/images/jurusan_titl.jpg?v=real1',
        alt: 'Praktik instalasi panel box listrik siswi TITL SMK Muhammadiyah 04 Bangsri',
        label: 'Instalasi Panel & Box MCB',
      },
      {
        src: '/images/jurusan_titl_panel.jpg',
        alt: 'Praktik perakitan rangkaian kontrol relay siswa TITL SMK Muhammadiyah 04 Bangsri',
        label: 'Perakitan Panel Kontrol & Relay',
      },
    ],
    badge: 'Kelistrikan & Otomasi',
    icon: 'zap',
    color: '#0284C7',
    certBadge: '⚡ Standar Sertifikasi PLN & K3',
    partnerBadge: '🏭 Panel Otomasi & PLC Pabrik',
    employmentRate: '95% Siap Kerja Industri & BUMN',
    highlights: ['Instalasi Penerangan Gedung', 'Perakitan Panel Daya 3 Fasa', 'Kontrol Motor Listrik Industri', 'Sistem Otomasi Kendali PLC & Smart Home']
  },
  {
    id: 'dkv',
    shortName: 'DKV',
    name: 'Desain Komunikasi Visual',
    description: 'Pengembangan kreativitas desain grafis, fotografi studio, videografi komersial, animasi digital, editing, dan periklanan media digital modern.',
    image: '/images/jurusan_dkv.jpg?v=real1',
    images: [
      {
        src: '/images/jurusan_dkv.jpg?v=real1',
        alt: 'Praktik desain grafis dan sketsa siswi DKV di studio SMK Muhammadiyah 04 Bangsri',
        label: 'Studio Desain & Ilustrasi Digital',
      },
      {
        src: '/images/jurusan_dkv_liputan.jpg',
        alt: 'Praktik liputan fotografi dan live streaming siswi DKV SMK Muhammadiyah 04 Bangsri',
        label: 'Liputan, Fotografi & Broadcasting',
      },
    ],
    badge: 'Kreatif & Multimedia',
    icon: 'camera',
    color: '#8B5CF6',
    certBadge: '🎨 Standar Industri Adobe Creative',
    partnerBadge: '💼 Kerjasama Agensi & Studio Desain',
    employmentRate: '93% Siap Kerja Agensi & Freelance',
    highlights: ['Desain Grafis & Digital Branding', 'Fotografi & Videografi Studio', 'Motion Graphic & Animasi 2D/3D', 'Desain Konten Media Sosial & UI/UX']
  }
];

/* --- Taksonomi Paten Berita Publik & Info Internal SIA --- */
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

export const EDITORIAL_MAJOR_TAGS = ['Umum', 'TKR', 'TSM', 'TITL', 'DKV'];

export const EDITORIAL_VISIBILITY_META = {
  publik: {
    key: 'publik',
    label: 'Publik (Web Profil)',
    shortLabel: 'Publik',
    description: 'Tampil di Website Profil Sekolah untuk masyarakat dan orang tua (melalui tinjauan Admin Profil).',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#BFDBFE',
  },
  internal: {
    key: 'internal',
    label: 'Internal (Khusus SIA)',
    shortLabel: 'Internal SIA',
    description: 'Hanya tampil di papan info dalam aplikasi SIA (tidak pernah tampil di Website Profil publik).',
    color: '#0F766E',
    bg: '#F0FDFA',
    border: '#99F6E4',
  },
  keduanya: {
    key: 'keduanya',
    label: 'Publik & Internal',
    shortLabel: 'Publik + SIA',
    description: 'Tampil di papan info SIA sekaligus masuk antrean tayang untuk Website Profil publik.',
    color: '#6D28D9',
    bg: '#F5F3FF',
    border: '#DDD6FE',
  },
};

export const EDITORIAL_AUDIENCE_OPTIONS = [
  { value: 'semua', label: 'Semua Warga Sekolah (Guru, Staff & Wali/Siswa)' },
  { value: 'guru_staff', label: 'Khusus Guru & Staff' },
  { value: 'guru_siswa', label: 'Guru & Siswa / Wali Murid' },
];

export const EDITORIAL_STATUS_META = {
  draft: {
    key: 'draft',
    label: 'Draf',
    color: '#475569',
    bg: '#F1F5F9',
    border: '#CBD5E1',
  },
  menunggu_review: {
    key: 'menunggu_review',
    label: 'Menunggu Review',
    color: '#B45309',
    bg: '#FFFBEB',
    border: '#FDE68A',
  },
  revisi: {
    key: 'revisi',
    label: 'Perlu Revisi',
    color: '#B91C1C',
    bg: '#FEF2F2',
    border: '#FECACA',
  },
  tayang: {
    key: 'tayang',
    label: 'Sudah Tayang',
    color: '#047857',
    bg: '#ECFDF5',
    border: '#A7F3D0',
  },
  arsip: {
    key: 'arsip',
    label: 'Diarsipkan',
    color: '#64748B',
    bg: '#F8FAFC',
    border: '#E2E8F0',
  },
};

export const EDITORIAL_STARTER_TEMPLATES = [
  {
    id: 'praktik',
    label: 'Template Praktik Pelajaran',
    visibility: 'publik',
    category: 'Pembelajaran & Praktik',
    titlePlaceholder: 'Praktik [Nama Materi] Siswa Kelas [Kelas] pada Mapel [Mapel]',
    content:
      'Hari ini siswa kelas [tulis kelas] melaksanakan kegiatan pembelajaran praktik [tulis materi/topik] di [bengkel/lab/kelas].\n\nDalam sesi ini, para siswa berlatih secara langsung mulai dari tahap persiapan, proses praktik, hingga pengecekan hasil bersama guru pengampu.\n\nMelalui praktik langsung ini, siswa diharapkan semakin terampil, percaya diri, dan siap menerapkan ilmunya di dunia kerja maupun kehidupan sehari-hari.',
  },
  {
    id: 'kegiatan',
    label: 'Template Lomba / Kegiatan Siswa',
    visibility: 'publik',
    category: 'Kesiswaan & Ekskul',
    titlePlaceholder: 'Semangat Siswa SMK MU4RA dalam Kegiatan [Nama Kegiatan]',
    content:
      'SMK Muhammadiyah 04 Bangsri melaksanakan kegiatan [nama kegiatan] yang diikuti oleh [peserta/kelas/ekskul] dengan penuh antusias.\n\nKegiatan ini bertujuan melatih kekompakan, kepemimpinan, serta karakter positif siswa di luar jam pelajaran reguler.\n\nTerima kasih kepada seluruh pembina, guru, dan siswa yang telah berpartisipasi aktif menyukseskan kegiatan hari ini.',
  },
  {
    id: 'rapat_internal',
    label: 'Template Info Rapat / Edaran Internal',
    visibility: 'internal',
    category: 'Rapat & Kedinasan',
    titlePlaceholder: 'Undangan Rapat [Topik Rapat] — [Hari, Tanggal]',
    content:
      'Diberitahukan kepada Bapak/Ibu Guru dan Staff SMK Muhammadiyah 04 Bangsri bahwa akan dilaksanakan agenda [nama rapat/kegiatan]:\n\nHari / Tanggal : [tulis hari & tanggal]\nWaktu : [misal 13.00 WIB - selesai]\nTempat : [Ruang Guru / Aula]\nAgenda : [tulis pokok bahasan]\n\nMohon kehadiran Bapak/Ibu tepat waktu. Terima kasih atas perhatian dan kerja samanya.',
  },
];


