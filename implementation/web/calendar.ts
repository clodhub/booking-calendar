// The month a booking page shows: its weeks with the days in their weekday columns, which days may be chosen, and the
// months a booking may reach. Months are YYYY-MM and dates YYYY-MM-DD on the business's clock; weekdays are 0 (Sunday)
// to 6 (Saturday), as opening-hours numbers them.
export const DAY_STATUSES = ["bookable", "closed", "by_appointment", "too_soon", "too_short"] as const;
export type DayStatus = (typeof DAY_STATUSES)[number];
export type MonthGrid = {
  month: string;
  firstWeekday: number;
  // The weekday of each column, starting with firstWeekday.
  weekdays: number[];
  // Four to six weeks of seven cells: a date, or null outside the month.
  weeks: (string | null)[][];
};
export type CalendarDay = { date: string; day: number; status: DayStatus | null; booked: boolean; selected: boolean; selectable: boolean };

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DATE = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const FIRST_YEAR = 1900;
const LAST_YEAR = 9999;
const LONGEST_REACH = 36;

const leap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const daysIn = (year: number, month: number) => [31, leap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
const pad = (value: number, width: number) => String(value).padStart(width, "0");

// Days since 1970-01-01 in the proleptic Gregorian calendar.
function civilDays(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146_097 + yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear - 719_468;
}

function parseMonth(month: unknown): [number, number] {
  const match = typeof month === "string" ? MONTH.exec(month) : null;
  if (!match || Number(match[1]) < FIRST_YEAR) throw new RangeError(`month is YYYY-MM from ${FIRST_YEAR}`);
  return [Number(match[1]), Number(match[2])];
}

function parseDate(date: unknown): [number, number, number] {
  const match = typeof date === "string" ? DATE.exec(date) : null;
  if (!match || Number(match[1]) < FIRST_YEAR || Number(match[3]) > daysIn(Number(match[1]), Number(match[2]))) {
    throw new RangeError(`date is a real YYYY-MM-DD from ${FIRST_YEAR}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** The month's weeks, starting on firstWeekday (0 Sunday to 6 Saturday). */
export function monthGrid(month: string, firstWeekday: number): MonthGrid {
  const [year, number] = parseMonth(month);
  if (!Number.isInteger(firstWeekday) || firstWeekday < 0 || firstWeekday > 6) throw new RangeError("firstWeekday is a whole number from 0 to 6");
  const first = (((civilDays(year, number, 1) + 4) % 7) + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: (first - firstWeekday + 7) % 7 }, () => null);
  for (let day = 1; day <= daysIn(year, number); day++) cells.push(`${month}-${pad(day, 2)}`);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let start = 0; start < cells.length; start += 7) weeks.push(cells.slice(start, start + 7));
  return { month, firstWeekday, weekdays: Array.from({ length: 7 }, (_, column) => (firstWeekday + column) % 7), weeks };
}

/** The month `delta` months after (or before) `month`. */
export function shiftMonth(month: string, delta: number): string {
  const [year, number] = parseMonth(month);
  if (!Number.isInteger(delta)) throw new RangeError("delta is a whole number");
  const index = year * 12 + (number - 1) + delta;
  const shifted = Math.floor(index / 12);
  if (shifted < FIRST_YEAR || shifted > LAST_YEAR) throw new RangeError(`the month falls outside ${FIRST_YEAR} to ${LAST_YEAR}`);
  return `${pad(shifted, 4)}-${pad((index % 12) + 1, 2)}`;
}

/** The months a booking may reach: the month of the earliest bookable date and those after it, `count` in all (1 to 36). */
export function bookingMonths(earliestDate: string, count: number): string[] {
  const [year, number] = parseDate(earliestDate);
  if (!Number.isInteger(count) || count < 1 || count > LONGEST_REACH) throw new RangeError(`count is a whole number from 1 to ${LONGEST_REACH}`);
  const first = `${pad(year, 4)}-${pad(number, 2)}`;
  return Array.from({ length: count }, (_, index) => shiftMonth(first, index));
}

/**
 * What each cell of the grid shows: the day's status from the server (null when it gave none), whether the customer
 * has a booking that day, whether it is the selected day, and whether it may be chosen: a bookable day or a booked one.
 */
export function monthDays(grid: MonthGrid, statuses: Readonly<Record<string, DayStatus>> = {}, booked: readonly string[] = [], selected: string | null = null): (CalendarDay | null)[][] {
  const bookedDays = new Set(booked);
  return grid.weeks.map((week) => week.map((date) => {
    if (date === null) return null;
    const given = Object.hasOwn(statuses, date) ? statuses[date] : null;
    if (given !== null && !DAY_STATUSES.includes(given)) throw new RangeError(`the status of ${date} is one of ${DAY_STATUSES.join(", ")}`);
    const isBooked = bookedDays.has(date);
    return { date, day: Number(date.slice(8)), status: given, booked: isBooked, selected: date === selected, selectable: given === "bookable" || isBooked };
  }));
}
