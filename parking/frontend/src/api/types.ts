// Oblik podataka koje vraća parking bekend

export interface Vehicle {
  id: string;
  plate: string;
  label: string | null;
}

export interface Zone {
  id: string;
  code: string;
  name: string;
  type: 'ZONE' | 'LOCATION';
  address: string | null;
  currency: string;
  minDurationMin: number;
  maxDurationMin: number;
  durationStepMin: number;
  priceRules: {
    dayOfWeek: number | null;
    startMinute: number;
    endMinute: number;
    pricePerHour: string;
  }[];
}

export interface Quote {
  amount: string;
  currency: string;
  endAt: string;
  billedMinutes: number;
  freeMinutes: number;
  breakdown: { pricePerHour: string; minutes: number }[];
}

export interface Session {
  id: string;
  plate: string;
  zoneId: string;
  startAt: string;
  endAt: string;
  status: 'ACTIVE' | 'EXPIRED';
}

export interface Order {
  id: string;
  status: 'PAYMENT_PENDING' | 'PAID' | 'FAILED';
  amount: string;
  currency: string;
  session: Session | null;
}