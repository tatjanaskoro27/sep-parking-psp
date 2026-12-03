import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Pomoćna funkcija: "07:30" → 450 (minut u danu)
const m = (hhmm: string) => {
  const [h, min] = hhmm.split(':').map(Number);
  return h * 60 + min;
};

const WEEKDAYS = [1, 2, 3, 4, 5]; // pon–pet
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

interface ZoneSeed {
  code: string;
  name: string;
  type: 'ZONE' | 'LOCATION';
  address?: string;
  minDurationMin: number;
  maxDurationMin: number;
  durationStepMin: number;
  maxTotalDurationMin: number;
  extensionAllowed: boolean;
  maxExtensions: number;
  billingHours: { days: number[]; from: string; to: string }[];
  prices: { day: number | null; from: string; to: string; perHour: string }[];
}

const zones: ZoneSeed[] = [
  {
    code: 'NS-CRVENA',
    name: 'Crvena zona (centar)',
    type: 'ZONE',
    minDurationMin: 15,
    maxDurationMin: 60,
    durationStepMin: 15,
    maxTotalDurationMin: 120,
    extensionAllowed: true,
    maxExtensions: 1,
    billingHours: [
      { days: WEEKDAYS, from: '07:00', to: '21:00' },
      { days: [6], from: '07:00', to: '14:00' },
    ],
    prices: [
      { day: null, from: '07:00', to: '15:00', perHour: '120.00' },
      { day: null, from: '15:00', to: '21:00', perHour: '150.00' }, // popodne skuplje
    ],
  },
  {
    code: 'NS-ZUTA',
    name: 'Žuta zona',
    type: 'ZONE',
    minDurationMin: 30,
    maxDurationMin: 120,
    durationStepMin: 30,
    maxTotalDurationMin: 240,
    extensionAllowed: true,
    maxExtensions: 0,
    billingHours: [
      { days: WEEKDAYS, from: '07:00', to: '21:00' },
      { days: [6], from: '07:00', to: '14:00' },
    ],
    prices: [
      { day: null, from: '07:00', to: '21:00', perHour: '80.00' },
      { day: 6, from: '07:00', to: '14:00', perHour: '60.00' }, // subotom jeftinije
    ],
  },
  {
    code: 'NS-GARAZA-SPENS',
    name: 'Garaža Spens',
    type: 'LOCATION',
    address: 'Sutjeska 2, Novi Sad',
    minDurationMin: 60,
    maxDurationMin: 720,
    durationStepMin: 60,
    maxTotalDurationMin: 1440,
    extensionAllowed: true,
    maxExtensions: 0,
    billingHours: [{ days: ALL_DAYS, from: '00:00', to: '24:00' }], // 0–24h
    prices: [
      { day: null, from: '07:00', to: '22:00', perHour: '100.00' },
      { day: null, from: '22:00', to: '24:00', perHour: '50.00' }, // noćna tarifa
      { day: null, from: '00:00', to: '07:00', perHour: '50.00' },
    ],
  },
];

async function main() {
  for (const z of zones) {
    const data = {
      name: z.name,
      type: z.type,
      address: z.address ?? null,
      minDurationMin: z.minDurationMin,
      maxDurationMin: z.maxDurationMin,
      durationStepMin: z.durationStepMin,
      maxTotalDurationMin: z.maxTotalDurationMin,
      extensionAllowed: z.extensionAllowed,
      maxExtensions: z.maxExtensions,
    };
    const zone = await prisma.zone.upsert({
      where: { code: z.code },
      update: data,
      create: { code: z.code, ...data },
    });

    // Radno vreme i cene: obriši stare i upiši nove (seed se može pokretati više puta)
    await prisma.zoneBillingHours.deleteMany({ where: { zoneId: zone.id } });
    await prisma.priceRule.deleteMany({ where: { zoneId: zone.id } });

    await prisma.zoneBillingHours.createMany({
      data: z.billingHours.flatMap((b) =>
        b.days.map((day) => ({
          zoneId: zone.id,
          dayOfWeek: day,
          startMinute: m(b.from),
          endMinute: m(b.to),
        })),
      ),
    });
    await prisma.priceRule.createMany({
      data: z.prices.map((p) => ({
        zoneId: zone.id,
        dayOfWeek: p.day,
        startMinute: m(p.from),
        endMinute: m(p.to),
        pricePerHour: p.perHour,
      })),
    });
  }
  console.log(`Seed parkinga gotov: ${zones.length} zone/lokacije`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });