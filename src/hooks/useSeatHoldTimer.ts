"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  apiGetSessionHoldStatus,
  apiRefreshSessionHolds,
} from "@/lib/seat-hold-client";

const REFRESH_INTERVAL_MS = 2 * 60 * 1000;
const VERIFY_INTERVAL_MS = 30 * 1000;

interface UseSeatHoldTimerOptions {
  showId: string | null;
  sessionId: string;
  seatIds: string[];
  holdExpiresAt: number | null;
  enabled?: boolean;
  onExpire: () => void;
  onHoldLost?: (remainingSeatIds: string[]) => void;
}

export function useSeatHoldTimer({
  showId,
  sessionId,
  seatIds,
  holdExpiresAt,
  enabled = true,
  onExpire,
  onHoldLost,
}: UseSeatHoldTimerOptions) {
  const [expiresAt, setExpiresAt] = useState<number | null>(holdExpiresAt);
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const expiredRef = useRef(false);

  const onExpireRef = useRef(onExpire);
  const onHoldLostRef = useRef(onHoldLost);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    onHoldLostRef.current = onHoldLost;
  }, [onHoldLost]);

  useEffect(() => {
    expiredRef.current = false;
    setIsExpired(false);
    setExpiresAt(holdExpiresAt);
  }, [holdExpiresAt, showId, sessionId]);

  const triggerExpire = useCallback(() => {
    if (expiredRef.current) return;
    expiredRef.current = true;
    setIsExpired(true);
    setSecondsRemaining(0);
    onExpireRef.current();
  }, []);

  const refreshHolds = useCallback(async () => {
    if (!showId || !sessionId || seatIds.length === 0 || expiredRef.current) {
      return;
    }

    const result = await apiRefreshSessionHolds(showId, sessionId, seatIds);
    if (!result.ok || result.seatIds.length === 0) {
      triggerExpire();
      return;
    }

    setExpiresAt(result.expiresAt);
    if (result.seatIds.length < seatIds.length) {
      onHoldLostRef.current?.(result.seatIds);
    }
  }, [showId, sessionId, seatIds, triggerExpire]);

  const verifyHolds = useCallback(async () => {
    if (!showId || !sessionId || seatIds.length === 0 || expiredRef.current) {
      return;
    }

    const status = await apiGetSessionHoldStatus(showId, sessionId);
    if (!status.valid || status.seatIds.length === 0) {
      triggerExpire();
      return;
    }

    if (status.expiresAt) {
      setExpiresAt(status.expiresAt);
    }

    if (status.seatIds.length < seatIds.length) {
      onHoldLostRef.current?.(status.seatIds);
    }
  }, [showId, sessionId, seatIds, triggerExpire]);

  useEffect(() => {
    if (!enabled || !expiresAt) {
      setSecondsRemaining(null);
      return;
    }

    const tick = () => {
      const remaining = Math.ceil((expiresAt - Date.now()) / 1000);
      if (remaining <= 0) {
        triggerExpire();
        return;
      }
      setSecondsRemaining(remaining);
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [enabled, expiresAt, triggerExpire]);

  useEffect(() => {
    if (!enabled || !showId || !sessionId || seatIds.length === 0) return;

    const refreshId = window.setInterval(() => {
      void refreshHolds();
    }, REFRESH_INTERVAL_MS);

    const verifyId = window.setInterval(() => {
      void verifyHolds();
    }, VERIFY_INTERVAL_MS);

    return () => {
      window.clearInterval(refreshId);
      window.clearInterval(verifyId);
    };
  }, [enabled, showId, sessionId, seatIds, refreshHolds, verifyHolds]);

  return {
    expiresAt,
    setExpiresAt,
    secondsRemaining,
    isExpired,
    refreshHolds,
  };
}
