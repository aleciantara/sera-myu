"use client";

import { useMemo, type KeyboardEvent } from "react";
import {
  HOUSE_PATH,
  ROW_LABEL_X,
  SEAT_HEIGHT,
  STAGE_PATH,
  VENUE_ROW_LABELS,
  VENUE_SLOTS,
  VENUE_VIEW,
  venueSeatKey,
  type VenueSlot,
} from "@/lib/venue-layout";
import type { Seat, SeatZone } from "@/types";

type SeatState = "available" | "selected" | "held" | "taken" | "missing";

interface SeatMapProps {
  seats: Seat[];
  selectedSeatIds: string[];
  accent: string;
  /** When set, every other zone is dimmed so the chosen one stands out. */
  activeZone: SeatZone | null;
  onToggle: (seat: Seat) => void;
}

/** Flat top, rounded bottom — the seat glyph used on the printed chart. */
function seatShieldPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(w, h) * 0.32;
  return `M${x} ${y}h${w}v${h - r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}z`;
}

function seatFill(zone: SeatZone, state: SeatState, accent: string) {
  if (state === "selected") return accent;
  if (state === "taken") return "#23233A";
  if (state === "held") return "#C9A84C20";
  if (state === "missing") return "transparent";
  if (zone === "S") return `${accent}26`;
  if (zone === "A") return "#8888AA1F";
  return "#2A2A4488";
}

function seatStroke(zone: SeatZone, state: SeatState, accent: string) {
  if (state === "selected") return accent;
  if (state === "taken") return "#2E2E48";
  if (state === "held") return "#C9A84C";
  if (state === "missing") return "#22223A";
  if (zone === "S") return `${accent}99`;
  if (zone === "A") return "#8888AA80";
  return "#3A3A5C";
}

function seatStrokeDash(state: SeatState): string | undefined {
  return state === "held" ? "2 1.5" : undefined;
}

function seatTextFill(state: SeatState) {
  if (state === "selected") return "#0D0D1A";
  if (state === "taken") return "#4A4A66";
  if (state === "held") return "#C9A84C";
  if (state === "missing") return "#2A2A44";
  return "#9E9EBE";
}


export default function SeatMap({
  seats,
  selectedSeatIds,
  accent,
  activeZone,
  onToggle,
}: SeatMapProps) {
  const seatByKey = useMemo(() => {
    const map = new Map<string, Seat>();
    for (const seat of seats) map.set(venueSeatKey(seat.row, seat.number), seat);
    return map;
  }, [seats]);

  const selected = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  const renderSeat = (slot: VenueSlot) => {
    const seat = seatByKey.get(slot.key);
    const state: SeatState = !seat
      ? "missing"
      : selected.has(seat.id)
        ? "selected"
        : seat.isTaken
          ? "taken"
          : seat.isHeld
            ? "held"
            : "available";

    const interactive = state === "available" || state === "selected";
    const activate = () => {
      if (seat && interactive) onToggle(seat);
    };
    const onKeyDown = (event: KeyboardEvent<SVGGElement>) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate();
    };

    const ariaStatus =
      state === "held"
        ? "held by another user"
        : state === "taken"
          ? "sold"
          : state === "selected"
            ? "selected"
            : "available";

    return (
      <g
        key={slot.key}
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={`Row ${slot.row}, seat ${slot.number}, zone ${slot.zone}, ${ariaStatus}`}
        aria-pressed={interactive ? state === "selected" : undefined}
        aria-disabled={interactive ? undefined : true}
        onClick={activate}
        onKeyDown={interactive ? onKeyDown : undefined}
        className={
          interactive
            ? "cursor-pointer outline-none [&>path]:transition-[fill,stroke] focus-visible:[&>path]:stroke-white hover:[&>path]:brightness-150"
            : ""
        }
        opacity={activeZone && activeZone !== slot.zone ? 0.28 : 1}
      >
        <path
          d={seatShieldPath(slot.x, slot.y, slot.width, SEAT_HEIGHT)}
          fill={seatFill(slot.zone, state, accent)}
          stroke={seatStroke(slot.zone, state, accent)}
          strokeWidth={state === "held" ? 0.9 : 0.7}
          strokeDasharray={seatStrokeDash(state)}
        />
        <text
          x={slot.x + slot.width / 2}
          y={slot.y + SEAT_HEIGHT / 2 + 0.4}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={6.2}
          fill={seatTextFill(state)}
          className="pointer-events-none select-none"
        >
          {slot.number}
        </text>
      </g>
    );
  };

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${VENUE_VIEW.width} ${VENUE_VIEW.height}`}
        className="h-auto w-full min-w-[620px]"
        role="group"
        aria-label="Auditorium seat map"
      >
        <path d={HOUSE_PATH} fill="#12121F" stroke="#2A2A44" strokeWidth={1.4} />

        <path d={STAGE_PATH} fill="#1B1B30" stroke={accent} strokeWidth={1.2} />
        <text
          x={293}
          y={28}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={13}
          letterSpacing={4}
          fill={accent}
          className="select-none uppercase"
        >
          Stage
        </text>

        {VENUE_ROW_LABELS.map((label) => (
          <text
            key={label.key}
            x={label.x}
            y={label.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={11}
            fontStyle="italic"
            fill="#8888AA"
            className="select-none"
          >
            {label.row}
          </text>
        ))}

        {VENUE_SLOTS.map(renderSeat)}

        <text
          x={ROW_LABEL_X.left}
          y={216}
          textAnchor="middle"
          fontSize={7}
          fill="#55556E"
          className="select-none uppercase"
        >
          Cross aisle
        </text>
        <text
          x={ROW_LABEL_X.right}
          y={216}
          textAnchor="middle"
          fontSize={7}
          fill="#55556E"
          className="select-none uppercase"
        >
          Cross aisle
        </text>
      </svg>
    </div>
  );
}
