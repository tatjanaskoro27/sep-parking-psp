export interface BillingHours {
  dayOfWeek: number; // 1 = ponedeljak ... 7 = nedelja
  startMinute: number; // uključujući
  endMinute: number; // ne uključujući
}

export interface PriceRuleInput {
  dayOfWeek: number | null; // null = svaki dan
  startMinute: number;
  endMinute: number;
  pricePerHour: string; // npr. "120.00"
}

export interface ZoneRules {
  timezone: string;
  minDurationMin: number;
  maxDurationMin: number;
  durationStepMin: number;
  billingHours: BillingHours[];
  priceRules: PriceRuleInput[];
}

export interface PriceBreakdownItem {
  pricePerHour: string;
  minutes: number;
}

export interface PriceResult {
  amount: string; // ukupno, npr. "150.00"
  billedMinutes: number; // minuti koji se naplaćuju
  freeMinutes: number; // minuti van radnog vremena naplate
  breakdown: PriceBreakdownItem[];
}

export class PricingError extends Error {}

// "120.00" → 12000 para
function toCents(price: string): number {
  const [whole, fraction = ''] = price.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
}

// 15050 para → "150.50"
function fromCents(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

// Lokalni dan i minut u danu za zadatu vremensku zonu (npr. Europe/Belgrade)
export function localTime(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return {
    dayOfWeek: days.indexOf(get('weekday')) + 1,
    minuteOfDay: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

// Pravila trajanja iz specifikacije: min, max i dozvoljeni intervali
export function validateDuration(zone: ZoneRules, durationMin: number) {
  if (durationMin < zone.minDurationMin) {
    throw new PricingError(`Najkraće trajanje je ${zone.minDurationMin} min`);
  }
  if (durationMin > zone.maxDurationMin) {
    throw new PricingError(`Najduže trajanje je ${zone.maxDurationMin} min`);
  }
  if (durationMin % zone.durationStepMin !== 0) {
    throw new PricingError(
      `Trajanje mora biti u koracima od ${zone.durationStepMin} min`,
    );
  }
}

export function calculatePrice(
  zone: ZoneRules,
  start: Date,
  durationMin: number,
): PriceResult {
  validateDuration(zone, durationMin);

  // cena po satu (u parama) → koliko minuta po toj ceni
  const minutesByPrice = new Map<number, number>();
  let freeMinutes = 0;

  for (let i = 0; i < durationMin; i++) {
    const moment = new Date(start.getTime() + i * 60_000);
    const { dayOfWeek, minuteOfDay } = localTime(moment, zone.timezone);

    const billed = zone.billingHours.some(
      (b) =>
        b.dayOfWeek === dayOfWeek &&
        minuteOfDay >= b.startMinute &&
        minuteOfDay < b.endMinute,
    );
    if (!billed) {
      freeMinutes++;
      continue;
    }

    // Pravilo za konkretan dan ima prednost nad pravilom "svaki dan"
    const matching = zone.priceRules.filter(
      (r) =>
        (r.dayOfWeek === null || r.dayOfWeek === dayOfWeek) &&
        minuteOfDay >= r.startMinute &&
        minuteOfDay < r.endMinute,
    );
    const rule =
      matching.find((r) => r.dayOfWeek === dayOfWeek) ?? matching[0];
    if (!rule) {
      throw new PricingError('Cenovnik ne pokriva izabrano vreme');
    }

    const cents = toCents(rule.pricePerHour);
    minutesByPrice.set(cents, (minutesByPrice.get(cents) ?? 0) + 1);
  }

  const billedMinutes = durationMin - freeMinutes;
  if (billedMinutes === 0) {
    throw new PricingError(
      'U izabranom periodu se parking ne naplaćuje – nije potrebno plaćati',
    );
  }

  // Ukupno = Σ (minuti × cena po satu) / 60, zaokruženo na celu paru
  let total = 0;
  const breakdown: PriceBreakdownItem[] = [];
  for (const [cents, minutes] of minutesByPrice) {
    total += cents * minutes;
    breakdown.push({ pricePerHour: fromCents(cents), minutes });
  }

  return {
    amount: fromCents(Math.round(total / 60)),
    billedMinutes,
    freeMinutes,
    breakdown,
  };
}