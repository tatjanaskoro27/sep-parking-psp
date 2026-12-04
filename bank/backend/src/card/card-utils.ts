import { createHmac, timingSafeEqual } from 'node:crypto';

// Pomoćne funkcije za platne kartice (bez baze – lako se testiraju)

// Lunova formula: od poslednje cifre ka prvoj, svaku drugu cifru udvostruči
// (ako pređe 9, oduzmi 9), saberi sve – zbir mora biti deljiv sa 10.
export function luhnValid(pan: string): boolean {
  if (!/^\d{12,19}$/.test(pan)) return false;
  let sum = 0;
  for (let i = 0; i < pan.length; i++) {
    let digit = Number(pan[pan.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export type CardBrand = 'VISA' | 'MASTERCARD' | 'DINACARD';

// Vrsta kartice po prvim ciframa (BIN)
export function detectBrand(pan: string): CardBrand | null {
  if (pan.startsWith('9891')) return 'DINACARD';
  if (pan.startsWith('4')) return 'VISA';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/.test(pan)) {
    return 'MASTERCARD';
  }
  return null;
}

// "MM/YY" → { month, year } ili null ako format nije dobar
export function parseExpiry(value: string): { month: number; year: number } | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return null;
  const month = Number(match[1]);
  if (month < 1 || month > 12) return null;
  return { month, year: 2000 + Number(match[2]) };
}

// Kartica važi do kraja navedenog meseca
export function isExpired(expiry: { month: number; year: number }, now = new Date()) {
  const firstDayAfter = new Date(expiry.year, expiry.month, 1); // mesec posle isteka
  return now >= firstDayAfter;
}

// PAN i CVV nikad ne čuvamo u čitljivom obliku (PCI DSS).
// HMAC = "otisak" sa tajnim ključem: isti ulaz → isti otisak, ali nazad ne može.
export function cardHmac(value: string): string {
  const key = process.env.CARD_HMAC_KEY;
  if (!key) {
    throw new Error('CARD_HMAC_KEY nije podešen u .env');
  }
  return createHmac('sha256', key).update(value).digest('hex');
}

// Poređenje otisaka bez curenja informacije kroz vreme poređenja
export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
