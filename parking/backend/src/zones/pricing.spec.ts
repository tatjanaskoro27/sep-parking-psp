import { describe, expect, it } from 'vitest';
import { calculatePrice, PricingError, type ZoneRules } from './pricing.js';

// Crvena zona iz seed-a: pon–pet 7–21h, subotom 7–14h;
// 7–15h 120 din/h, 15–21h 150 din/h; 15–60 min u koracima od 15
const crvena: ZoneRules = {
  timezone: 'Europe/Belgrade',
  minDurationMin: 15,
  maxDurationMin: 60,
  durationStepMin: 15,
  billingHours: [
    ...[1, 2, 3, 4, 5].map((d) => ({ dayOfWeek: d, startMinute: 420, endMinute: 1260 })),
    { dayOfWeek: 6, startMinute: 420, endMinute: 840 },
  ],
  priceRules: [
    { dayOfWeek: null, startMinute: 420, endMinute: 900, pricePerHour: '120.00' },
    { dayOfWeek: null, startMinute: 900, endMinute: 1260, pricePerHour: '150.00' },
  ],
};

// 3.12.2026. je četvrtak; Beograd je zimi UTC+1
const belgrade = (time: string, date = '2026-12-03') =>
  new Date(`${date}T${time}:00+01:00`);

describe('obračun cene', () => {
  it('jedan sat ujutru = 120 din', () => {
    const r = calculatePrice(crvena, belgrade('10:00'), 60);
    expect(r.amount).toBe('120.00');
    expect(r.billedMinutes).toBe(60);
  });

  it('preko granice tarife: 14:30–15:30 = pola sata po 120 + pola po 150', () => {
    const r = calculatePrice(crvena, belgrade('14:30'), 60);
    expect(r.amount).toBe('135.00');
  });

  it('van radnog vremena naplate se ne plaća: 20:30–21:30 = samo 30 min', () => {
    const r = calculatePrice(crvena, belgrade('20:30'), 60);
    expect(r.amount).toBe('75.00');
    expect(r.freeMinutes).toBe(30);
  });

  it('nedeljom se ne naplaćuje → greška (nema šta da se plati)', () => {
    expect(() => calculatePrice(crvena, belgrade('10:00', '2026-12-06'), 60)).toThrow(
      PricingError,
    );
  });

  it('pravila trajanja: min, max i koraci', () => {
    expect(() => calculatePrice(crvena, belgrade('10:00'), 10)).toThrow(/Najkraće/);
    expect(() => calculatePrice(crvena, belgrade('10:00'), 90)).toThrow(/Najduže/);
    expect(() => calculatePrice(crvena, belgrade('10:00'), 20)).toThrow(/koracima/);
  });

  it('pravilo za konkretan dan ima prednost (subota jeftinije)', () => {
    const zuta: ZoneRules = {
      ...crvena,
      minDurationMin: 30,
      maxDurationMin: 120,
      durationStepMin: 30,
      priceRules: [
        { dayOfWeek: null, startMinute: 420, endMinute: 1260, pricePerHour: '80.00' },
        { dayOfWeek: 6, startMinute: 420, endMinute: 840, pricePerHour: '60.00' },
      ],
    };
    const subota = calculatePrice(zuta, belgrade('10:00', '2026-12-05'), 60);
    expect(subota.amount).toBe('60.00');
  });
});