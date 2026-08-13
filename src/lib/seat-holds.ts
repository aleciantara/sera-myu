import { redis } from "@/lib/redis";
import { SEAT_HOLD_MINUTES } from "@/types";

export const SEAT_HOLD_TTL_SECONDS = SEAT_HOLD_MINUTES * 60;
export const SEAT_HOLD_TTL_MS = SEAT_HOLD_TTL_SECONDS * 1000;

const SEAT_HOLD_PREFIX = "seat-hold:";
const SESSION_HOLDS_PREFIX = "session-holds:";

type MemoryHold = { sessionId: string; expiresAt: number };
type MemorySession = { seatIds: string[]; expiresAt: number };

const memorySeatHolds = new Map<string, MemoryHold>();
const memorySessions = new Map<string, MemorySession>();

function seatHoldKey(showId: string, seatId: string): string {
  return `${SEAT_HOLD_PREFIX}${showId}:${seatId}`;
}

function sessionHoldsKey(showId: string, sessionId: string): string {
  return `${SESSION_HOLDS_PREFIX}${showId}:${sessionId}`;
}

function memorySeatKey(showId: string, seatId: string): string {
  return `${showId}:${seatId}`;
}

function memorySessionKey(showId: string, sessionId: string): string {
  return `${showId}:${sessionId}`;
}

function expiresAtFromNow(): number {
  return Date.now() + SEAT_HOLD_TTL_MS;
}

function cleanExpiredMemory(): void {
  const now = Date.now();
  for (const [key, hold] of Array.from(memorySeatHolds.entries())) {
    if (hold.expiresAt <= now) memorySeatHolds.delete(key);
  }
  for (const [key, session] of Array.from(memorySessions.entries())) {
    if (session.expiresAt <= now) memorySessions.delete(key);
  }
}

async function readSessionSeatIds(
  showId: string,
  sessionId: string
): Promise<string[]> {
  if (redis) {
    const raw = await redis.get<string>(sessionHoldsKey(showId, sessionId));
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as { seatIds?: string[] };
      return parsed.seatIds ?? [];
    } catch {
      return [];
    }
  }

  cleanExpiredMemory();
  return memorySessions.get(memorySessionKey(showId, sessionId))?.seatIds ?? [];
}

async function writeSessionSeatIds(
  showId: string,
  sessionId: string,
  seatIds: string[],
  expiresAt: number
): Promise<void> {
  if (redis) {
    const ttlSeconds = Math.max(
      1,
      Math.ceil((expiresAt - Date.now()) / 1000)
    );
    await redis.set(
      sessionHoldsKey(showId, sessionId),
      JSON.stringify({ seatIds, expiresAt }),
      { ex: ttlSeconds }
    );
    return;
  }

  memorySessions.set(memorySessionKey(showId, sessionId), {
    seatIds,
    expiresAt,
  });
}

async function getSeatHolder(
  showId: string,
  seatId: string
): Promise<{ sessionId: string; expiresAt: number } | null> {
  if (redis) {
    const sessionId = await redis.get<string>(seatHoldKey(showId, seatId));
    if (!sessionId) return null;
    const ttl = await redis.ttl(seatHoldKey(showId, seatId));
    if (ttl <= 0) return null;
    return {
      sessionId,
      expiresAt: Date.now() + ttl * 1000,
    };
  }

  cleanExpiredMemory();
  const hold = memorySeatHolds.get(memorySeatKey(showId, seatId));
  if (!hold || hold.expiresAt <= Date.now()) return null;
  return hold;
}

export async function holdSeat(
  showId: string,
  seatId: string,
  sessionId: string
): Promise<{ ok: boolean; expiresAt: number }> {
  const expiresAt = expiresAtFromNow();
  const existing = await getSeatHolder(showId, seatId);

  if (existing && existing.sessionId !== sessionId) {
    return { ok: false, expiresAt: existing.expiresAt };
  }

  if (redis) {
    await redis.set(seatHoldKey(showId, seatId), sessionId, {
      ex: SEAT_HOLD_TTL_SECONDS,
    });
  } else {
    memorySeatHolds.set(memorySeatKey(showId, seatId), {
      sessionId,
      expiresAt,
    });
  }

  const seatIds = await readSessionSeatIds(showId, sessionId);
  if (!seatIds.includes(seatId)) {
    await writeSessionSeatIds(showId, sessionId, [...seatIds, seatId], expiresAt);
  } else {
    await writeSessionSeatIds(showId, sessionId, seatIds, expiresAt);
  }

  return { ok: true, expiresAt };
}

