import { ANON_INBOX_MAX_ITEMS, ANON_INBOX_STORAGE_KEY } from './constants.js';

export function getSavedAnonCodes() {
  try {
    const raw = localStorage.getItem(ANON_INBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((code) => typeof code === 'string' && code.trim().startsWith('NYT-'))
      .slice(0, ANON_INBOX_MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveAnonCode(secretCode) {
  if (typeof secretCode !== 'string' || !secretCode.trim()) return;
  const clean = secretCode.trim().toUpperCase();
  const next = [clean, ...getSavedAnonCodes().filter((c) => c !== clean)].slice(0, ANON_INBOX_MAX_ITEMS);
  try {
    localStorage.setItem(ANON_INBOX_STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

export function clearSavedAnonCodes() {
  try {
    localStorage.removeItem(ANON_INBOX_STORAGE_KEY);
  } catch {}
}
