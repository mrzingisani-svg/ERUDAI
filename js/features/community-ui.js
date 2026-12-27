export function dateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-ZA', {
    timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export function dateOnly(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-ZA', {
    timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'long', year: 'numeric'
  });
}

export function errorText(error) {
  if (error?.status) return error.message;
  return 'Could not reach the MANCI AI server. Connect to the internet and try again.';
}

export async function copyCode(code, status) {
  try {
    await navigator.clipboard.writeText(code);
    status.textContent = 'Code copied.';
  } catch {
    status.textContent = `Share this code: ${code}`;
  }
}
