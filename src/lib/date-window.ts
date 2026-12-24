export function tehranDateWindow(from: string | null, to: string | null) {
  const parse = (value: string | null) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split("-").map(Number);
    const utc = Date.UTC(year, month - 1, day);
    const date = new Date(utc);
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? utc : null;
  };
  const startDay = parse(from);
  const endDay = parse(to) ?? startDay;
  const offsetMs = 210 * 60_000;
  return {
    start: startDay === null ? "" : new Date(startDay - offsetMs).toISOString(),
    end: endDay === null ? "" : new Date(endDay + 86_400_000 - offsetMs).toISOString(),
  };
}
