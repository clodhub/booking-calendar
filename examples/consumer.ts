import {
  bookingMonths, createBookingCalendarViews, monthGrid, type CalendarLabels, type CalendarStyle, type CreateElement, type DayStatus,
} from "../implementation/web/index.ts";

// Example Studio's booking page: the month's day statuses, then the free times of the chosen day, as its server answers them.
export type BookableDays = { month: string; earliestDate: string; days: { date: string; status: DayStatus }[] };
export type FreeTimes = { date: string; slots: { time: string }[] };

export const exampleStyle: CalendarStyle = {
  colors: { text: "#2b2622", muted: "#9a918a", accent: "#7a5c3e", onAccent: "#ffffff", border: "#d9cfc4", surface: "#faf7f2", booked: "#eadfce" },
  corner: 10,
};
export const englishLabels: CalendarLabels = {
  bookable: "available", closed: "closed", byAppointment: "by appointment only", tooSoon: "too soon to book", tooShort: "no time long enough",
  booked: "you have a booking", previousMonth: "Previous month", nextMonth: "Next month",
};

// Monday first, as in Spain; six months ahead at most.
export function bookingPage(h: CreateElement, days: BookableDays, times: FreeTimes | null, chosen: { date: string | null; time: string | null },
  events: { onDate(date: string): void; onTime(time: string): void; onMonth(month: string): void }) {
  const { MonthView, TimesView } = createBookingCalendarViews(h);
  const statuses = Object.fromEntries(days.days.map((day) => [day.date, day.status]));
  return h("section", null,
    h(MonthView, { grid: monthGrid(days.month, 1), language: "en", statuses, selected: chosen.date, months: bookingMonths(days.earliestDate, 6),
      style: exampleStyle, labels: englishLabels, onSelect: events.onDate, onMonth: events.onMonth }),
    times ? h(TimesView, { times: times.slots.map((slot) => slot.time), selected: chosen.time, label: `Free times on ${times.date}`, style: exampleStyle,
      onSelect: events.onTime }) : null);
}
