/**
 * Device-local commissioner PIN — soft gate for destructive season ops.
 * Not production auth; fellowship demo only. Fail-open when unset.
 */
export function hashCommishPin(pin: string): string {
  const normalized = pin.trim();
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function verifyCommishPin(pin: string, hash: string | null | undefined): boolean {
  if (!hash) return true; // unset = fail-open for guest demos
  return hashCommishPin(pin) === hash;
}

export const COMMISH_PIN_STORAGE_KEY = "beacon-commish-pin-hash";

export function readStoredCommishHash(): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    return localStorage.getItem(COMMISH_PIN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeStoredCommishHash(hash: string | null): void {
  if (typeof localStorage === "undefined") return;
  try {
    if (!hash) localStorage.removeItem(COMMISH_PIN_STORAGE_KEY);
    else localStorage.setItem(COMMISH_PIN_STORAGE_KEY, hash);
  } catch {
    /* ignore quota */
  }
}
