const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Short wait until `due`, as the answer buttons and the exercise list show it:
 * "agora", "10 min", "3 h", "4 d", "2 meses", "1,5 anos".
 */
export const formatInterval = (due: string | Date, now = Date.now()) => {
  const ms = new Date(due).getTime() - now;

  if (ms <= 0) return "agora";
  // At least "1 min": previews are computed when the queue loads, so a "1 min" answer is a few
  // seconds shorter by the time it is read.
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))} min`;
  if (ms < DAY) return `${Math.round(ms / HOUR)} h`;

  const days = ms / DAY;
  if (days < 30) return `${Math.round(days)} d`;
  if (days < 365) {
    const months = Math.round(days / 30);
    return `${months} ${months === 1 ? "mês" : "meses"}`;
  }

  const years = Math.round((days / 365) * 10) / 10;
  return `${years.toLocaleString("pt-BR")} ${years === 1 ? "ano" : "anos"}`;
};

/** Whether `due` has passed: the exercise is in the review queue. */
export const isDue = (due: string | Date, now = Date.now()) => new Date(due).getTime() <= now;
