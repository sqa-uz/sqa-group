const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit" });

/** The year to greet with, or null outside the season: 20 December to 10 January in Tashkent, every year. */
export function newYear(now: Date): number | null {
  const [y, m, d] = fmt.format(now).split("-").map(Number);
  if (m === 12 && d >= 20) return y + 1;
  if (m === 1 && d <= 10) return y;
  return null;
}
