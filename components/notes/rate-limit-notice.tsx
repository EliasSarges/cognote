"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Alert, Snackbar } from "@mui/material";
import { getBlockedUntil, secondsUntilUnblocked, subscribeRateLimit } from "@/lib/api/rate-limit";

/** Shown while requests are paused after a 429, counting down to when they resume. */
export const RateLimitNotice = () => {
  // 0 on the server: there is never a pause while rendering there.
  const blockedUntil = useSyncExternalStore(subscribeRateLimit, getBlockedUntil, () => 0);
  const [, setTick] = useState(0);

  // Re-renders once a second while a pause runs, and stops when it ends.
  useEffect(() => {
    if (secondsUntilUnblocked() === 0) return;
    const timer = setInterval(() => {
      setTick((tick) => tick + 1);
      if (secondsUntilUnblocked() === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [blockedUntil]);

  const seconds = blockedUntil > 0 ? secondsUntilUnblocked() : 0;

  return (
    <Snackbar open={seconds > 0} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
      <Alert severity="warning" variant="filled">
        Muitas requisições em pouco tempo. Tente novamente em {seconds}s.
      </Alert>
    </Snackbar>
  );
};
