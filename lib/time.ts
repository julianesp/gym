// Fechas en hora de Colombia (UTC-5, sin horario de verano).
// D1 guarda `datetime('now')` en UTC con formato "YYYY-MM-DD HH:MM:SS".

export const CO_OFFSET_HOURS = 5;

/** Fecha de hoy en Colombia como "YYYY-MM-DD". */
export function todayInColombia(now: Date = new Date()): string {
  return new Date(now.getTime() - CO_OFFSET_HOURS * 3600_000).toISOString().slice(0, 10);
}

export function isValidDay(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`));
}

/** Rango UTC [inicio, fin) de un día de Colombia, en el formato de D1. */
export function colombiaDayRangeUtc(day: string): { start: string; end: string } {
  const start = new Date(Date.parse(`${day}T00:00:00Z`) + CO_OFFSET_HOURS * 3600_000);
  const end = new Date(start.getTime() + 24 * 3600_000);
  const fmt = (d: Date) => d.toISOString().slice(0, 19).replace("T", " ");
  return { start: fmt(start), end: fmt(end) };
}
