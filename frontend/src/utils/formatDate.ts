export function formatDate(dateStr: string): string {
  return dateStr.split('-').reverse().join('/');
}
