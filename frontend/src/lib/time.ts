const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const now = Date.now();
  const diff = now - date.getTime();

  if (diff < MINUTE) return "Just now";

  if (diff < HOUR) {
    const mins = Math.floor(diff / MINUTE);
    return `${mins} minute${mins !== 1 ? "s" : ""} ago`;
  }

  if (diff < DAY) {
    const hrs = Math.floor(diff / HOUR);
    return `${hrs} hour${hrs !== 1 ? "s" : ""} ago`;
  }

  if (diff < 7 * DAY) {
    return date.toLocaleDateString(undefined, { weekday: "long" }) +
      " at " +
      date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }) +
    " at " +
    date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
