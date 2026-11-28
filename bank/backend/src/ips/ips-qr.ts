import { isValidAccountNumber } from './account-number.js';

// IPS QR kod po standardu Narodne banke Srbije.
// Sadržaj je niz polja "OZNAKA:vrednost" razdvojenih znakom "|", npr:
// K:PR|V:01|C:1|R:105000000000000126|N:Parking servis|I:RSD250,00|SF:221|S:Parking|RO:00123456

export interface IpsData {
  account: string; // R – račun primaoca (18 cifara)
  name: string; // N – naziv primaoca (max 70)
  amountRsd: string; // I – iznos u RSD, npr. "250.00"
  paymentCode?: string; // SF – šifra plaćanja (3 cifre)
  purpose?: string; // S – svrha plaćanja (max 35)
  reference?: string; // RO – model + poziv na broj
}

// "1234.5" → "RSD1234,50"  (NBS traži zarez i bez razdvajanja hiljada)
export function formatIpsAmount(amountRsd: string): string {
  return 'RSD' + Number(amountRsd).toFixed(2).replace('.', ',');
}

// Znak "|" je separator, pa ne sme da se pojavi u tekstu
function clean(text: string, max: number): string {
  return text.replace(/\|/g, ' ').trim().slice(0, max);
}

export function buildIpsPayload(data: IpsData): string {
  const fields = [
    'K:PR', // vrsta: zahtev za plaćanje (prodajno mesto prikazuje kod)
    'V:01', // verzija
    'C:1', // kodna strana UTF-8
    `R:${data.account}`,
    `N:${clean(data.name, 70)}`,
    `I:${formatIpsAmount(data.amountRsd)}`,
    `SF:${data.paymentCode ?? '221'}`, // 221 = promet robe i usluga
  ];
  if (data.purpose) fields.push(`S:${clean(data.purpose, 35)}`);
  if (data.reference) fields.push(`RO:${clean(data.reference, 25)}`);
  return fields.join('|');
}

export type IpsParseResult =
  | { ok: true; data: IpsData }
  | { ok: false; errors: string[] };

// Validator: proverava da li je QR sadržaj ispravan po pravilima NBS
export function parseIpsPayload(payload: string): IpsParseResult {
  const errors: string[] = [];
  const tags = new Map<string, string>();
  const order: string[] = [];

  for (const part of payload.split('|')) {
    const separator = part.indexOf(':');
    if (separator < 1) {
      errors.push(`Neispravno polje "${part}"`);
      continue;
    }
    const tag = part.slice(0, separator);
    if (tags.has(tag)) errors.push(`Polje ${tag} se ponavlja`);
    tags.set(tag, part.slice(separator + 1));
    order.push(tag);
  }

  // Obavezna polja moraju biti prva i ovim redom
  const required = ['K', 'V', 'C', 'R', 'N', 'I'];
  if (required.some((tag, i) => order[i] !== tag)) {
    errors.push('Obavezna polja moraju biti redom: K, V, C, R, N, I');
  }

  const allowed = new Set([...required, 'SF', 'S', 'RO']);
  for (const tag of order) {
    if (!allowed.has(tag)) errors.push(`Nepoznato polje ${tag}`);
  }

  if (tags.get('K') !== 'PR') errors.push('K mora biti PR');
  if (tags.get('V') !== '01') errors.push('V mora biti 01');
  if (tags.get('C') !== '1') errors.push('C mora biti 1');

  const account = tags.get('R') ?? '';
  if (!isValidAccountNumber(account)) {
    errors.push('R: neispravan broj računa (18 cifara + kontrolni broj)');
  }

  const name = tags.get('N') ?? '';
  if (name.length < 1 || name.length > 70) {
    errors.push('N: naziv primaoca mora imati 1–70 karaktera');
  }

  const amount = tags.get('I') ?? '';
  const amountMatch = /^RSD(\d{1,15}),(\d{2})$/.exec(amount);
  if (!amountMatch || Number(`${amountMatch[1]}.${amountMatch[2]}`) <= 0) {
    errors.push('I: iznos mora biti u obliku RSD1234,56 i veći od nule');
  }

  const code = tags.get('SF');
  if (code !== undefined && !/^[12]\d{2}$/.test(code)) {
    errors.push('SF: šifra plaćanja mora imati 3 cifre i počinjati sa 1 ili 2');
  }
  const purpose = tags.get('S');
  if (purpose !== undefined && purpose.length > 35) {
    errors.push('S: svrha plaćanja može imati najviše 35 karaktera');
  }
  const reference = tags.get('RO');
  if (reference !== undefined && !/^\d{2}[\d-]{0,23}$/.test(reference)) {
    errors.push('RO: model (2 cifre) + poziv na broj, najviše 25 znakova');
  }

  if (errors.length > 0 || !amountMatch) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    data: {
      account,
      name,
      amountRsd: `${amountMatch[1]}.${amountMatch[2]}`,
      paymentCode: code,
      purpose,
      reference,
    },
  };
}