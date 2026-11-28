import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { makeAccountNumber } from '../src/ips/account-number.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  // 1) Kursna lista (simulacija – fiksni kursevi)
  const rates = [
    { currency: 'RSD', rateToRsd: '1' },
    { currency: 'EUR', rateToRsd: '117.20' },
    { currency: 'USD', rateToRsd: '108.50' },
  ];
  for (const r of rates) {
    await prisma.exchangeRate.upsert({
      where: { currency: r.currency },
      update: { rateToRsd: r.rateToRsd },
      create: r,
    });
  }

  // 2) Prodavac: parking servis i njegov račun
  const merchantAccount = await prisma.account.upsert({
    where: { accountNumber: makeAccountNumber('105', 1) },
    update: {},
    create: {
      accountNumber: makeAccountNumber('105', 1),
      ownerName: 'Parking servis d.o.o.',
      balance: '0',
    },
  });
  await prisma.acquirerMerchant.upsert({
    where: { merchantId: 'BNK-PARKING-01' },
    update: {},
    create: {
      merchantId: 'BNK-PARKING-01',
      name: 'Parking servis d.o.o.',
      accountId: merchantAccount.id,
    },
  });

  // 3) Kupci (za mobilnu aplikaciju): jedan sa parama, jedan skoro bez
  const customers = [
    { username: 'petar', fullName: 'Petar Petrović', party: 2, balance: '50000' },
    { username: 'marko', fullName: 'Marko Marković', party: 3, balance: '100' },
  ];
  const password = await bcrypt.hash('KupacLozinka123!', 12);
  for (const c of customers) {
    const customer = await prisma.bankCustomer.upsert({
      where: { username: c.username },
      update: {},
      create: { username: c.username, fullName: c.fullName, passwordHash: password },
    });
    await prisma.account.upsert({
      where: { accountNumber: makeAccountNumber('105', c.party) },
      update: {},
      create: {
        accountNumber: makeAccountNumber('105', c.party),
        ownerName: c.fullName,
        customerId: customer.id,
        balance: c.balance,
      },
    });
  }

  console.log('Seed banke gotov: kursevi, prodavac BNK-PARKING-01, kupci petar i marko');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });