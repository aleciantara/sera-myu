export interface HoldSeatResult {
  ok: boolean;
  expiresAt: number;
}

export interface SessionHoldStatus {
  seatIds: string[];
  expiresAt: number | null;
  valid: boolean;
}

export interface RefreshHoldsResult {
  ok: boolean;
  expiresAt: number;
  seatIds: string[];
}

export async function apiHoldSeat(
  showId: string,
  seatId: string,
  sessionId: string
): Promise<HoldSeatResult> {
  const res = await fetch(`/api/shows/${showId}/seats/hold`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seatId, sessionId }),
  });
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as { expiresAt?: number };
    return { ok: false, expiresAt: json.expiresAt ?? Date.now() };
  }
  return (await res.json()) as HoldSeatResult;
}

export async function apiReleaseSeatHold(
  showId: string,
  seatId: string,
  sessionId: string
): Promise<void> {
  await fetch(`/api/shows/${showId}/seats/hold`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seatId, sessionId }),
  });
}

export async function apiReleaseSessionHolds(
  showId: string,
  sessionId: string
): Promise<void> {
  await fetch(`/api/shows/${showId}/seats/holds`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  });
}

export async function apiRefreshSessionHolds(
  showId: string,
  sessionId: string,
  seatIds: string[]
): Promise<RefreshHoldsResult> {
  const res = await fetch(`/api/shows/${showId}/seats/holds`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, seatIds }),
  });
  if (!res.ok) {
    return { ok: false, expiresAt: Date.now(), seatIds: [] };
  }
  return (await res.json()) as RefreshHoldsResult;
}

export async function apiGetSessionHoldStatus(
  showId: string,
  sessionId: string
): Promise<SessionHoldStatus> {
  const res = await fetch(
    `/api/shows/${showId}/seats/holds?sessionId=${encodeURIComponent(sessionId)}`
  );
  if (!res.ok) {
    return { seatIds: [], expiresAt: null, valid: false };
  }
  return (await res.json()) as SessionHoldStatus;
}
