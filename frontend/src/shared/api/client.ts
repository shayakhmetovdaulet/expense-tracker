const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`API request failed with status ${status}`);
  }
}

/** Тонкая обёртка над fetch для запросов к backend (NestJS). */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  // new Headers(): init.headers может быть объектом, массивом пар или Headers —
  // спред `...init.headers` молча теряет содержимое Headers.
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (!response.ok) {
    throw new ApiError(response.status, await response.text());
  }

  // 204 No Content (например, DELETE) — тела нет, json() бы упал.
  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}
