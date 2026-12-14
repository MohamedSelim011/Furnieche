import { APP_TIME_ZONE } from "@/lib/utils";

const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: APP_TIME_ZONE });
const keyFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: APP_TIME_ZONE });
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: APP_TIME_ZONE });

/** Groups items (already sorted newest first) under month headings, e.g. "December 2026". */
export function groupByMonth<T>(items: T[], dateOf: (item: T) => Date) {
  const groups: { key: string; label: string; items: T[] }[] = [];
  for (const item of items) {
    const d = dateOf(item);
    const key = keyFmt.format(d);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(item);
    else groups.push({ key, label: monthFmt.format(d), items: [item] });
  }
  return groups;
}

/** "Mon, 14 Dec" */
export function dayLabel(d: Date) {
  return dayFmt.format(d);
}
