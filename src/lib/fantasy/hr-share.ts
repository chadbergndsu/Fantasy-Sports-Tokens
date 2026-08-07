/**
 * Shareable pick codes for the Chad vs John Home Run League.
 *
 * Local-first, no backend: each manager picks 3 hitters on their own phone,
 * generates a compact URL-safe code, and texts it to their buddy who imports
 * it on their device. Codes only carry known hitter-pool ids (validated on
 * decode), so nothing arbitrary or unsafe can be injected into app state.
 */
import { HR_TOTAL_WEEKS, hrHitterPool, type HrSideId } from "./hr-derby";

export const HR_SHARE_VERSION = 1;
export const HR_SHARE_PREFIX = "bhr1_";
const MAX_NAME_LEN = 24;

export interface HrSharePayload {
  v: number;
  week: number;
  side: HrSideId;
  name: string;
  picks: string[];
}

export interface HrShareInput {
  week: number;
  side: HrSideId;
  name: string;
  picks: string[];
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  const b64 = btoa(bin);
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  let b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  b64 += "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function defaultName(side: HrSideId): string {
  return side === "chad" ? "Chad" : "John";
}

function cleanName(raw: unknown, side: HrSideId): string {
  const s = typeof raw === "string" ? raw.trim().slice(0, MAX_NAME_LEN) : "";
  return s || defaultName(side);
}

function isSide(v: unknown): v is HrSideId {
  return v === "chad" || v === "john";
}

/** Only keep unique, real hitter-pool ids (max 3). */
function sanitizePicks(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set(hrHitterPool().map((p) => p.id));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    if (!valid.has(item) || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= 3) break;
  }
  return out;
}

/** Encode a manager's week picks into a compact, URL-safe share code. */
export function encodeHrPicks(input: HrShareInput): string {
  const week = Math.max(1, Math.min(HR_TOTAL_WEEKS, Math.floor(input.week)));
  const name = cleanName(input.name, input.side);
  const picks = sanitizePicks(input.picks);
  const json = JSON.stringify([HR_SHARE_VERSION, week, input.side, name, picks]);
  const bytes = new TextEncoder().encode(json);
  return HR_SHARE_PREFIX + bytesToBase64Url(bytes);
}

/**
 * Extract the base64url body from a raw string that may be a bare code, or a
 * full share URL / query string containing an `hr=` parameter.
 * Returns the body (without prefix) or null if no valid-looking code is found.
 */
export function parseHrCodeFromString(raw: string): string | null {
  if (typeof raw !== "string") return null;
  let candidate = raw.trim();
  const param = /[?&]hr=([^&#\s]+)/.exec(candidate);
  if (param?.[1]) {
    try {
      candidate = decodeURIComponent(param[1]);
    } catch {
      candidate = param[1];
    }
  }
  candidate = candidate.trim();
  if (!candidate.startsWith(HR_SHARE_PREFIX)) return null;
  const body = candidate.slice(HR_SHARE_PREFIX.length);
  return body.length > 0 ? body : null;
}

/** Decode + validate a share code. Returns null for anything malformed. */
export function decodeHrPicks(raw: string): HrSharePayload | null {
  try {
    const body = parseHrCodeFromString(raw);
    if (!body) return null;
    const json = new TextDecoder().decode(base64UrlToBytes(body));
    const arr = JSON.parse(json) as unknown;
    if (!Array.isArray(arr) || arr.length < 5) return null;
    const [v, week, side, name, picks] = arr;
    if (v !== HR_SHARE_VERSION) return null;
    if (!isSide(side)) return null;
    if (typeof week !== "number" || !Number.isFinite(week)) return null;
    const w = Math.floor(week);
    if (w < 1 || w > HR_TOTAL_WEEKS) return null;
    return {
      v: HR_SHARE_VERSION,
      week: w,
      side,
      name: cleanName(name, side),
      picks: sanitizePicks(picks),
    };
  } catch {
    return null;
  }
}

/** Build a shareable deep link that auto-imports on open. */
export function hrShareUrl(origin: string, code: string): string {
  const base = (origin || "").replace(/\/+$/, "");
  return `${base}/play/mlb?hr=${encodeURIComponent(code)}`;
}
