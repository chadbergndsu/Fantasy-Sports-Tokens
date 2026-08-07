/**
 * League handoff — export/import JSON so fellowship hall can move state
 * between phones until PartyKit multiplayer ships.
 */
import type { League, SportId } from "./types";
import { APP } from "./brand";

export interface LeagueExportPayload {
  v: number;
  app: string;
  sport: SportId;
  exportedAt: string;
  league: League;
}

export function exportLeaguePayload(league: League): LeagueExportPayload {
  return {
    v: APP.version,
    app: APP.name,
    sport: league.sport,
    exportedAt: new Date().toISOString(),
    league,
  };
}

export function serializeLeagueExport(league: League): string {
  return JSON.stringify(exportLeaguePayload(league));
}

export function parseLeagueExport(
  raw: string,
): { ok: true; payload: LeagueExportPayload } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { ok: false, error: "Not valid JSON" };
  }
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Invalid export object" };
  }
  const p = parsed as Partial<LeagueExportPayload>;
  if (!p.league || typeof p.league !== "object") {
    return { ok: false, error: "Missing league in export" };
  }
  if (!p.sport || p.sport !== p.league.sport) {
    return { ok: false, error: "Sport mismatch in export" };
  }
  if (!Array.isArray(p.league.teams) || !Array.isArray(p.league.matchups)) {
    return { ok: false, error: "League is missing teams/matchups" };
  }
  return {
    ok: true,
    payload: {
      v: typeof p.v === "number" ? p.v : APP.version,
      app: typeof p.app === "string" ? p.app : APP.name,
      sport: p.sport,
      exportedAt:
        typeof p.exportedAt === "string"
          ? p.exportedAt
          : new Date().toISOString(),
      league: p.league,
    },
  };
}
