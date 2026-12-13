const API_URL = import.meta.env.VITE_API_URL || '/api';

export async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message || `Permintaan gagal (${response.status}).`);
  if (!body) throw new Error('Respons API tidak valid.');
  return body;
}
