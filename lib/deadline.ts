const HONG_KONG = "Asia/Hong_Kong";

export function deadlineInputValue(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: HONG_KONG,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  const year = read("year");
  const month = read("month");
  const day = read("day");
  const hour = read("hour");
  const minute = read("minute");
  if (!year || !month || !day || !hour || !minute) return "";
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function deadlineFromInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(`${trimmed}:00+08:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

const LOCAL_DEADLINE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/;

export function readDeadline(value: unknown): { deadlineAt: string | null; error?: string } {
  if (value == null || value === "") return { deadlineAt: null };
  const raw = String(value).trim();
  // 與 deadlineFromInput 一致：無時區的 datetime-local 視為香港時間。
  const date = LOCAL_DEADLINE.test(raw)
    ? new Date(`${raw.length === 16 ? `${raw}:00` : raw}+08:00`)
    : new Date(raw);
  if (Number.isNaN(date.getTime())) return { deadlineAt: null, error: "截止時間不正確" };
  return { deadlineAt: date.toISOString() };
}
