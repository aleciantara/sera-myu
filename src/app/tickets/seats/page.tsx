"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTeam } from "@/context/TeamContext";
import SeatMap from "@/components/SeatMap";
import { SeatHoldCountdown } from "@/components/SeatHoldCountdown";
import { TransactionExpiredModal } from "@/components/TransactionExpiredModal";
import { useSeatHoldTimer } from "@/hooks/useSeatHoldTimer";
import {
  apiGetSessionHoldStatus,
  apiHoldSeat,
  apiRefreshSessionHolds,
  apiReleaseSeatHold,
  apiReleaseSessionHolds,
} from "@/lib/seat-hold-client";
import {
  clearTicketOrder,
  getOrCreateSessionId,
  loadTicketOrder,
  saveTicketOrder,
} from "@/lib/order-storage";
import {
  VENUE_SEAT_COUNT,
  VENUE_SLOTS,
  ZONE_LABELS,
  ZONE_ROW_RANGE,
} from "@/lib/venue-layout";
import {
  TEAMS,
  ZONE_PRICES,
  MAX_TICKETS_PER_ORDER,
  SEAT_HOLD_MINUTES,
  type Seat,
  type SeatZone,
  type TeamId,
  type TicketOrder,
} from "@/types";

async function applyBlockedSeats(
  showId: string,
  sessionId: string,
  seats: Seat[]
): Promise<Seat[]> {
  if (!sessionId) return seats;
  try {
    const res = await fetch(
      `/api/shows/${showId}/seats/holds?sessionId=${encodeURIComponent(sessionId)}&blocked=1`
    );
    if (!res.ok) return seats;
    const json = (await res.json()) as { blockedSeatIds?: string[] };
    const blocked = new Set(json.blockedSeatIds ?? []);
    if (blocked.size === 0) return seats;
    return seats.map((seat) =>
      blocked.has(seat.id) ? { ...seat, isHeld: true } : seat
    );
  } catch {
    return seats;
  }
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function buildDateKey(year: number, month: number, day: number) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function generateMockSeats(): Seat[] {
  return VENUE_SLOTS.map((slot) => {
    // Deterministic scatter of sold seats so the map is stable across renders.
    const hash = (slot.row.charCodeAt(0) * 37 + slot.number * 17) % 100;

    return {
      id: slot.key,
      row: slot.row,
      number: slot.number,
      zone: slot.zone,
      price: ZONE_PRICES[slot.zone],
      isTaken: hash < 17,
    };
  });
}

export default function SeatsPage() {
  const { config, team } = useTeam();
  const sp = useSearchParams();

  const [sessionId, setSessionId] = useState<string>("");
  const [showId, setShowId] = useState<string | null>(null);
  const [seats, setSeats] = useState<Seat[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [activeZone, setActiveZone] = useState<SeatZone | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<number | null>(null);
  const [showExpiredModal, setShowExpiredModal] = useState(false);

  useEffect(() => {
    setSessionId(getOrCreateSessionId());
  }, []);

  const requested = useMemo(() => {
    const reqTeam = sp.get("team");
    const year = Number(sp.get("year") ?? "");
    const month = Number(sp.get("month") ?? "");
    const day = Number(sp.get("day") ?? "");
    const time = sp.get("time");
    const requestedShowId = sp.get("showId");

    return {
      requestedShowId: requestedShowId ?? null,
      reqTeam: (reqTeam ?? team) as string,
      year: Number.isFinite(year) ? year : 2026,
      month: Number.isFinite(month) ? month : 8,
      day: Number.isFinite(day) ? day : null,
      time: time ?? null,
    };
  }, [sp, team]);

  useEffect(() => {
    let cancelled = false;

    async function resolveShowId() {
      if (requested.requestedShowId) {
        setShowId(requested.requestedShowId);
        return;
      }
      if (!requested.day || !requested.time) return;

      try {
        const res = await fetch("/api/shows");
        if (!res.ok) throw new Error("Failed to fetch shows");
        const shows = (await res.json()) as Array<{
          id: string;
          team: string;
          date: string;
          time: string;
        }>;

        const wantedTeam = requested.reqTeam.toUpperCase();
        const dateKey = buildDateKey(
          requested.year,
          requested.month,
          requested.day
        );

        const match = shows.find((s) => {
          const showDateKey = new Date(s.date).toISOString().slice(0, 10);
          return (
            s.team?.toUpperCase?.() === wantedTeam &&
            showDateKey === dateKey &&
            s.time === requested.time
          );
        });

        if (!match) throw new Error("Show not found");
        if (!cancelled) setShowId(match.id);
      } catch {
        // Without DB access, seat page should still be usable for UI work.
        if (!cancelled) setShowId("mock");
      }
    }

    resolveShowId();
    return () => {
      cancelled = true;
    };
  }, [requested]);

  useEffect(() => {
    let cancelled = false;

    async function loadSeats() {
      if (!showId || !sessionId) return;
      const currentShowId = showId;

      setLoadError(null);
      setSeats(null);
      setActiveZone(null);

      async function finishLoad(loaded: Seat[]) {
        const withHolds = await applyBlockedSeats(
          currentShowId,
          sessionId,
          loaded
        );
        if (cancelled) return;

        setSeats(withHolds);

        const status = await apiGetSessionHoldStatus(currentShowId, sessionId);
        if (status.valid && status.seatIds.length > 0) {
          setSelectedSeatIds(status.seatIds);
          setHoldExpiresAt(status.expiresAt);
          return;
        }

        const order = loadTicketOrder();
        if (
          order &&
          order.sessionId === sessionId &&
          (order.showId === currentShowId ||
            (currentShowId === "mock" && order.showId === "mock"))
        ) {
          setSelectedSeatIds(order.seats.map((s) => s.id));
          setHoldExpiresAt(order.holdExpiresAt ?? null);
        } else {
          setSelectedSeatIds([]);
          setHoldExpiresAt(null);
        }
      }

      if (currentShowId === "mock") {
        await finishLoad(generateMockSeats());
        return;
      }

      try {
        const res = await fetch(
          `/api/shows/${currentShowId}/seats?sessionId=${encodeURIComponent(sessionId)}`
        );
        if (!res.ok) throw new Error("Failed to fetch seats");
        const json = await res.json();
        await finishLoad((json.seats ?? []) as Seat[]);
      } catch {
        if (!cancelled) {
          setLoadError("Could not load seat data. Using mock seats.");
          await finishLoad(generateMockSeats());
        }
      }
    }

    loadSeats();
    return () => {
      cancelled = true;
    };
  }, [showId, sessionId]);

  const reloadSeats = useCallback(async () => {
    if (!showId || !sessionId) return;

    if (showId === "mock") {
      const withHolds = await applyBlockedSeats(
        showId,
        sessionId,
        generateMockSeats()
      );
      setSeats(withHolds);
      return;
    }

    try {
      const res = await fetch(
        `/api/shows/${showId}/seats?sessionId=${encodeURIComponent(sessionId)}`
      );
      if (!res.ok) throw new Error("Failed to fetch seats");
      const json = await res.json();
      setSeats((json.seats ?? []) as Seat[]);
    } catch {
      const withHolds = await applyBlockedSeats(
        showId,
        sessionId,
        generateMockSeats()
      );
      setSeats(withHolds);
    }
  }, [showId, sessionId]);

  useEffect(() => {
    if (!seats || !showId || !sessionId) return;
    const id = window.setInterval(() => {
      void reloadSeats();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [seats, showId, sessionId, reloadSeats]);

  const selectedSeats = useMemo(() => {
    if (!seats) return [];
    const set = new Set(selectedSeatIds);
    return seats.filter((s) => set.has(s.id));
  }, [seats, selectedSeatIds]);

  const availableByZone = useMemo(() => {
    if (!seats) return { S: 0, A: 0, B: 0 };
    const selected = new Set(selectedSeatIds);
    const counts: Record<SeatZone, number> = { S: 0, A: 0, B: 0 };
    for (const seat of seats) {
      if (seat.isTaken || seat.isHeld) continue;
      if (selected.has(seat.id)) continue;
      counts[seat.zone]++;
    }
    return counts;
  }, [seats, selectedSeatIds]);

  const subtotal = useMemo(() => {
    return selectedSeats.reduce((sum, s) => sum + s.price, 0);
  }, [selectedSeats]);

  const showSummary = useMemo(() => {
    const teamId = requested.reqTeam.toLowerCase() as TeamId;
    const showConfig = TEAMS[teamId] ?? TEAMS[team];
    const stageLabel = showConfig.stage.split(" — ")[0];
    const dateLabel =
      requested.day !== null
        ? new Date(
            requested.year,
            requested.month - 1,
            requested.day
          ).toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })
        : null;

    return {
      dateLabel,
      time: requested.time,
      stageLabel,
      teamName: showConfig.name,
    };
  }, [requested, team]);

  const canSelectMore = selectedSeatIds.length < MAX_TICKETS_PER_ORDER;

  const handleHoldExpire = useCallback(async () => {
    if (showId && sessionId) {
      await apiReleaseSessionHolds(showId, sessionId);
    }
    setSelectedSeatIds([]);
    setHoldExpiresAt(null);
    clearTicketOrder();
    setShowExpiredModal(true);
    await reloadSeats();
  }, [showId, sessionId, reloadSeats]);

  const handleHoldLost = useCallback((remainingSeatIds: string[]) => {
    setSelectedSeatIds(remainingSeatIds);
    if (remainingSeatIds.length === 0) {
      setHoldExpiresAt(null);
    }
    void reloadSeats();
  }, [reloadSeats]);

  const { secondsRemaining, setExpiresAt: setTimerExpiresAt } = useSeatHoldTimer({
    showId,
    sessionId,
    seatIds: selectedSeatIds,
    holdExpiresAt,
    enabled: selectedSeatIds.length > 0 && !showExpiredModal,
    onExpire: () => void handleHoldExpire(),
    onHoldLost: handleHoldLost,
  });

  const handleReloadAfterExpire = () => {
    setShowExpiredModal(false);
  };

  const buildTicketOrder = (): TicketOrder | null => {
    if (selectedSeats.length === 0 || !requested.day || !requested.time) {
      return null;
    }
    const teamId = requested.reqTeam.toLowerCase() as TeamId;
    const existing = typeof window !== "undefined"
      ? localStorage.getItem("sera-myu-ticket-order")
      : null;
    let existingMerch: TicketOrder["merch"] = [];
    if (existing) {
      try {
        existingMerch = (JSON.parse(existing) as TicketOrder).merch ?? [];
      } catch {
        existingMerch = [];
      }
    }

    return {
      showId,
      team: TEAMS[teamId] ? teamId : team,
      year: requested.year,
      month: requested.month,
      day: requested.day,
      time: requested.time,
      seats: selectedSeats.map((s) => ({
        id: s.id,
        row: s.row,
        number: s.number,
        zone: s.zone,
        price: s.price,
      })),
      merch: existingMerch,
      sessionId,
      holdExpiresAt: holdExpiresAt ?? undefined,
    };
  };

  const handleContinueToMerch = async () => {
    let expires = holdExpiresAt;
    if (showId && sessionId && selectedSeatIds.length > 0) {
      const result = await apiRefreshSessionHolds(
        showId,
        sessionId,
        selectedSeatIds
      );
      if (result.ok) {
        expires = result.expiresAt;
        setHoldExpiresAt(result.expiresAt);
        setTimerExpiresAt(result.expiresAt);
      }
    }
    const order = buildTicketOrder();
    if (order) {
      saveTicketOrder({ ...order, holdExpiresAt: expires ?? undefined });
    }
  };

  const merchHref =
    requested.day && requested.time
      ? `/tickets/merch?team=${requested.reqTeam}&year=${requested.year}&month=${requested.month}&day=${requested.day}&time=${encodeURIComponent(requested.time)}${showId ? `&showId=${showId}` : ""}`
      : "/tickets/merch";

  const toggleSeat = async (seat: Seat) => {
    if (seat.isTaken || seat.isHeld || !showId || !sessionId) return;

    const isSelected = selectedSeatIds.includes(seat.id);
    if (isSelected) {
      await apiReleaseSeatHold(showId, seat.id, sessionId);
      const nextIds = selectedSeatIds.filter((id) => id !== seat.id);
      setSelectedSeatIds(nextIds);
      if (nextIds.length === 0) {
        setHoldExpiresAt(null);
      }
      return;
    }

    if (!canSelectMore) {
      alert(`Max ${MAX_TICKETS_PER_ORDER} seats per order`);
      return;
    }

    const result = await apiHoldSeat(showId, seat.id, sessionId);
    if (!result.ok) {
      alert("That seat was just taken by another session.");
      await reloadSeats();
      return;
    }

    setHoldExpiresAt(result.expiresAt);
    setTimerExpiresAt(result.expiresAt);
    setSelectedSeatIds((prev) =>
      prev.includes(seat.id) ? prev : [...prev, seat.id]
    );
  };

  if (!seats) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
        <div className="text-sm text-muted">{loadError ?? "Loading seats..."}</div>
        <div className="mt-4 text-[10px] text-muted">
          Tip: DB might be offline; UI will use mock seats.
        </div>
        <Link
          href="/calendar"
          className="mt-6 text-xs text-muted hover:text-white"
        >
          ← Back to calendar
        </Link>
      </div>
    );
  }

  const zonesInOrder: SeatZone[] = ["S", "A", "B"];

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col">
      <TransactionExpiredModal
        open={showExpiredModal}
        onReload={handleReloadAfterExpire}
      />
      <div className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-4 md:px-8">
        <nav className="mb-4 flex gap-2 text-[10px] uppercase tracking-label text-muted">
          <span className="text-white">Date &amp; time ✓</span>
          <span>→</span>
          <span style={{ color: config.color }}>Seats (active)</span>
          <span>→</span>
          <span>Merch add-ons</span>
          <span>→</span>
          <span>Checkout</span>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
          <div className="flex-1 rounded-lg border border-navy-card bg-navy-surface p-5">
            <SeatMap
              seats={seats}
              selectedSeatIds={selectedSeatIds}
              accent={config.color}
              activeZone={activeZone}
              onToggle={(seat) => void toggleSeat(seat)}
            />

            <div className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-[14px] rounded-[3px] border"
                  style={{
                    backgroundColor: `${config.color}18`,
                    borderColor: `${config.color}88`,
                  }}
                />
                Premium
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-[14px] rounded-[3px] border border-[#8888AA66] bg-[#8888AA14]" />
                Standard
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-[14px] rounded-[3px] border border-navy-card bg-navy-card/10" />
                Rear
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-[14px] rounded-[3px]"
                  style={{ backgroundColor: config.color }}
                />
                Your pick
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-[14px] rounded-[3px] border border-dashed border-gold/80 bg-gold/10" />
                Held
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-[14px] rounded-[3px] bg-navy-card opacity-35" />
                Taken
              </span>
              <span className="ml-1 border-l border-navy-card pl-4">
                {VENUE_SEAT_COUNT} seats · rows A–M
              </span>
            </div>
          </div>

          <aside className="w-full lg:w-[360px]">
            <div className="rounded-lg border border-navy-card bg-navy-surface p-4">
              <h3 className="mb-2 text-xs uppercase tracking-label text-muted">
                Performance
              </h3>
              {showSummary.dateLabel ? (
                <>
                  <p className="text-sm font-medium text-white">
                    {showSummary.dateLabel}
                  </p>
                  {showSummary.time && (
                    <p className="mt-0.5 font-display text-lg font-semibold text-white">
                      {showSummary.time}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-muted">Date not selected</p>
              )}
              <p className="mt-2 text-xs text-muted">
                {showSummary.stageLabel} · {showSummary.teamName}
              </p>
            </div>

            <div className="mt-4 rounded-lg border border-navy-card bg-navy-surface p-4">
              <h3 className="mb-3 text-xs uppercase tracking-label text-muted">
                Seat zones
              </h3>

              <div className="space-y-3">
                {zonesInOrder.map((z) => {
                  const count = availableByZone[z];
                  return (
                    <button
                      key={z}
                      type="button"
                      onClick={() =>
                        setActiveZone((prev) => (prev === z ? null : z))
                      }
                      className="w-full rounded-lg border bg-navy-card/10 p-3 text-left"
                      style={{
                        borderColor:
                          activeZone === z ? `${config.color}` : `#2A2A44`,
                      }}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-label text-muted">
                            {z} — {ZONE_LABELS[z]}
                          </div>
                          <div
                            className="mt-1 text-sm font-medium"
                            style={{ color: config.color }}
                          >
                            ¥{ZONE_PRICES[z].toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right text-[10px] text-muted">
                          <div>{ZONE_ROW_RANGE[z]}</div>
                          <div className="mt-0.5">{count} seats available</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-navy-card bg-navy-surface p-4">
              <h3 className="mb-3 text-xs uppercase tracking-label text-muted">
                Selected seats
              </h3>

              {selectedSeats.length === 0 ? (
                <p className="text-xs text-muted">
                  Pick seats from the map (max {MAX_TICKETS_PER_ORDER})
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedSeats.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => void toggleSeat(s)}
                      className="w-full rounded-lg border border-navy-card bg-navy-card/5 p-3 text-left transition-colors hover:border-muted/60"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium text-white">
                            Row {s.row} · Seat {s.number}
                          </p>
                          <p className="mt-0.5 text-[10px] text-muted">
                            {s.zone} zone
                          </p>
                        </div>
                        <div className="text-right">
                          <p
                            className="text-[12px] font-medium"
                            style={{ color: config.color }}
                          >
                            ¥{s.price.toLocaleString()}
                          </p>
                          <p className="text-[10px] text-muted">Remove</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4 border-t border-navy-card pt-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Tickets</span>
                  <span className="text-white">{selectedSeats.length}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-muted">
                  <span>Subtotal</span>
                  <span className="text-white">
                    ¥{subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-muted">Total</span>
                  <span
                    className="font-display font-semibold"
                    style={{ color: config.color }}
                  >
                    ¥{subtotal.toLocaleString()}
                  </span>
                </div>

                <Link
                  href={merchHref}
                  onClick={() => void handleContinueToMerch()}
                  aria-disabled={selectedSeats.length === 0}
                  className={`mt-4 block w-full rounded px-4 py-2.5 text-center text-xs font-medium uppercase tracking-label text-navy transition-opacity ${
                    selectedSeats.length === 0
                      ? "pointer-events-none opacity-50"
                      : "opacity-100 hover:opacity-90"
                  }`}
                  style={{ backgroundColor: config.color }}
                >
                  Continue to merch →
                </Link>

                <SeatHoldCountdown
                  secondsRemaining={
                    selectedSeats.length > 0 ? secondsRemaining : null
                  }
                  accentColor={config.color}
                />

                <p className="mt-3 text-center text-[10px] text-muted">
                  Seats held for {SEAT_HOLD_MINUTES} mins after selection
                </p>
              </div>
            </div>

            {loadError && (
              <p className="mt-3 text-center text-[10px] text-muted">
                {loadError}
              </p>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
