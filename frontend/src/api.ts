export type User = {
  id: number;
  username: string;
  role: 'admin' | 'ventas' | 'produccion';
};

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-AXIS-Request': '1' },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    // Avisa a la app que la sesión ya no es válida
    if (res.status === 401) window.dispatchEvent(new Event('session-expired'));

    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? 'No se pudo conectar con el servidor');
  }

  return res.status === 204 ? (undefined as T) : res.json();
}