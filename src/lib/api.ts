export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(token: string | null, path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError('No internet connection. Check your network and try again.', 0);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // Keep the status message.
    }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T,>(token: string | null, path: string) => request<T>(token, path),
  post: <T,>(token: string | null, path: string, body: unknown) =>
    request<T>(token, path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T,>(token: string | null, path: string, body: unknown) =>
    request<T>(token, path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T,>(token: string | null, path: string) => request<T>(token, path, { method: 'DELETE' }),
};
