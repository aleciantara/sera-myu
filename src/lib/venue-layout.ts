import type { SeatZone } from "@/types";

/**
 * Geometry of the house, transcribed from the printed venue chart.
 *
 * Every row is numbered continuously from the house-left wall: the left block
 * always finishes on seat 10, the centre block always starts on seat 11, and
 * the right block picks up wherever the centre block stops. Rows alternate
 * between 11 and 12 centre seats, which is what gives the chart its staggered
 * look. Row "I" is skipped, as on the original chart.
 */

export type VenueBlock = "front" | "rear";
export type VenueSection = "left" | "center" | "right";

export interface VenueRow {
  row: string;
  block: VenueBlock;
  zone: SeatZone;
  /** Lowest seat number in the left block, which always runs up to 10. */
  leftFrom: number;
  /** Highest seat number in the centre block, which always starts at 11. */
  centerTo: number;
  /** Highest seat number in the right block, which starts one past centerTo. */
  rightTo: number;
}

export const VENUE_ROWS: VenueRow[] = [
  { row: "A", block: "front", zone: "S", leftFrom: 4, centerTo: 21, rightTo: 28 },
  { row: "B", block: "front", zone: "S", leftFrom: 3, centerTo: 21, rightTo: 29 },
  { row: "C", block: "front", zone: "S", leftFrom: 2, centerTo: 21, rightTo: 30 },
  { row: "D", block: "front", zone: "S", leftFrom: 1, centerTo: 21, rightTo: 31 },
  { row: "E", block: "front", zone: "S", leftFrom: 1, centerTo: 21, rightTo: 31 },
  { row: "F", block: "front", zone: "S", leftFrom: 1, centerTo: 21, rightTo: 31 },
  { row: "G", block: "rear", zone: "A", leftFrom: 1, centerTo: 21, rightTo: 31 },
  { row: "H", block: "rear", zone: "A", leftFrom: 1, centerTo: 22, rightTo: 32 },
  { row: "J", block: "rear", zone: "A", leftFrom: 1, centerTo: 21, rightTo: 31 },
  { row: "K", block: "rear", zone: "B", leftFrom: 1, centerTo: 22, rightTo: 32 },
  { row: "L", block: "rear", zone: "B", leftFrom: 1, centerTo: 21, rightTo: 31 },
  { row: "M", block: "rear", zone: "B", leftFrom: 1, centerTo: 22, rightTo: 32 },
];

export const ZONE_LABELS: Record<SeatZone, string> = {
  S: "Premium front",
  A: "Standard",
  B: "Rear stalls",
};

export const ZONE_ROW_RANGE: Record<SeatZone, string> = {
  S: "Rows A–F",
  A: "Rows G–J",
  B: "Rows K–M",
};

export const VENUE_VIEW = { width: 584, height: 404 };

const SEAT_GAP = 1.15;

export const SEAT_HEIGHT = 14;

/** Inner edge of the left block (right edge of seat 10). */
const LEFT_BLOCK_EDGE = 182;
/** Inner edge of the right block. */
const RIGHT_BLOCK_EDGE = 405;
const CENTER_BLOCK_LEFT = 216;
const CENTER_BLOCK_WIDTH = 156;

const SIDE_PITCH: Record<VenueBlock, number> = { front: 12.3, rear: 14.2 };
const ROW_ORIGIN: Record<VenueBlock, number> = { front: 76.5, rear: 239 };
const ROW_PITCH: Record<VenueBlock, number> = { front: 22.8, rear: 21.9 };

export const ROW_LABEL_X = { left: 199, right: 389 };

export interface VenueSlot {
  key: string;
  row: string;
  number: number;
  zone: SeatZone;
  block: VenueBlock;
  section: VenueSection;
  x: number;
  y: number;
  width: number;
}

export interface VenueRowLabel {
  key: string;
  row: string;
  x: number;
  y: number;
}

export function venueSeatKey(row: string, number: number) {
  return `${row}-${number}`;
}

function rowBaselineY(block: VenueBlock, indexInBlock: number) {
  return ROW_ORIGIN[block] + indexInBlock * ROW_PITCH[block];
}

function forEachRow(
  visit: (spec: VenueRow, baselineY: number, pitch: number) => void
) {
  const seen: Record<VenueBlock, number> = { front: 0, rear: 0 };
  for (const spec of VENUE_ROWS) {
    const index = seen[spec.block]++;
    visit(spec, rowBaselineY(spec.block, index), SIDE_PITCH[spec.block]);
  }
}

function buildSlots(): VenueSlot[] {
  const slots: VenueSlot[] = [];

  forEachRow((spec, baselineY, pitch) => {
    const add = (
      number: number,
      section: VenueSection,
      slotLeft: number,
      slotPitch: number
    ) => {
      const width = slotPitch - SEAT_GAP;
      const x = slotLeft + SEAT_GAP / 2;
      slots.push({
        key: venueSeatKey(spec.row, number),
        row: spec.row,
        number,
        zone: spec.zone,
        block: spec.block,
        section,
        x,
        y: baselineY - SEAT_HEIGHT / 2,
        width,
      });
    };

    for (let n = spec.leftFrom; n <= 10; n++) {
      add(n, "left", LEFT_BLOCK_EDGE - (11 - n) * pitch, pitch);
    }

    const centerPitch = CENTER_BLOCK_WIDTH / (spec.centerTo - 10);
    for (let n = 11; n <= spec.centerTo; n++) {
      add(n, "center", CENTER_BLOCK_LEFT + (n - 11) * centerPitch, centerPitch);
    }

    for (let n = spec.centerTo + 1; n <= spec.rightTo; n++) {
      add(n, "right", RIGHT_BLOCK_EDGE + (n - spec.centerTo - 1) * pitch, pitch);
    }
  });

  return slots;
}

function buildRowLabels(): VenueRowLabel[] {
  const labels: VenueRowLabel[] = [];

  forEachRow((spec, baselineY) => {
    for (const [side, x] of Object.entries(ROW_LABEL_X)) {
      labels.push({
        key: `${spec.row}-${side}`,
        row: spec.row,
        x,
        y: baselineY,
      });
    }
  });

  return labels;
}

export const VENUE_SLOTS: VenueSlot[] = buildSlots();
export const VENUE_ROW_LABELS: VenueRowLabel[] = buildRowLabels();
export const VENUE_SEAT_COUNT = VENUE_SLOTS.length;

export interface WheelchairSpace {
  id: string;
  x: number;
  y: number;
  rotate: number;
}

export const WHEELCHAIR_SIZE = 20;

export const WHEELCHAIR_SPACES: WheelchairSpace[] = [];

export const STAGE_PATH = "M85 10H501L506 43H80Z";

export const HOUSE_PATH =
  "M100 44L14 226V352C14 380 58 396 118 398H470C530 396 570 380 570 352V226L488 44Z";
