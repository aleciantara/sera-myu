import { TEAM_IMAGES } from "@/lib/team-images";
import type { MerchProduct, TeamId } from "@/types";

const PRODUCT_TEMPLATES: Omit<MerchProduct, "id" | "team" | "image">[] = [
  {
    type: "cd",
    name: "Cast Recording CD",
    description:
      "Original cast recording with lyric booklet included in the packaging.",
    price: 3500,
    priceLabel: "Per copy",
  },
  {
    type: "blu-ray",
    name: "Full Performance Blu-ray",
    description:
      "Complete show recording with backstage extras and lyric booklet.",
    price: 5800,
    priceLabel: "Per copy",
  },
  {
    type: "poster",
    name: "Character Art Poster",
    description:
      "Limited art print featuring the cast in full costume. A2 size.",
    price: 2400,
    priceLabel: "Per poster",
  },
  {
    type: "bundle",
    name: "CD + Blu-ray Bundle",
    description:
      "Save when you buy both the cast CD and full performance Blu-ray together.",
    price: 8500,
    priceLabel: "Per bundle",
  },
  {
    type: "playbill",
    name: "Digital Playbill",
    description:
      "Free PDF download — show credits, song order, cast mapping, and venue info.",
    price: 0,
    priceLabel: "Free download",
  },
];

export const MERCH_PRODUCTS: MerchProduct[] = (["anza", "fumina"] as TeamId[]).flatMap(
  (team) =>
    PRODUCT_TEMPLATES.map((template) => ({
      ...template,
      id: `${team}-${template.type}`,
      team,
      image: TEAM_IMAGES[team],
    }))
);

export function getMerchProduct(id: string): MerchProduct | undefined {
  return MERCH_PRODUCTS.find((p) => p.id === id);
}

export function getMerchForTeam(team: TeamId): MerchProduct[] {
  return MERCH_PRODUCTS.filter((p) => p.team === team);
}
