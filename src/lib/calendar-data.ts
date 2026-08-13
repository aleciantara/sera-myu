import { TeamId } from "@/types";

export type AvailabilityStatus = "available" | "limited" | "soldout";

export interface ShowDay {
  status: AvailabilityStatus;
  special?: boolean;
}

const ANZA_AUGUST_2026: Record<number, ShowDay> = {
  1: { status: "available", special: true },
  2: { status: "available", special: true },
  8: { status: "available" },
  9: { status: "available" },
  15: { status: "available" },
  16: { status: "available", special: true },
  22: { status: "available" },
  23: { status: "available" },
  29: { status: "available" },
  30: { status: "available", special: true },
};

const FUMINA_AUGUST_2026: Record<number, ShowDay> = {
  3: { status: "available" },
  4: { status: "limited" },
  10: { status: "available" },
  11: { status: "soldout" },
  17: { status: "available" },
  18: { status: "limited" },
  24: { status: "available" },
  25: { status: "soldout" },
  31: { status: "available", special: true },
};

const SHOW_DATA: Record<string, Record<number, ShowDay>> = {
  "2026-08-anza": ANZA_AUGUST_2026,
  "2026-08-fumina": FUMINA_AUGUST_2026,
};

export function getShowDay(
  team: TeamId,
  year: number,
  month: number,
  day: number
): ShowDay | null {
  const key = `${year}-${String(month).padStart(2, "0")}-${team}`;
  return SHOW_DATA[key]?.[day] ?? null;
}

export function getPerformanceDays(
  team: TeamId,
  year: number,
  month: number
): Set<number> {
  const key = `${year}-${String(month).padStart(2, "0")}-${team}`;
  return new Set(Object.keys(SHOW_DATA[key] ?? {}).map(Number));
}

export function getDayBorderVariant(
  team: TeamId,
  dayOfWeek: number
): "primary" | "secondary" | null {
  if (team === "anza") {
    if (dayOfWeek === 6) return "primary";
    if (dayOfWeek === 0) return "secondary";
    return null;
  }
  if (dayOfWeek === 1) return "primary";
  if (dayOfWeek === 2) return "secondary";
  return null;
}

export const STATUS_COLORS: Record<AvailabilityStatus, string> = {
  available: "var(--team-accent)",
  limited: "#D4AF37",
  soldout: "#8888AA",
};

export const LIMITED_SEAT_THRESHOLD = 15;
export const TOTAL_VENUE_SEATS = 90;

export interface PerformanceSlot {
  time: string;
  seatsAvailable: number;
  totalSeats: number;
}

const DEFAULT_SLOTS: PerformanceSlot[] = [
  { time: "11:00", seatsAvailable: 55, totalSeats: TOTAL_VENUE_SEATS },
  { time: "15:00", seatsAvailable: 12, totalSeats: TOTAL_VENUE_SEATS },
  { time: "19:00", seatsAvailable: 40, totalSeats: TOTAL_VENUE_SEATS },
];

export function getPerformanceSlots(
  team: TeamId,
  year: number,
  month: number,
  day: number
): PerformanceSlot[] | null {
  const showDay = getShowDay(team, year, month, day);
  if (!showDay) return null;

  if (showDay.status === "soldout") {
    return DEFAULT_SLOTS.map((slot) => ({
      ...slot,
      seatsAvailable: 0,
    }));
  }

  if (showDay.status === "limited") {
    return [
      { time: "11:00", seatsAvailable: 28, totalSeats: TOTAL_VENUE_SEATS },
      { time: "15:00", seatsAvailable: 12, totalSeats: TOTAL_VENUE_SEATS },
      { time: "19:00", seatsAvailable: 9, totalSeats: TOTAL_VENUE_SEATS },
    ];
  }

  return DEFAULT_SLOTS;
}

export function getSlotAvailability(seatsAvailable: number) {
  if (seatsAvailable <= 0) {
    return {
      tone: "soldout" as const,
      barColor: "#8888AA",
      textColor: "#8888AA",
      label: "Sold out",
      fillPercent: 0,
    };
  }

  if (seatsAvailable <= LIMITED_SEAT_THRESHOLD) {
    return {
      tone: "limited" as const,
      barColor: "#D4AF37",
      textColor: "#D4AF37",
      label: `Only ${seatsAvailable} seats left`,
      fillPercent: Math.max(8, (seatsAvailable / TOTAL_VENUE_SEATS) * 100),
    };
  }

  return {
    tone: "available" as const,
    barColor: "#4FD1A5",
    textColor: "#4FD1A5",
    label: `${seatsAvailable} seats available`,
    fillPercent: (seatsAvailable / TOTAL_VENUE_SEATS) * 100,
  };
}
