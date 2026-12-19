const PIN_HASH_KEY = 'aybay-pin-hash-v1';
const UNLOCK_KEY = 'aybay-pin-unlocked';

async function hashPin(pin: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`aybay:${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 0;
  for (const ch of `aybay:${pin}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `fallback-${hash.toString(16)}`;
}

export async function savePin(pin: string): Promise<void> {
  localStorage.setItem(PIN_HASH_KEY, await hashPin(pin));
  sessionStorage.setItem(UNLOCK_KEY, '1');
}

export async function checkPin(pin: string): Promise<boolean> {
  const stored = localStorage.getItem(PIN_HASH_KEY);
  if (!stored) return false;
  return stored === (await hashPin(pin));
}

export function clearPin(): void {
  localStorage.removeItem(PIN_HASH_KEY);
  sessionStorage.removeItem(UNLOCK_KEY);
}

export function hasPinHash(): boolean {
  return Boolean(localStorage.getItem(PIN_HASH_KEY));
}

export function isPinUnlocked(): boolean {
  return sessionStorage.getItem(UNLOCK_KEY) === '1';
}

export function markPinUnlocked(): void {
  sessionStorage.setItem(UNLOCK_KEY, '1');
}

export function lockPinNow(): void {
  sessionStorage.removeItem(UNLOCK_KEY);
}