export async function releaseSeatHold(
  showId: string,
  seatId: string,
  sessionId: string
): Promise<void> {
  const existing = await getSeatHolder(showId, seatId);
  if (!existing || existing.sessionId !== sessionId) return;

  if (redis) {
    await redis.del(seatHoldKey(showId, seatId));
  } else {
    memorySeatHolds.delete(memorySeatKey(showId, seatId));
  }

  const seatIds = await readSessionSeatIds(showId, sessionId);
  const nextSeatIds = seatIds.filter((id) => id !== seatId);
  if (nextSeatIds.length === 0) {
    if (redis) {
      await redis.del(sessionHoldsKey(showId, sessionId));
    } else {
      memorySessions.delete(memorySessionKey(showId, sessionId));
    }
    return;
  }

  await writeSessionSeatIds(
    showId,
    sessionId,
    nextSeatIds,
    expiresAtFromNow()
  );
}

export async function releaseSessionHolds(
  showId: string,
  sessionId: string
): Promise<void> {
  const seatIds = await readSessionSeatIds(showId, sessionId);

  if (redis) {
    const pipeline = redis.pipeline();
    for (const seatId of seatIds) {
      pipeline.del(seatHoldKey(showId, seatId));
    }
    pipeline.del(sessionHoldsKey(showId, sessionId));
    await pipeline.exec();
  } else {
    for (const seatId of seatIds) {
      memorySeatHolds.delete(memorySeatKey(showId, seatId));
    }
    memorySessions.delete(memorySessionKey(showId, sessionId));
  }
}

export async function refreshSessionHolds(
  showId: string,
  sessionId: string,
  seatIds: string[]
): Promise<{ ok: boolean; expiresAt: number; seatIds: string[] }> {
  const expiresAt = expiresAtFromNow();
  const validSeatIds: string[] = [];

  for (const seatId of seatIds) {
    const existing = await getSeatHolder(showId, seatId);
    if (existing && existing.sessionId !== sessionId) {
      continue;
    }

    if (redis) {
      await redis.set(seatHoldKey(showId, seatId), sessionId, {
        ex: SEAT_HOLD_TTL_SECONDS,
      });
    } else {
      memorySeatHolds.set(memorySeatKey(showId, seatId), {
        sessionId,
        expiresAt,
      });
    }
    validSeatIds.push(seatId);
  }

  if (validSeatIds.length === 0) {
    if (redis) {
      await redis.del(sessionHoldsKey(showId, sessionId));
    } else {
      memorySessions.delete(memorySessionKey(showId, sessionId));
    }
    return { ok: false, expiresAt, seatIds: [] };
  }

  await writeSessionSeatIds(showId, sessionId, validSeatIds, expiresAt);
  return { ok: true, expiresAt, seatIds: validSeatIds };
}

export async function getSeatHoldMap(
  showId: string
): Promise<Map<string, string>> {
  const map = new Map<string, string>();

  if (redis) {
    const keys = await redis.keys(`${SEAT_HOLD_PREFIX}${showId}:*`);
    if (!keys.length) return map;

    const pipeline = redis.pipeline();
    for (const key of keys) {
      pipeline.get(key);
    }
    const holders = await pipeline.exec<(string | null)[]>();

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const sessionId = holders[i];
      if (!sessionId) continue;
      const seatId = key.slice(`${SEAT_HOLD_PREFIX}${showId}:`.length);
      map.set(seatId, sessionId);
    }
    return map;
  }

  cleanExpiredMemory();
  const prefix = `${showId}:`;
  for (const [key, hold] of Array.from(memorySeatHolds.entries())) {
    if (key.startsWith(prefix) && hold.expiresAt > Date.now()) {
      map.set(key.slice(prefix.length), hold.sessionId);
    }
  }
  return map;
}

export async function getSessionHoldStatus(
  showId: string,
  sessionId: string
): Promise<{ seatIds: string[]; expiresAt: number | null; valid: boolean }> {
  const seatIds = await readSessionSeatIds(showId, sessionId);
  if (seatIds.length === 0) {
    return { seatIds: [], expiresAt: null, valid: false };
  }

  let minExpiresAt = Number.POSITIVE_INFINITY;
  const stillHeld: string[] = [];

  for (const seatId of seatIds) {
    const holder = await getSeatHolder(showId, seatId);
    if (holder?.sessionId === sessionId) {
      stillHeld.push(seatId);
      minExpiresAt = Math.min(minExpiresAt, holder.expiresAt);
    }
  }

  if (stillHeld.length === 0) {
    return { seatIds: [], expiresAt: null, valid: false };
  }

  return {
    seatIds: stillHeld,
    expiresAt: minExpiresAt,
    valid: true,
  };
}

export async function getBlockedSeatIds(
  showId: string,
  sessionId: string
): Promise<string[]> {
  const holdMap = await getSeatHoldMap(showId);
  const blocked: string[] = [];
  for (const [seatId, holder] of Array.from(holdMap.entries())) {
    if (holder !== sessionId) blocked.push(seatId);
  }
  return blocked;
}
