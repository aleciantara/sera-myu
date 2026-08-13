"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTeam } from "@/context/TeamContext";
import {
  getPerformanceSlots,
  getShowDay,
  getSlotAvailability,
} from "@/lib/calendar-data";
import { MAX_TICKETS_PER_ORDER } from "@/types";

function EmptyStateIcon() {
  return (
    <div
      className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-navy-card/80 text-lg text-navy-card"
      aria-hidden
    >
      ☾
    </div>
  );
}

function AvailabilityMeter({ seatsAvailable }: { seatsAvailable: number }) {
  const availability = getSlotAvailability(seatsAvailable);

  return (
    <div className="mt-3">
      <div className="h-1 overflow-hidden rounded-full bg-navy-card">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${availability.fillPercent}%`,
            backgroundColor: availability.barColor,
          }}
        />
      </div>
      <p
        className="mt-1.5 text-xs"
        style={{ color: availability.textColor }}
      >
        {availability.label}
      </p>
    </div>
  );
}

interface CalendarDetailPanelProps {
  selectedDate: number | null;
  year?: number;
  month?: number;
}

export function CalendarDetailPanel({
  selectedDate,
  year = 2026,
  month = 8,
}: CalendarDetailPanelProps) {
  const { config, team } = useTeam();
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTime(null);
  }, [selectedDate, team]);

  const showDay =
    selectedDate !== null
      ? getShowDay(team, year, month, selectedDate)
      : null;
  const performanceSlots =
    selectedDate !== null
      ? getPerformanceSlots(team, year, month, selectedDate)
      : null;

  if (!selectedDate || !showDay || !performanceSlots) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <EmptyStateIcon />
        <p className="max-w-xs text-xs text-muted">
          Pick a date to see available performances
        </p>
      </div>
    );
  }

  const dateLabel = new Date(year, month - 1, selectedDate).toLocaleDateString(
    "en-US",
    { weekday: "long", month: "long", day: "numeric" }
  );
  const stageLabel = config.stage.split(" — ")[0];
  const selectedSlot = performanceSlots.find(
    (slot) => slot.time === selectedTime
  );
  const canContinue =
    selectedSlot !== undefined && selectedSlot.seatsAvailable > 0;

  return (
    <div className="flex h-full flex-col px-5 py-6 md:px-6">
      <div className="mb-4">
        <p className="text-[10px] uppercase tracking-label text-muted">
          {dateLabel}
        </p>
        {showDay.special && (
          <p
            className="mt-2 inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-label text-navy"
            style={{ backgroundColor: config.color }}
          >
            Special performance
          </p>
        )}
      </div>

      <p className="mb-3 text-sm text-muted">Choose a performance time</p>

      <div className="space-y-3">
        {performanceSlots.map((slot) => {
          const isSelected = selectedTime === slot.time;
          const isSoldOut = slot.seatsAvailable <= 0;

          return (
            <button
              key={slot.time}
              type="button"
              disabled={isSoldOut}
              onClick={() =>
                setSelectedTime(isSelected ? null : slot.time)
              }
              className={`w-full rounded-lg border bg-navy-surface p-4 text-left transition-colors ${
                isSoldOut ? "cursor-not-allowed opacity-50" : "cursor-pointer"
              } ${
                isSelected
                  ? "border-opacity-100"
                  : "border-navy-card hover:border-muted/40"
              }`}
              style={
                isSelected
                  ? { borderColor: config.color, boxShadow: `inset 0 0 0 1px ${config.color}` }
                  : undefined
              }
            >
              <p className="font-display text-xl font-semibold text-white">
                {slot.time}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {stageLabel} · {config.name}
              </p>
              <AvailabilityMeter seatsAvailable={slot.seatsAvailable} />
            </button>
          );
        })}
      </div>

      <div className="mt-auto pt-6">
        {canContinue ? (
          <Link
            href={`/tickets/seats?team=${team}&year=${year}&month=${month}&day=${selectedDate}&time=${encodeURIComponent(
              selectedTime ?? ""
            )}`}
            className="block w-full rounded px-4 py-2.5 text-center text-xs font-medium uppercase tracking-label text-navy transition-opacity hover:opacity-90"
            style={{ backgroundColor: config.color }}
          >
            Choose seats →
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="w-full rounded px-4 py-2.5 text-xs font-medium uppercase tracking-label text-muted opacity-50"
          >
            Choose seats →
          </button>
        )}
        <p className="mt-2 text-center text-[10px] text-muted">
          Max {MAX_TICKETS_PER_ORDER} tickets per order
        </p>
      </div>
    </div>
  );
}
