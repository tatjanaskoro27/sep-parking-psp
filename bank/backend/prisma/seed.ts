import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { cardHmac, detectBrand } from '../src/card/card-utils.js';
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

  // 3) Kupci (za mobilnu aplikaciju i plaćanje karticom):
  //    Petar ima dosta para, Marko skoro ništa (za test "nedovoljno sredstava")
  const customers = [
    {
      username: 'petar',
      fullName: 'Petar Petrović',
      party: 2,
      balance: '50000',
      cards: [
        { pan: '4111111111111111', month: 12, year: 2029, cvv: '123' }, // Visa
        { pan: '9891000000000003', month: 8, year: 2030, cvv: '321' }, // DinaCard
        { pan: '4012888888881881', month: 1, year: 2025, cvv: '999' }, // Visa – ISTEKLA
      ],
    },
    {
      username: 'marko',
      fullName: 'Marko Marković',
      party: 3,
      balance: '100',
      cards: [
        { pan: '5555555555554444', month: 6, year: 2028, cvv: '456' }, // Mastercard
      ],
    },
  ];
  const password = await bcrypt.hash('KupacLozinka123!', 12);
  for (const c of customers) {
    const customer = await prisma.bankCustomer.upsert({
      where: { username: c.username },
      update: {},
      create: { username: c.username, fullName: c.fullName, passwordHash: password },
    });
    const account = await prisma.account.upsert({
      where: { accountNumber: makeAccountNumber('105', c.party) },
      update: {},
      create: {
        accountNumber: makeAccountNumber('105', c.party),
        ownerName: c.fullName,
        customerId: customer.id,
        balance: c.balance,
      },
    });

    // Kartice: u bazu idu samo otisci (HMAC) i poslednje 4 cifre
    for (const card of c.cards) {
      await prisma.card.upsert({
        where: { panHash: cardHmac(card.pan) },
        update: {},
        create: {
          accountId: account.id,
          panHash: cardHmac(card.pan),
          last4: card.pan.slice(-4),
          brand: detectBrand(card.pan) ?? 'VISA',
          holderName: c.fullName,
          expiryMonth: card.month,
          expiryYear: card.year,
          cvvHash: cardHmac(`${card.pan}:${card.cvv}`),
        },
      });
    }
  }

  console.log('Seed banke gotov: kursevi, prodavac BNK-PARKING-01, kupci petar i marko, kartice');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });