"use client";

interface SeatHoldCountdownProps {
  secondsRemaining: number | null;
  accentColor: string;
}

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function SeatHoldCountdown({
  secondsRemaining,
  accentColor,
}: SeatHoldCountdownProps) {
  if (secondsRemaining === null) return null;

  const urgent = secondsRemaining <= 60;

  return (
    <div
      className={`mt-3 rounded-lg border px-3 py-2 text-center ${
        urgent ? "border-red-400/40 bg-red-400/5" : "border-navy-card bg-navy-card/10"
      }`}
    >
      <p className="text-[10px] uppercase tracking-label text-muted">
        Time remaining
      </p>
      <p
        className="mt-0.5 font-display text-lg font-semibold tabular-nums"
        style={{ color: urgent ? "#F87171" : accentColor }}
      >
        {formatCountdown(Math.max(0, secondsRemaining))}
      </p>
    </div>
  );
}
