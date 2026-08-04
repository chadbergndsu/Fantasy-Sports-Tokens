import { cn } from "@/lib/utils";
import { RANK_META } from "@/lib/fantasy/rank-icons";
import type { RankTier } from "@/lib/fantasy/types";

interface RankAvatarProps {
  place: number;
  rankTier: RankTier;
  hue: number;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "h-10 w-10 text-lg",
  md: "h-14 w-14 text-2xl",
  lg: "h-20 w-20 text-4xl",
};

/**
 * Cartoon manager face — same person silhouette, gear upgrades by standings place.
 */
export function RankAvatar({
  place,
  rankTier,
  hue,
  name,
  size = "md",
  className,
}: RankAvatarProps) {
  const meta = RANK_META[rankTier];
  const shirt = `hsl(${hue} 70% 55%)`;
  const skin = `hsl(${(hue + 40) % 360} 45% 72%)`;

  return (
    <div
      className={cn("relative inline-flex flex-col items-center", className)}
      title={`${name} · #${place} · ${meta.label}`}
    >
      <div
        className={cn(
          "relative flex items-center justify-center rounded-full comic-border comic-shadow overflow-hidden bg-gradient-to-b",
          meta.frame,
          sizes[size],
        )}
      >
        {/* Face */}
        <div
          className="absolute inset-[12%] rounded-full comic-border"
          style={{ background: skin }}
        />
        {/* Eyes */}
        <div className="absolute top-[38%] left-[32%] h-[10%] w-[12%] rounded-full bg-ink" />
        <div className="absolute top-[38%] right-[32%] h-[10%] w-[12%] rounded-full bg-ink" />
        {/* Smile */}
        <div className="absolute bottom-[28%] left-1/2 h-[12%] w-[28%] -translate-x-1/2 rounded-b-full border-b-[3px] border-ink" />
        {/* Shirt collar strip */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[22%]"
          style={{ background: shirt }}
        />
        {/* Place gear emoji */}
        <span
          className="absolute -right-1 -top-1 z-10 drop-shadow-sm"
          aria-hidden
        >
          {meta.emoji}
        </span>
      </div>
      <span className="mt-1 font-display text-xs font-bold text-ink">#{place}</span>
    </div>
  );
}
