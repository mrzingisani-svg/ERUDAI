import { api } from './api.js';

let cached = null;

export async function loadBackendStatus() {
  if (cached) return cached;
  try {
    cached = await api('/api/backend', { timeout: 4000 });
  } catch {
    cached = { mode: 'local', supabase: false, url: null, anonKey: null };
  }
  return cached;
}

export function browserSupabaseConfig(status) {
  if (!status?.supabase || !status.url || !status.anonKey) return null;
  return { url: status.url, anonKey: status.anonKey };
}
