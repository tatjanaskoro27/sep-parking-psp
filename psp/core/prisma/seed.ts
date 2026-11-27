import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  // 1) Četiri načina plaćanja iz specifikacije
  const methods = [
    { code: 'CARD', name: 'Platna kartica', pluginBaseUrl: 'http://localhost:4001' },
    { code: 'QR', name: 'IPS QR kod', pluginBaseUrl: 'http://localhost:4002' },
    { code: 'PAYPAL', name: 'PayPal', pluginBaseUrl: 'http://localhost:4003' },
    { code: 'CRYPTO', name: 'Kriptovaluta', pluginBaseUrl: 'http://localhost:4004' },
  ];
  for (const m of methods) {
    await prisma.paymentMethod.upsert({
      where: { code: m.code },
      update: {},
      create: m,
    });
  }

  // 2) Prvi SUPER_ADMIN (podaci iz .env, ne iz koda)
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error('Postavi ADMIN_EMAIL i ADMIN_PASSWORD u .env');
  }
  await prisma.portalUser.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'SUPER_ADMIN',
    },
  });

  console.log('Seed gotov: 4 načina plaćanja + admin', email);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });