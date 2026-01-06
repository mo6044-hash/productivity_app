/**
 * Date utility functions for timezone-aware operations
 */

export function toUTC(date: Date | string): Date {
  if (typeof date === 'string') {
    return new Date(date);
  }
  return date;
}

export function formatDateForInput(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function parseOffset(baseDate: Date, offset: string): Date | null {
  const match = offset.match(/^(\d+)([dhms])$/);
  if (!match) return null;

  const value = parseInt(match[1]);
  const unit = match[2];
  const result = new Date(baseDate);

  switch (unit) {
    case 'd':
      result.setDate(result.getDate() - value);
      break;
    case 'h':
      result.setHours(result.getHours() - value);
      break;
    case 'm':
      result.setMinutes(result.getMinutes() - value);
      break;
    case 's':
      result.setSeconds(result.getSeconds() - value);
      break;
    default:
      return null;
  }

  return result;
}

