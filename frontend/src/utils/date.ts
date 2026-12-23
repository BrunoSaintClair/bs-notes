export function formatDate(dateStr: string): string {
  return dateStr.split('-').reverse().join('/');
}

/** Data de hoje no fuso do navegador (toISOString usaria UTC e viraria o dia às 21h). */
export function todayLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
