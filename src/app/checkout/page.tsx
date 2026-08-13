"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckoutOrderSummary } from "@/components/CheckoutOrderSummary";
import { SeatHoldCountdown } from "@/components/SeatHoldCountdown";
import { TransactionExpiredModal } from "@/components/TransactionExpiredModal";
import { useSeatHoldTimer } from "@/hooks/useSeatHoldTimer";
import { useTeam } from "@/context/TeamContext";
import { apiReleaseSessionHolds } from "@/lib/seat-hold-client";
import {
  clearTicketOrder,
  getOrCreateSessionId,
  loadTicketOrder,
} from "@/lib/order-storage";
import { TEAMS, type TicketOrder } from "@/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { config } = useTeam();
  const [order, setOrder] = useState<TicketOrder | null>(null);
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

  if (!hydrated || !order) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted">
        Loading checkout...
      </div>
    );
  }

  const orderConfig = TEAMS[order.team];
  const stageLabel = orderConfig.stage.split(" — ")[0];
  const dateLabel = new Date(
    order.year,
    order.month - 1,
    order.day
  ).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <TransactionExpiredModal
        open={showExpiredModal}
        onReload={handleReloadAfterExpire}
      />

      <nav className="mb-6 flex flex-wrap gap-2 text-[10px] uppercase tracking-label text-muted">
        <span className="text-white">Date &amp; time ✓</span>
        <span>→</span>
        <span className="text-white">Seats ✓</span>
        <span>→</span>
        <span className="text-white">Merch ✓</span>
        <span>→</span>
        <span style={{ color: config.color }}>Checkout (active)</span>
      </nav>

      <h1 className="mb-6 font-display text-2xl font-medium tracking-display">
        Checkout
      </h1>

      <CheckoutOrderSummary
        team={order.team}
        dateLabel={dateLabel}
        time={order.time}
        stageLabel={stageLabel}
        teamName={orderConfig.name}
        seats={order.seats}
        merch={order.merch}
        accentColor={config.color}
        onRemoveMerch={() => {}}
        onClearMerch={() => {}}
        continueLabel="Pay with Stripe"
        canContinue={false}
        readOnly
        skipHref="/tickets/merch"
        skipLabel="← Back to merch add-ons"
      />

      <SeatHoldCountdown
        secondsRemaining={secondsRemaining}
        accentColor={config.color}
      />

      <p className="mt-4 text-center text-xs text-muted">
        Stripe payment integration coming soon.
      </p>

      <Link
        href="/tickets/merch"
        className="mt-3 block text-center text-[10px] text-muted transition-colors hover:text-white"
      >
        ← Edit add-ons
      </Link>
    </div>
  );
}
