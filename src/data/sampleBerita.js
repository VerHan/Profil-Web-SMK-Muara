/* ============================================================
   sampleBerita.js — 2 Contoh Artikel Berita Publik SMK MU4RA
   Digunakan sebagai pratinjau awal apabila koleksi Firestore
   `berita` masih kosong, dan dapat disimpan langsung ke database
   melalui 1-klik tombol di Portal Control Unit (SIA).
   ============================================================ */

export const SAMPLE_BERITA = [
  {
    id: 'sample-tkr-diagnostik-efi',
    title: 'Siswa TKR Laksanakan Uji Praktik Diagnostik Mesin Berbasis Scanner Digital',
    excerpt:
      'Kelas XII Teknik Kendaraan Ringan menjalani simulasi pemeriksaan sistem injeksi dan pembacaan data sensor mesin menggunakan OBD scanner digital langsung bersama guru pembimbing.',
    content: [
      'Peserta didik kelas XII program keahlian Teknik Kendaraan Ringan (TKR) SMK Muhammadiyah 04 Bangsri melaksanakan sesi uji praktik diagnostik mesin berbasis komputer di bengkel utama sekolah.',
      'Pada kegiatan ini, siswa dibagi dalam kelompok kecil untuk memeriksa kondisi kendaraan secara sistematis mulai dari pembacaan kode gangguan (DTC) menggunakan scanner OBD digital, analisis grafik sensor secara real-time, hingga pengecekan komponen mekanis di ruang mesin.',
      'Pendekatan praktik berbasis standar bengkel resmi ini dirancang agar setiap lulusan terbiasa bekerja rapi, teliti mengikuti prosedur keselamatan kerja (K3), serta percaya diri ketika memasuki dunia kerja industri otomotif maupun membuka usaha servis mandiri.',
    ].join('\n\n'),
    category: 'Pembelajaran & Praktik',
    visibility: 'publik',
    audience: 'semua',
    majorTag: 'TKR',
    status: 'tayang',
    pinned: true,
    author: 'Tim Redaksi Sekolah',
    authorRoleLabel: 'Humas & Portal MU4RA',
    date: '2026-12-18',
    image: '/images/berita_uji_kompetensi_tkr.jpg',
    gallery: [
      {
        url: '/images/berita_uji_kompetensi_tkr.jpg',
        caption: 'Siswa TKR membaca grafik sensor mesin melalui scanner digital didampingi instruktur bengkel.',
      },
    ],
    isPublished: true,
    isSamplePreview: true,
  },
  {
    id: 'sample-dkv-studio-kreatif',
    title: 'Studio DKV Buka Sesi Kolaborasi Desain & Produksi Konten Visual untuk UMKM',
    excerpt:
      'Siswa Desain Komunikasi Visual memadukan olah tata letak grafis dan fotografi studio guna menghasilkan materi promosi siap pakai bagi pelaku usaha lokal di sekitar Bangsri.',
    content: [
      'Program keahlian Desain Komunikasi Visual (DKV) SMK Muhammadiyah 04 Bangsri menggelar sesi kolaborasi kreatif di laboratorium studio multimedia dengan fokus pembuatan materi promosi visual untuk UMKM lokal.',
      'Melalui kegiatan berbasis proyek nyata ini, siswa berlatih menyusun komposisi poster, katalog digital, dan identitas visual menggunakan perangkat kerja desain modern sekaligus mengatur pencahayaan softbox dan kamera studio untuk foto produk.',
      'Hasil karya dikurasi langsung oleh guru produktif sebelum diserahkan kepada mitra usaha. Pengalaman menyelesaikan kebutuhan klien sejak bangku sekolah menjadi bekal portofolio yang kuat bagi siswa yang ingin berkarier di agensi kreatif maupun berwirausaha mandiri.',
    ].join('\n\n'),
    category: 'Kesiswaan & Ekskul',
    visibility: 'publik',
    audience: 'semua',
    majorTag: 'DKV',
    status: 'tayang',
    pinned: false,
    author: 'Tim Redaksi Sekolah',
    authorRoleLabel: 'Humas & Portal MU4RA',
    date: '2026-12-12',
    image: '/images/berita_studio_dkv_kreatif.jpg',
    gallery: [
      {
        url: '/images/berita_studio_dkv_kreatif.jpg',
        caption: 'Kolaborasi siswa DKV menyusun layout desain grafis dan persiapan pengambilan gambar di studio.',
      },
    ],
    isPublished: true,
    isSamplePreview: true,
  },
];

export function findSampleBeritaById(id) {
  if (!id) return null;
  return SAMPLE_BERITA.find((item) => item.id === id) || null;
}
