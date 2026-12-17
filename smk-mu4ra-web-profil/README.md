# SMK Muhammadiyah 04 Bangsri — Website Profil & SPMB (Repo 1)

Proyek mandiri khusus **Website Profil Publik**, **SPMB / PPDB**, **Berita Kegiatan**, dan **Portal Control Unit** (`/portal-admin/login`).
Terpisah sepenuhnya dari database dan aplikasi SIA Akademik.

## Setup Cepat
1. Salin `.env.example` menjadi `.env` (atau isi di **Vercel Environment Variables**).
2. Jalankan:
   ```bash
   npm install
   npx prisma db push --schema=backend/prisma/schema.prisma
   npm run seed
   ```
3. Set `PORTAL_SYNC_SECRET` minimal 16 karakter acak yang **sama persis** dengan yang dipasang di Repo SIA agar API Bridge (`/api/bridge/*`) aktif.
