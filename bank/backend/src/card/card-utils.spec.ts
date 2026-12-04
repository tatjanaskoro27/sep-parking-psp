import { describe, expect, it } from 'vitest';
import { detectBrand, isExpired, luhnValid, parseExpiry } from './card-utils.js';

describe('Lunova formula', () => {
  it('prihvata ispravne brojeve', () => {
    expect(luhnValid('4111111111111111')).toBe(true);
    expect(luhnValid('5555555555554444')).toBe(true);
    expect(luhnValid('9891000000000003')).toBe(true);
  });

  it('odbija pogrešnu cifru, slova i prekratak broj', () => {
    expect(luhnValid('4111111111111112')).toBe(false);
    expect(luhnValid('4111-1111-1111-1111')).toBe(false);
    expect(luhnValid('41111')).toBe(false);
  });
});

describe('vrsta kartice', () => {
  it('prepoznaje Visa, Mastercard i DinaCard', () => {
    expect(detectBrand('4111111111111111')).toBe('VISA');
    expect(detectBrand('5555555555554444')).toBe('MASTERCARD');
    expect(detectBrand('2221000000000009')).toBe('MASTERCARD');
    expect(detectBrand('9891000000000003')).toBe('DINACARD');
    expect(detectBrand('3714496353984310')).toBe(null);
  });
});

describe('datum isteka MM/YY', () => {
  it('čita ispravan format', () => {
    expect(parseExpiry('12/29')).toEqual({ month: 12, year: 2029 });
  });

  it('odbija loš format i mesec', () => {
    expect(parseExpiry('13/29')).toBe(null);
    expect(parseExpiry('00/29')).toBe(null);
    expect(parseExpiry('1/29')).toBe(null);
    expect(parseExpiry('12/2029')).toBe(null);
  });

  it('kartica važi do kraja meseca', () => {
    const now = new Date(2026, 11, 31, 23, 0); // 31.12.2026.
    expect(isExpired({ month: 12, year: 2026 }, now)).toBe(false);
    expect(isExpired({ month: 11, year: 2026 }, now)).toBe(true);
  });
});
