export type TeamId = "anza" | "fumina";

export interface TeamConfig {
  id: TeamId;
  name: string;
  stage: string;
  era: string;
  tagline: string;
  color: string;
  colorDark: string;
}

export const TEAMS: Record<TeamId, TeamConfig> = {
  anza: {
    id: "anza",
    name: "Anza-Moon",
    stage: "Stage A — Moonlight Legacy",
    era: "1993–1999 · Bold · Iconic · Original era",
    tagline: "The moon remembers every battle fought in her name.",
    color: "#FF1493",
    colorDark: "#CC0074",
  },
  fumina: {
    id: "fumina",
    name: "Fumina-Moon",
    stage: "Stage B — Crystal Destiny",
    era: "1998–1999 · Elegant · Refined · New era",
    tagline: "Grace illuminates the path to tomorrow.",
    color: "#FFB7C5",
    colorDark: "#E06080",
  },
};

export const ZONE_PRICES = {
  S: 9800,
  A: 7500,
  B: 5500,
} as const;

export type SeatZone = keyof typeof ZONE_PRICES;

export interface Seat {
  id: string;
  row: string;
  number: number;
  zone: SeatZone;
  price: number;
  isTaken: boolean;
  /** Temporarily held by another checkout session. */
  isHeld?: boolean;
}

export const MAX_TICKETS_PER_ORDER = 5;
export const SEAT_HOLD_MINUTES = 10;

export type MerchProductType =
  | "cd"
  | "blu-ray"
  | "poster"
  | "bundle"
  | "playbill";

export interface MerchProduct {
  id: string;
  type: MerchProductType;
  team: TeamId;
  name: string;
  description: string;
  price: number;
  image: string;
  priceLabel?: string;
}

export interface OrderSeat {
  id: string;
  row: string;
  number: number;
  zone: SeatZone;
  price: number;
}

export interface MerchLineItem {
  productId: string;
  quantity: number;
}

export interface TicketOrder {
  showId: string | null;
  team: TeamId;
  year: number;
  month: number;
  day: number;
  time: string;
  seats: OrderSeat[];
  merch: MerchLineItem[];
  sessionId?: string;
  holdExpiresAt?: number;
}
