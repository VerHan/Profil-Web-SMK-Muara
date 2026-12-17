import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../server/authUtils.js';

dotenv.config();
const prisma = new PrismaClient();

async function main() {
  const adminUsers = [
    {
      username: 'admin',
      password: hashPassword(process.env.SEED_PORTAL_ADMIN_PASSWORD || 'admin123'),
      name: 'Admin Web Profil',
      role: 'admin',
      roles: [],
      isActive: true,
    },
    {
      username: 'staff1',
      password: hashPassword(process.env.SEED_PORTAL_STAFF_PASSWORD || 'staff123'),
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
