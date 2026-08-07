/**
 * Beacon draft-room wire protocol — shared by PartyKit server + client.
 * Host pushes league snapshots; peers receive & apply. Presence for fellowship hall.
 */
import type { League, SportId } from "./types";

export type RoomPeer = {
  id: string;
  name: string;
};

export type RoomClientMessage =
  | { type: "hello"; name: string }
  | { type: "push-state"; league: League; rev?: number }
  | { type: "request-state" };

export type RoomServerMessage =
  | { type: "welcome"; roomId: string; rev: number; peers: RoomPeer[] }
  | { type: "presence"; peers: RoomPeer[] }
  | { type: "state"; league: League; rev: number; from?: string }
  | { type: "error"; message: string };

export function isSportRoomId(id: string): boolean {
  return /^(nfl|cfb|mlb)-[a-z0-9]{4,8}$/i.test(id);
}

/** e.g. nfl-a7k2 */
export function makeRoomId(sport: SportId, suffix?: string): string {
  const s =
    suffix ??
    Math.random().toString(36).slice(2, 6).toLowerCase().replace(/[^a-z0-9]/g, "x");
  return `${sport}-${s}`;
}

export function parseRoomSport(roomId: string): SportId | null {
  const head = roomId.split("-")[0]?.toLowerCase();
  if (head === "nfl" || head === "cfb" || head === "mlb") return head;
  return null;
}

export function encodeRoomMessage(
  msg: RoomClientMessage | RoomServerMessage,
): string {
  return JSON.stringify(msg);
}

export function decodeRoomMessage(
  raw: string,
): RoomClientMessage | RoomServerMessage | null {
  try {
    const v = JSON.parse(raw) as { type?: string };
    if (!v || typeof v !== "object" || typeof v.type !== "string") return null;
    return v as RoomClientMessage | RoomServerMessage;
  } catch {
    return null;
  }
}

export function partykitHostFromEnv(): string | null {
  const meta = import.meta as ImportMeta & {
    env?: Record<string, string | undefined>;
  };
  const h = meta.env?.VITE_PARTYKIT_HOST;
  if (!h || !h.trim()) return null;
  return h.trim().replace(/^https?:\/\//, "");
}

export function roomEnabled(): boolean {
  return Boolean(partykitHostFromEnv());
}
