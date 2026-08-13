"use client";

import { useMemo, useState } from "react";
import { useTeam } from "@/context/TeamContext";
import {
  getDayBorderVariant,
  getPerformanceDays,
  getShowDay,
  STATUS_COLORS,
  type AvailabilityStatus,
  type ShowDay,
} from "@/lib/calendar-data";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const LEGEND = [
  { key: "available", label: "Available", style: "dot" as const },
  { key: "limited", label: "Limited", style: "dot" as const },
  { key: "soldout", label: "Sold out", style: "dot" as const },
  { key: "special", label: "Special", style: "pip" as const },
];

interface PerformanceCalendarProps {
  selectedDate: number | null;
  onSelectDate: (day: number | null) => void;
}

function MonthNavButton({
  direction,
  onClick,
}: {
  direction: "prev" | "next";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-6 w-6 items-center justify-center rounded border border-navy-card text-xs text-muted transition-colors hover:border-muted hover:text-white"
      aria-label={direction === "prev" ? "Previous month" : "Next month"}
    >
      {direction === "prev" ? "‹" : "›"}
    </button>
  );
}

function CalendarCell({
  day,
  showDay,
  borderVariant,
  selected,
  onSelect,
}: {
  day: number;
  showDay: ShowDay | null;
  borderVariant: "primary" | "secondary" | null;
  selected: boolean;
  onSelect: () => void;
}) {
  const { config } = useTeam();
  const hasShow = showDay !== null;

  const borderClass =
    borderVariant === "secondary"
      ? "border-gold/50"
      : borderVariant === "primary"
        ? "border-navy-card"
        : "";

  return (
    <button
      type="button"
      disabled={!hasShow}
      onClick={onSelect}
      className={`relative flex h-full min-h-8 w-full flex-col items-center justify-center rounded text-xs leading-none transition-colors ${
        hasShow
          ? `cursor-pointer border hover:border-muted/60 ${borderClass}`
          : "cursor-default text-muted/40"
      } ${selected ? "ring-1 ring-offset-1 ring-offset-navy" : ""}`}
      style={
        selected
          ? ({
              ringColor: config.color,
              backgroundColor: `${config.color}12`,
            } as React.CSSProperties)
          : undefined
      }
    >
      {showDay?.special && (
        <span
          className="absolute right-1 top-0.5 h-1 w-1 rounded-full bg-gold"
          aria-hidden
        />
      )}
      <span className={hasShow ? "text-white" : ""}>{day}</span>
      {showDay && (
        <span
          className="mt-0.5 h-1 w-1 rounded-full"
          style={{ backgroundColor: STATUS_COLORS[showDay.status] }}
          aria-hidden
        />
      )}
    </button>
  );
}

export function PerformanceCalendar({
  selectedDate,
  onSelectDate,
}: PerformanceCalendarProps) {
  const { team } = useTeam();
  const [viewDate, setViewDate] = useState(() => new Date(2026, 7, 1));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthLabel = viewDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const performanceDays = useMemo(
    () => getPerformanceDays(team, year, month + 1),
    [team, year, month]
  );

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);

    return cells;
  }, [year, month]);

  const weekCount = Math.ceil(calendarCells.length / 7);

  const shiftMonth = (delta: number) => {
    setViewDate(new Date(year, month + delta, 1));
    onSelectDate(null);
  };

  return (
    <div className="flex h-full w-full min-h-0 flex-col">
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-white">
          {monthLabel}
        </h2>
        <div className="flex gap-1.5">
          <MonthNavButton direction="prev" onClick={() => shiftMonth(-1)} />
          <MonthNavButton direction="next" onClick={() => shiftMonth(1)} />
        </div>
      </div>

      <div
        className="grid min-h-0 w-full flex-1 grid-cols-7 gap-1 text-center"
        style={{
          gridTemplateRows: `auto repeat(${weekCount}, minmax(0, 1fr))`,
        }}
      >
        {WEEKDAYS.map((label) => (
          <div
            key={label}
            className="flex items-end justify-center pb-1 text-[10px] font-medium uppercase tracking-label text-muted"
          >
            {label}
          </div>
        ))}

        {calendarCells.map((day, index) => {
          if (day === null) {
            return <div key={`empty-${index}`} className="min-h-0" />;
          }

          const date = new Date(year, month, day);
          const showDay = getShowDay(team, year, month + 1, day);
          const borderVariant = performanceDays.has(day)
            ? getDayBorderVariant(team, date.getDay())
            : null;

          return (
            <div key={day} className="flex min-h-0 w-full">
              <CalendarCell
                day={day}
                showDay={showDay}
                borderVariant={borderVariant}
                selected={selectedDate === day}
                onSelect={() =>
                  onSelectDate(selectedDate === day ? null : day)
                }
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex shrink-0 flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted">
        {LEGEND.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-1.5">
            {item.style === "pip" ? (
              <span className="relative inline-flex h-3 w-3 items-end justify-end">
                <span className="h-1 w-1 rounded-full bg-gold" />
              </span>
            ) : (
              <span
                className="h-1 w-1 rounded-full"
                style={{
                  backgroundColor:
                    STATUS_COLORS[item.key as AvailabilityStatus],
                }}
              />
            )}
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
