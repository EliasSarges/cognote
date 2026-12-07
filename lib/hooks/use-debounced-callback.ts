import { useCallback, useEffect, useRef } from "react";

/**
 * Delays `fn` until calls stop for `delay` ms. A call still pending when the
 * component unmounts runs right away, so leaving a note never drops an edit.
 */
export const useDebouncedCallback = <A extends unknown[]>(
  fn: (...args: A) => void,
  delay: number,
) => {
  const fnRef = useRef(fn);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingArgs = useRef<A | null>(null);

  useEffect(() => {
    fnRef.current = fn;
  });

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;

    const args = pendingArgs.current;
    pendingArgs.current = null;
    if (args) fnRef.current(...args);
  }, []);

  useEffect(() => flush, [flush]);

  return useCallback(
    (...args: A) => {
      pendingArgs.current = args;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [delay, flush],
  );
};
