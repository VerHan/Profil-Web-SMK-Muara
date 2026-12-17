import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { createPortalApiApp } from '../server/modules/portalBackend.js';

dotenv.config();

let prisma = null;
if (process.env.DATABASE_URL) {
  try {
    if (!globalThis.__portalPrisma) {
      globalThis.__portalPrisma = new PrismaClient();
    }
    prisma = globalThis.__portalPrisma;
  } catch (err) {
    console.warn('[Web Profil] PrismaClient unavailable — using in-memory store:', err.message);
    prisma = null;
  }
} else {
  console.warn('[Web Profil] DATABASE_URL not set — using in-memory store');
}

const app = createPortalApiApp({ prisma });
export default app;
