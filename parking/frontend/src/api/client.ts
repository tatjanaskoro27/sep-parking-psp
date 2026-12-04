const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api';

// Greška koju bekend vrati (npr. "Ovo vozilo je već dodato")
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Jedno mesto za sve pozive bekenda: dodaje token i čita grešku
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json();

  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message;
    throw new ApiError(response.status, message ?? 'Greška');
  }

  return data as T;
}

// Pretvara grešku u poruku za korisnika
export function errorMessage(e: unknown) {
  return e instanceof ApiError ? e.message : 'Server nije dostupan';
}