"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTeam } from "@/context/TeamContext";
import { TEAM_IMAGES } from "@/lib/team-images";
import { TeamId, TEAMS } from "@/types";

function TeamPanel({
  teamId,
  onSelect,
  className = "",
}: {
  teamId: TeamId;
  onSelect: (id: TeamId) => void;
  className?: string;
}) {
  const config = TEAMS[teamId];

  return (
    <button
      type="button"
      onClick={() => onSelect(teamId)}
      className={`group relative flex min-h-[55vh] flex-1 flex-col overflow-hidden border-none bg-navy text-left outline-none transition-[box-shadow] duration-300 hover:shadow-[inset_0_0_0_2px_var(--panel-accent)] md:min-h-0 ${className}`}
      style={{ "--panel-accent": config.color } as React.CSSProperties}
    >
      <div className="absolute inset-0">
        <Image
          src={TEAM_IMAGES[teamId]}
          alt={`${config.name} team poster`}
          fill
          priority
          sizes="(max-width: 768px) 90vw, 50vw"
          className="object-contain"
        />
      </div>

      <div
        className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-navy via-navy/95 to-transparent px-6 pb-5 pt-12 md:px-8 md:pb-7 md:pt-14"
      >
        <span
          className="mb-2 inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-label text-navy"
          style={{ backgroundColor: config.color }}
        >
          {config.name}
        </span>

        <h2 className="mb-1 font-display text-lg font-medium tracking-display text-white md:text-xl">
          {config.stage}
        </h2>
        <p className="mb-1 text-sm text-muted">{config.era}</p>
        <p className="mb-4 max-w-sm italic text-sm text-white/70">
          &ldquo;{config.tagline}&rdquo;
        </p>

        <span
          className="inline-block rounded px-4 py-2 text-xs font-medium uppercase tracking-label text-navy transition-opacity group-hover:opacity-100 opacity-90"
          style={{ backgroundColor: config.color }}
        >
          Enter {config.name} →
        </span>
      </div>
    </button>
  );
}

export function TeamSelectScreen() {
  const { setTeam } = useTeam();
  const router = useRouter();

  const handleSelect = (teamId: TeamId) => {
    setTeam(teamId);
    router.push("/calendar");
  };

  return (
    <div className="flex min-h-screen flex-col bg-navy">
      <header className="shrink-0 border-b border-navy-card px-6 py-4 text-center">
        <h1 className="font-display text-lg font-medium tracking-[0.18em] text-gold md:text-xl">
          SERA-MYU
        </h1>
        <p className="mt-1 text-xs uppercase tracking-label text-muted">
          Choose your team
        </p>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <TeamPanel
          teamId="anza"
          onSelect={handleSelect}
          className="border-b border-navy-card md:border-b-0 md:border-r"
        />
        <TeamPanel teamId="fumina" onSelect={handleSelect} />
      </div>

      <footer className="shrink-0 border-t border-navy-card px-6 py-3 text-center text-[10px] uppercase tracking-label text-muted">
        Click to enter · Switch teams anytime from menu
      </footer>
    </div>
  );
}
