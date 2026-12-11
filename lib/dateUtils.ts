/**
 * Pure date/time parsing helpers for ChargeGo booking strings.
 */

const MONTH_MAP: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Parses either "29 Jul 2026" or "2026-07-29" into a local Date at midnight.
 */
export function parseBookingDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();

  // ISO format YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    return new Date(year, month, day);
  }

  // Display format "29 Jul 2026"
  const parts = trimmed.split(/\s+/);
  if (parts.length === 3) {
    const day = Number(parts[0]);
    const month = MONTH_MAP[parts[1]];
    const year = Number(parts[2]);
    if (Number.isFinite(day) && month !== undefined && Number.isFinite(year)) {
      return new Date(year, month, day);
    }
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Formats a Date into the app's booking date format ("29 Jul 2026").
 */
export function formatBookingDate(date: Date): string {
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Parses time slot strings like "2:00 PM", "2:30 PM", or "2:00 PM – 3:00 PM"
 * into 24-hour integer hour (0-23) and minute (0-59).
 */
export function parseTimeSlotStart(timeSlot?: string): { hour: number; minute: number } | null {
  if (!timeSlot) return null;
  const startPart = timeSlot.split(/[–-]/)[0]?.trim();
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(startPart || '');
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const ampm = match[3].toUpperCase();

  if (ampm === 'AM') {
    if (hour === 12) hour = 0;
  } else if (ampm === 'PM') {
    if (hour !== 12) hour += 12;
  }

  return { hour, minute };
}

/**
 * Formats a 24-hour integer (0-23) as a short label like "6 PM" or "10 AM".
 */
export function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const ampm = normalized < 12 ? 'AM' : 'PM';
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${h12} ${ampm}`;
}

export function getDayName(dayIndex: number): string {
  return DAY_NAMES[((dayIndex % 7) + 7) % 7];
}
