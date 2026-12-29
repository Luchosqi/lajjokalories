export type WeighIn = { date: string; kg: number };
const day = (date: string) => Date.parse(date + "T00:00:00Z") / 86400000;
export function weightTrend(rows: readonly WeighIn[], today: string) {
  const sums = new Map<string, { sum: number; count: number }>();
  for (const { date, kg } of rows) {
    if (
      date > today ||
      !Number.isFinite(kg) ||
      kg <= 0 ||
      !Number.isFinite(day(date))
    )
      continue;
    const group = sums.get(date) ?? { sum: 0, count: 0 };
    group.sum += kg;
    group.count++;
    sums.set(date, group);
  }
  const daily = Array.from(sums, ([date, { sum, count }]) => ({
    date,
    count,
    kg: sum / count,
    daysAgo: day(today) - day(date),
  })).sort((a, b) => b.daysAgo - a.daysAgo);
  function week(offset: number) {
    const points = daily.filter(
      (r) => r.daysAgo >= offset && r.daysAgo < offset + 7,
    );
    return {
      days: points.length,
      average: points.length
        ? points.reduce((sum, p) => sum + p.kg, 0) / points.length
        : null,
    };
  }
  const current = week(0),
    previous = week(7);
  const change =
    current.average !== null && previous.average !== null
      ? current.average - previous.average
      : null;
  return { daily, current, previous, change };
}
