export async function api(path, { method = 'GET', body, timeout = 12000 } = {}) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    signal: AbortSignal.timeout(timeout),
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'The server could not complete that request.');
    error.status = response.status;
    throw error;
  }
  return data;
}
