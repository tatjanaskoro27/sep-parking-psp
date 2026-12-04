// Provere kartice u browseru – da kupac odmah vidi grešku.
// Banka sve ovo proverava PONOVO na serveru (browseru se ne veruje).

export type CardBrand = 'VISA' | 'MASTERCARD' | 'DINACARD';

// Kartice koje banka prihvata (prikazuju se na formi)
export const ACCEPTED_BRANDS: { code: CardBrand; name: string }[] = [
  { code: 'VISA', name: 'VISA' },
  { code: 'MASTERCARD', name: 'Mastercard' },
  { code: 'DINACARD', name: 'DinaCard' },
];

// Lunova formula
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

export function detectBrand(pan: string): CardBrand | null {
  if (pan.startsWith('9891')) return 'DINACARD';
  if (pan.startsWith('4')) return 'VISA';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/.test(pan)) {
    return 'MASTERCARD';
  }
  return null;
}

// "4111111111111111" → "4111 1111 1111 1111"
export function formatPan(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

// "1229" → "12/29" (kosa crta se dodaje sama)
export function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

// Vraća poruku o grešci ili '' ako je datum u redu
export function expiryError(value: string, now = new Date()): string {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return 'Datum mora biti u formatu MM/YY';
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return 'Mesec mora biti od 01 do 12';
  if (now >= new Date(year, month, 1)) return 'Kartica je istekla';
  return '';
}