import { Link } from "@tanstack/react-router";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import type { StandingRow, Team } from "@/lib/fantasy/types";
import { cn, formatPoints } from "@/lib/utils";

export function LiveMatchupCard({
  sportId,
  home,
  away,
  homePlace,
  awayPlace,
  homePts,
  awayPts,
  homeProj,
  awayProj,
  homeWin,
  awayWin,
  progress,
  isLive,
  isFinal,
  matchupId,
}: {
  sportId: string;
  home: Team;
  away: Team;
  homePlace: StandingRow;
  awayPlace: StandingRow;
  homePts: number;
  awayPts: number;
  homeProj: number;
  awayProj: number;
  homeWin: number;
  awayWin: number;
  progress: number;
  isLive: boolean;
  isFinal: boolean;
  matchupId: string;
}) {
  return (
    <div className="rounded-3xl comic-border comic-shadow bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
            isLive && "bg-coral text-white",
            isFinal && "bg-ink text-cream",
            !isLive && !isFinal && "bg-cream text-ink-muted",
          )}
        >
          {isLive ? `Live · ${progress}%` : isFinal ? "Final" : "Preview"}
        </span>
        <Link
          to="/sport/$sportId/matchups"
          params={{ sportId }}
          className="text-[10px] font-bold text-coral underline"
        >
          Box · {matchupId.slice(-6)}
        </Link>
      </div>

      <Side
        team={home}
        place={homePlace}
        pts={homePts}
        proj={homeProj}
        winPct={homeWin}
        leading={homePts >= awayPts}
      />
      <div className="my-2 h-3 overflow-hidden rounded-full comic-border bg-cream">
        <div
          className="h-full bg-gradient-to-r from-sky to-coral transition-all"
          style={{ width: `${homeWin}%` }}
          title={`Win % ${homeWin}`}
        />
      </div>
      <p className="mb-2 text-center text-[10px] font-bold text-ink-muted">
        Win prob {homeWin}% — {awayWin}%
      </p>
      <Side
        team={away}
        place={awayPlace}
        pts={awayPts}
        proj={awayProj}
        winPct={awayWin}
        leading={awayPts > homePts}
      />
    </div>
  );
}

function Side({
  team,
  place,
  pts,
  proj,
  winPct,
  leading,
}: {
  team: Team;
  place: StandingRow;
  pts: number;
  proj: number;
  winPct: number;
  leading: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <RankAvatar
        place={place.place}
        rankTier={place.rankTier}
        hue={team.avatarHue}
        name={team.name}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-bold", leading && "text-coral")}>
          {team.name}
        </p>
        <p className="text-[10px] font-semibold text-ink-muted">
          proj {formatPoints(proj)} · {winPct}% win
        </p>
      </div>
      <p className="font-display text-2xl font-bold tabular-nums">{formatPoints(pts)}</p>
    </div>
  );
}
