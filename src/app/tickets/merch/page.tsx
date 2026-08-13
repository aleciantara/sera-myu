"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MerchAddonCard } from "@/components/MerchAddonCard";
import { CheckoutOrderSummary } from "@/components/CheckoutOrderSummary";
import { SeatHoldCountdown } from "@/components/SeatHoldCountdown";
import { TransactionExpiredModal } from "@/components/TransactionExpiredModal";
import { useSeatHoldTimer } from "@/hooks/useSeatHoldTimer";
import { useTeam } from "@/context/TeamContext";
import { apiReleaseSessionHolds } from "@/lib/seat-hold-client";
import { getMerchForTeam } from "@/lib/merch-data";
import {
  clearTicketOrder,
  getOrCreateSessionId,
  loadTicketOrder,
  saveTicketOrder,
  clearMerchFromOrder,
} from "@/lib/order-storage";
import {
  TEAMS,
  type MerchLineItem,
  type TicketOrder,
  type TeamId,
} from "@/types";

function formatShowDateTime(order: TicketOrder): string | null {
  const dateLabel = new Date(
    order.year,
    order.month - 1,
    order.day
  ).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return order.time ? `${dateLabel}, ${order.time}` : dateLabel;
}

export default function MerchAddonsPage() {
  const router = useRouter();
  const { config, team } = useTeam();
  const [order, setOrder] = useState<TicketOrder | null>(null);
  const [browseOtherTeam, setBrowseOtherTeam] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    setSessionId(getOrCreateSessionId());
  }, []);

  useEffect(() => {
    const stored = loadTicketOrder();
    if (!stored || stored.seats.length === 0) {
      router.replace("/calendar");
      return;
    }
    setOrder(stored);
    setHydrated(true);
  }, [router]);

  const handleHoldExpire = useCallback(async () => {
    if (order?.showId && sessionId) {
      await apiReleaseSessionHolds(order.showId, sessionId);
    }
    clearTicketOrder();
    setOrder(null);
    setShowExpiredModal(true);
  }, [order?.showId, sessionId]);

  const { secondsRemaining } = useSeatHoldTimer({
    showId: order?.showId ?? null,
    sessionId,
    seatIds: order?.seats.map((s) => s.id) ?? [],
    holdExpiresAt: order?.holdExpiresAt ?? null,
    enabled: hydrated && !!order && !showExpiredModal,
    onExpire: () => void handleHoldExpire(),
  });

  const handleReloadAfterExpire = () => {
    setShowExpiredModal(false);
    router.replace("/calendar");
  };

  const orderTeam = order?.team ?? team;
  const orderConfig = TEAMS[orderTeam];
  const stageLabel = orderConfig.stage.split(" — ")[0];

  const dateLabel = order
    ? new Date(order.year, order.month - 1, order.day).toLocaleDateString(
        "en-US",
        { weekday: "long", month: "long", day: "numeric" }
      )
    : null;

  const displayTeam: TeamId = browseOtherTeam
    ? orderTeam === "anza"
      ? "fumina"
      : "anza"
    : orderTeam;

  const visibleProducts = useMemo(
    () => getMerchForTeam(displayTeam),
    [displayTeam]
  );

  const showDateTime = order ? formatShowDateTime(order) : null;

  const getQuantity = (productId: string) => {
    return order?.merch.find((m) => m.productId === productId)?.quantity ?? 0;
  };

  const persistMerch = (merch: MerchLineItem[]) => {
    if (!order) return;
    const next = { ...order, merch, sessionId, holdExpiresAt: order.holdExpiresAt };
    saveTicketOrder(next);
    setOrder(next);
  };

  const setProductQuantity = (productId: string, quantity: number) => {
    if (!order) return;
    const existing = order.merch.filter((m) => m.productId !== productId);
    const merch =
      quantity > 0
        ? [...existing, { productId, quantity }]
        : existing;
    persistMerch(merch);
  };

  const removeMerchItem = (productId: string) => {
    if (!order) return;
    persistMerch(order.merch.filter((m) => m.productId !== productId));
  };

  const handleClearMerch = () => {
    if (!order) return;
    clearMerchFromOrder();
    setOrder({ ...order, merch: [] });
  };

  if (!hydrated || !order) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-sm text-muted">Loading your order...</p>
      </div>
    );
  }

  const otherTeam: TeamId = orderTeam === "anza" ? "fumina" : "anza";

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col">
      <TransactionExpiredModal
        open={showExpiredModal}
        onReload={handleReloadAfterExpire}
      />
      <div className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-4 md:px-8">
        <nav className="mb-4 flex flex-wrap gap-2 text-[10px] uppercase tracking-label text-muted">
          <span className="text-white">Date &amp; time ✓</span>
          <span>→</span>
          <span className="text-white">Seats ✓</span>
          <span>→</span>
          <span style={{ color: config.color }}>Merch add-ons (active)</span>
          <span>→</span>
          <span>Checkout</span>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
          <div className="order-2 flex-1 lg:order-1">
            <div className="mb-4">
              <h1 className="font-display text-xl font-semibold text-white md:text-2xl">
                Enhance your visit
              </h1>
              <p className="mt-1 text-sm text-muted">
                Optional add-ons for {orderConfig.name}. Add merch to your order
                or skip straight to checkout.
              </p>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy-card bg-navy-surface px-4 py-3">
              <p className="text-xs text-muted">
                Showing{" "}
                <span className="text-white">{TEAMS[displayTeam].name}</span>{" "}
                merch
              </p>
              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <span className="text-muted">Browse other team</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={browseOtherTeam}
                  onClick={() => setBrowseOtherTeam((v) => !v)}
                  className="relative h-6 w-11 rounded-full border border-navy-card bg-navy-card transition-colors"
                  style={
                    browseOtherTeam
                      ? { backgroundColor: TEAMS[otherTeam].color }
                      : undefined
                  }
                >
                  <span
                    className={`absolute top-0.5 size-5 rounded-full bg-white transition-transform ${
                      browseOtherTeam ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
                <span className="text-white">{TEAMS[otherTeam].name}</span>
              </label>
            </div>

            <div className="space-y-4">
              {visibleProducts.map((product) => (
                <MerchAddonCard
                  key={product.id}
                  product={product}
                  quantity={getQuantity(product.id)}
                  showDateTime={showDateTime}
                  onQuantityChange={(qty) => setProductQuantity(product.id, qty)}
                />
              ))}
            </div>
          </div>

          <aside className="order-1 w-full shrink-0 lg:order-2 lg:w-[360px]">
            <CheckoutOrderSummary
              team={orderTeam}
              dateLabel={dateLabel}
              time={order.time}
              stageLabel={stageLabel}
              teamName={orderConfig.name}
              seats={order.seats}
              merch={order.merch}
              accentColor={config.color}
              onRemoveMerch={removeMerchItem}
              onClearMerch={handleClearMerch}
              canContinue={order.seats.length > 0 && !showExpiredModal}
            />

            <SeatHoldCountdown
              secondsRemaining={secondsRemaining}
              accentColor={config.color}
            />

            <Link
              href={`/tickets/seats?team=${order.team}&year=${order.year}&month=${order.month}&day=${order.day}&time=${encodeURIComponent(order.time)}${order.showId ? `&showId=${order.showId}` : ""}`}
              className="mt-3 block text-center text-[10px] text-muted transition-colors hover:text-white"
            >
              ← Change seats
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
