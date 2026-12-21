import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../server/authUtils.js';

dotenv.config();
const prisma = new PrismaClient();

async function main() {
  const adminPassword = String(process.env.SEED_PORTAL_ADMIN_PASSWORD || '').trim();
  const staffPassword = String(process.env.SEED_PORTAL_STAFF_PASSWORD || '').trim();
  const weakDefaults = new Set(['admin123', 'staff123', 'password', 'password123', '12345678', '123456789012']);

  if (
    adminPassword.length < 12 ||
    staffPassword.length < 12 ||
    weakDefaults.has(adminPassword.toLowerCase()) ||
    weakDefaults.has(staffPassword.toLowerCase())
  ) {
    throw new Error(
      'SEED_PORTAL_ADMIN_PASSWORD dan SEED_PORTAL_STAFF_PASSWORD wajib diset dengan minimal 12 karakter yang kuat sebelum menjalankan seed.'
    );
  }

  const adminUsers = [
    {
      username: 'admin',
      password: hashPassword(adminPassword),
      name: 'Admin Web Profil',
      role: 'admin',
      roles: [],
      isActive: true,
    },
    {
      username: 'staff1',
      password: hashPassword(staffPassword),
      name: 'Staff Humas & SPMB',
      role: 'staff',
      roles: [],
      isActive: true,
    },
  ];

  for (const user of adminUsers) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: {},
      create: user,
    });
  }

  console.log('Seed Web Profil selesai (akun admin & staff1 siap digunakan).');
}

main()
  .catch((err) => {
    console.error('Seed Web Profil error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
