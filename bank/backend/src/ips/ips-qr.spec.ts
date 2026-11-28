import { describe, expect, it } from 'vitest';
import { isValidAccountNumber, makeAccountNumber } from './account-number.js';
import { buildIpsPayload, formatIpsAmount, parseIpsPayload } from './ips-qr.js';

describe('broj računa', () => {
  it('pravi račun sa ispravnim kontrolnim brojem', () => {
    const account = makeAccountNumber('105', 1);
    expect(account).toHaveLength(18);
    expect(isValidAccountNumber(account)).toBe(true);
  });

  it('odbija račun sa pogrešnim kontrolnim brojem', () => {
    const account = makeAccountNumber('105', 1);
    const wrong = account.slice(0, 16) + (account.endsWith('00') ? '01' : '00');
    expect(isValidAccountNumber(wrong)).toBe(false);
  });
});

describe('IPS QR', () => {
  const account = makeAccountNumber('105', 42);

  it('formatira iznos sa zarezom', () => {
    expect(formatIpsAmount('1234.5')).toBe('RSD1234,50');
  });

  it('generisan sadržaj prolazi validaciju', () => {
    const payload = buildIpsPayload({
      account,
      name: 'Parking servis',
      amountRsd: '250.00',
      purpose: 'Parking',
      reference: '00123456',
    });
    expect(payload).toBe(
      `K:PR|V:01|C:1|R:${account}|N:Parking servis|I:RSD250,00|SF:221|S:Parking|RO:00123456`,
    );

    const result = parseIpsPayload(payload);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.amountRsd).toBe('250.00');
  });

  it('odbija pogrešan iznos i redosled polja', () => {
    const result = parseIpsPayload(`V:01|K:PR|C:1|R:${account}|N:X|I:250.00`);
    expect(result.ok).toBe(false);
  });

  it('odbija pogrešan račun', () => {
    const result = parseIpsPayload(
      'K:PR|V:01|C:1|R:123456789012345678|N:X|I:RSD1,00',
    );
    expect(result.ok).toBe(false);
  });
});