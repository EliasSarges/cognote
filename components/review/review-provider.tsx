"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { exercisesApi } from "@/lib/api/exercises-api";

/** Cards become due as time passes, so the count is fetched again now and then. */
const REFRESH_EVERY_MS = 5 * 60_000;

type ReviewContextValue = {
  /** Exercises due now; null until the first fetch answers. */
  dueCount: number | null;
  /** Fetches the count again; call after creating, deleting or answering exercises. */
  refreshDueCount: () => Promise<void>;
};

const ReviewContext = createContext<ReviewContextValue | null>(null);

export const ReviewProvider = ({ children }: PropsWithChildren) => {
  const [dueCount, setDueCount] = useState<number | null>(null);

  const refreshDueCount = useCallback(async () => {
    try {
      setDueCount((await exercisesApi.dueCount()).count);
    } catch {
      // A count is a hint; the lesson screen reports real errors. Keep the last value.
    }
  }, []);

  useEffect(() => {
    // Initial fetch; state is set only after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshDueCount();

    const timer = setInterval(() => void refreshDueCount(), REFRESH_EVERY_MS);
    const onFocus = () => void refreshDueCount();
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshDueCount]);

  const value = useMemo(() => ({ dueCount, refreshDueCount }), [dueCount, refreshDueCount]);

  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
};

export const useReview = () => {
  const context = useContext(ReviewContext);
  if (!context) throw new Error("useReview must be used inside ReviewProvider.");
  return context;
};
