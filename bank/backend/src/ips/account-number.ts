// Broj računa u Srbiji: 18 cifara = banka (3) + partija (13) + kontrolni broj (2).
// Kontrolni broj se računa po pravilu "mod 97" (ISO 7064), kao kod IBAN-a.

function controlDigits(first16: string): string {
  const remainder = (BigInt(first16) * 100n) % 97n;
  return (98n - remainder).toString().padStart(2, '0');
}

export function isValidAccountNumber(account: string): boolean {
  return (
    /^\d{18}$/.test(account) &&
    controlDigits(account.slice(0, 16)) === account.slice(16)
  );
}

// Pravi ispravan broj računa, npr. makeAccountNumber('105', 1) → 105000000000000126
export function makeAccountNumber(bank: string, party: number): string {
  const first16 = bank + party.toString().padStart(13, '0');
  return first16 + controlDigits(first16);
}