// Adresa bekenda banke. Telefon NE vidi "localhost" računara,
// zato ide IP adresa računara u lokalnoj mreži (podešava se u .env).
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.0.10:3003/api';

export class ApiError extends Error {}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(`Banka nije dostupna (${API_URL})`);
  }

  const data = await response.json();
  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message;
    throw new ApiError(message ?? 'Greška');
  }
  return data as T;
}

// Oblik podataka koje vraća banka
export interface Account {
  accountNumber: string;
  currency: string;
  balance: string;
  reserved: string;
}

export interface QrCheck {
  merchantName: string;
  account: string;
  amountRsd: string;
  purpose: string | null;
}

export interface PayResult {
  status: 'SUCCESS' | 'FAILED';
  message: string;
  amountRsd: string;
  globalTransactionId: string;
}