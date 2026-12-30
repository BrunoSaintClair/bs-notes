export function formatDate(dateStr: string): string {
  return dateStr.split('-').reverse().join('/');
}

/** Data e hora de um instante enviado pela API, no fuso do navegador. */
export function formatDateTime(isoDate: string): string {
  return new Date(isoDate).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** Data de hoje no fuso do navegador (toISOString usaria UTC e viraria o dia às 21h). */
export function todayLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
