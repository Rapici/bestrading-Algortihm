/**
 * Sorts a time series ascending by `time` and drops duplicate timestamps,
 * keeping the last value seen for any repeated `time` (as it is presumed to
 * be the most recently registered one). Required before handing data to
 * lightweight-charts' `setData()`, which throws if a series isn't strictly
 * ascending/unique by time.
 */
export function sanitizeTimeSeries<T extends { time: number | string }>(items: T[]): T[] {
  const byTime = new Map<number | string, T>();
  for (const item of items) {
    byTime.set(item.time, item);
  }
  return Array.from(byTime.values()).sort((a, b) => {
    const at = typeof a.time === 'number' ? a.time : Date.parse(a.time);
    const bt = typeof b.time === 'number' ? b.time : Date.parse(b.time);
    return at - bt;
  });
}
