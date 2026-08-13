"use client";

import Image from "next/image";
import { TEAMS, type MerchProduct } from "@/types";

interface MerchAddonCardProps {
  product: MerchProduct;
  quantity: number;
  showDateTime: string | null;
  onQuantityChange: (quantity: number) => void;
}

export function MerchAddonCard({
  product,
  quantity,
  showDateTime,
  onQuantityChange,
}: MerchAddonCardProps) {
  const teamConfig = TEAMS[product.team];
  const isFree = product.price === 0;
  const maxQty = isFree ? 1 : 10;

  return (
    <article className="overflow-hidden rounded-lg border border-navy-card bg-navy-surface">
      <div className="flex flex-col sm:flex-row">
        <div className="relative aspect-[4/3] w-full shrink-0 bg-navy-card/30 sm:aspect-auto sm:h-[180px] sm:w-[220px]">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="220px"
            className="object-cover object-top"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className="inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-label text-navy"
              style={{ backgroundColor: teamConfig.color }}
            >
              {teamConfig.name}
            </span>
            {isFree && (
              <span className="rounded bg-gold/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-label text-gold">
                Free
              </span>
            )}
          </div>

          <h3 className="font-display text-lg font-semibold text-white">
            {product.name}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {product.description}
          </p>
          {showDateTime && (
            <p className="mt-2 text-[10px] text-muted/80">{showDateTime}</p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-[10px] uppercase tracking-label text-muted">
                {product.priceLabel ?? "Price"}
              </p>
              <p
                className="font-display text-lg font-semibold"
                style={{ color: isFree ? "#C9A84C" : teamConfig.color }}
              >
                {isFree ? "Free" : `¥${product.price.toLocaleString()}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Decrease ${product.name} quantity`}
                disabled={quantity === 0}
                onClick={() => onQuantityChange(Math.max(0, quantity - 1))}
                className="flex size-8 items-center justify-center rounded-full border border-navy-card bg-navy-card/40 text-sm text-white transition-colors hover:border-muted/60 disabled:cursor-not-allowed disabled:opacity-35"
              >
                −
              </button>
              <span className="min-w-[1.5rem] text-center text-sm font-medium text-white">
                {quantity}
              </span>
              <button
                type="button"
                aria-label={`Increase ${product.name} quantity`}
                disabled={quantity >= maxQty}
                onClick={() => onQuantityChange(Math.min(maxQty, quantity + 1))}
                className="flex size-8 items-center justify-center rounded-full border border-navy-card bg-navy-card/40 text-sm text-white transition-colors hover:border-muted/60 disabled:cursor-not-allowed disabled:opacity-35"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
