export async function api(path, { method = 'GET', body, timeout = 12000 } = {}) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    signal: AbortSignal.timeout(timeout),
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const contentType = response.headers?.get?.('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json().catch(() => ({})) : {};
  if (!response.ok) {
    const error = new Error(data.error || 'The server could not complete that request.');
    error.status = response.status;
    error.isHtml = !contentType.includes('application/json');
    throw error;
  }
  if (!contentType.includes('application/json')) {
    const error = new Error('API endpoint returned non-JSON response.');
    error.status = 404;
    error.isHtml = true;
    throw error;
  }
  return data;
}
