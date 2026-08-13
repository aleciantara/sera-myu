"use client";

import { useTeam } from "@/context/TeamContext";

export default function LyricsPage() {
  const { config } = useTeam();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-2 font-display text-2xl font-medium tracking-display">
        Lyrics
      </h1>
      <p className="mb-8 text-muted">
        Songs for {config.name} — JP · Romanization · EN toggle.
      </p>
      <div
        className="rounded-lg border border-navy-card bg-navy-surface p-6 text-sm text-muted"
        style={{ borderTopColor: config.color, borderTopWidth: 2 }}
      >
        Song list and lyric viewer coming soon.
      </div>
    </div>
  );
}
