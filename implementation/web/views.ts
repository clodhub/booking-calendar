// The month and the free times as React components, made with the application's own createElement so the component
// imports no package: const { MonthView, TimesView } = createBookingCalendarViews(React.createElement).
import { monthDays, type CalendarDay, type DayStatus, type MonthGrid } from "./calendar.ts";

// React.createElement, Preact's h, or any function of the same shape; typed loosely so React's overloads fit, and
// returning the element type E the views then return.
export type CreateElement<E = unknown> = (type: any, props: any, ...children: any[]) => E;
export type CalendarColors = { text: string; muted: string; accent: string; onAccent: string; border: string; surface: string; booked: string };
// The application's look: CSS colours and the corner radius in pixels.
export type CalendarStyle = { colors: CalendarColors; corner: number };
// Texts in the customer's language: what each day's state is called, read after the date.
export type CalendarLabels = {
  bookable: string; closed: string; byAppointment: string; tooSoon: string; tooShort: string; booked: string; previousMonth: string; nextMonth: string;
};
export type MonthViewProps = {
  grid: MonthGrid;
  language: string;
  statuses?: Readonly<Record<string, DayStatus>>;
  booked?: readonly string[];
  selected?: string | null;
  // The months the customer may move between (bookingMonths); none hides the arrows.
  months?: readonly string[];
  style: CalendarStyle;
  labels: CalendarLabels;
  onSelect: (date: string) => void;
  onMonth?: (month: string) => void;
};
export type TimesViewProps = {
  times: readonly string[];
  selected?: string | null;
  // What the group of times is called, such as "Free times on Monday 1 March".
  label: string;
  columns?: number;
  style: CalendarStyle;
  onSelect: (time: string) => void;
};

const noon = (date: string) => new Date(`${date}T12:00:00Z`);

/** The full date as a screen reader says it, such as "Monday, 1 March 2027". */
export function spokenDate(date: string, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: "full", timeZone: "UTC" }).format(noon(date));
}

/** The month's name and year with a capital first letter, such as "March 2027" or "Marzo de 2027". */
export function monthTitle(month: string, language: string): string {
  const title = new Intl.DateTimeFormat(language, { month: "long", year: "numeric", timeZone: "UTC" }).format(noon(`${month}-01`));
  return title.charAt(0).toLocaleUpperCase(language) + title.slice(1);
}

/** Weekday names, 0 (Sunday) to 6 (Saturday). */
export function weekdayNames(language: string, width: "long" | "short" | "narrow"): string[] {
  const format = new Intl.DateTimeFormat(language, { weekday: width, timeZone: "UTC" });
  return Array.from({ length: 7 }, (_, weekday) => format.format(new Date(Date.UTC(2027, 1, 28 + weekday, 12))));
}

const STATUS_LABEL: Record<DayStatus, keyof CalendarLabels> = {
  bookable: "bookable", closed: "closed", by_appointment: "byAppointment", too_soon: "tooSoon", too_short: "tooShort",
};

/** What a screen reader says for a day: the full date, its state, and the customer's booking. */
export function dayLabel(day: CalendarDay, language: string, labels: CalendarLabels): string {
  return [spokenDate(day.date, language), day.status ? labels[STATUS_LABEL[day.status]] : null, day.booked ? labels.booked : null].filter(Boolean).join(", ");
}

export function createBookingCalendarViews<E>(h: CreateElement<E>): { MonthView: (props: MonthViewProps) => E; TimesView: (props: TimesViewProps) => E } {
  function MonthView(props: MonthViewProps): E {
    const { grid, language, style, labels } = props;
    const { colors, corner } = style;
    const months = props.months ?? [];
    const at = months.indexOf(grid.month);
    const short = weekdayNames(language, "short");
    const long = weekdayNames(language, "long");
    const arrow = (delta: number, text: string, label: string) => {
      const target = at >= 0 ? months[at + delta] : undefined;
      return h("button", {
        type: "button", "aria-label": label, disabled: target === undefined,
        onClick: target === undefined ? undefined : () => props.onMonth?.(target),
        style: { minWidth: 44, minHeight: 44, border: "none", background: "transparent", color: target === undefined ? colors.muted : colors.text, borderRadius: corner, cursor: "pointer" },
      }, text);
    };
    const header = h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
      months.length ? arrow(-1, "‹", labels.previousMonth) : null,
      h("h2", { "aria-live": "polite", style: { margin: 0, fontSize: "1.1em", color: colors.text } }, monthTitle(grid.month, language)),
      months.length ? arrow(1, "›", labels.nextMonth) : null);
    const row = (key: string, cells: E[]) => h("div", { key, role: "row", style: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 } }, ...cells);
    const names = row("weekdays", grid.weekdays.map((weekday) => h("div", { key: weekday, role: "columnheader", "aria-label": long[weekday],
      style: { textAlign: "center", fontSize: "0.8em", color: colors.muted, padding: "4px 0" } }, short[weekday])));
    const weeks = monthDays(grid, props.statuses, props.booked, props.selected ?? null).map((week, index) => row(`week-${index}`, week.map((day, column) => {
      if (day === null) return h("div", { key: `empty-${column}`, role: "gridcell" });
      const background = day.selected ? colors.accent : day.booked ? colors.booked : "transparent";
      return h("div", { key: day.date, role: "gridcell", "aria-selected": day.selected },
        h("button", {
          type: "button", "aria-label": dayLabel(day, language, labels), "aria-pressed": day.selected, disabled: !day.selectable,
          onClick: day.selectable ? () => props.onSelect(day.date) : undefined,
          style: {
            width: "100%", minHeight: 44, borderRadius: corner, background, cursor: day.selectable ? "pointer" : "default",
            color: day.selected ? colors.onAccent : day.selectable ? colors.text : colors.muted,
            border: `1px solid ${day.status === "bookable" && !day.selected ? colors.border : "transparent"}`,
            fontWeight: day.booked || day.selected ? 600 : 400, textDecoration: day.status === "closed" ? "line-through" : "none",
          },
        }, String(day.day)));
    })));
    return h("div", { style: { display: "flex", flexDirection: "column", gap: 8, color: colors.text, background: colors.surface, borderRadius: corner, padding: 12 } },
      header, h("div", { role: "grid", "aria-label": monthTitle(grid.month, language), style: { display: "flex", flexDirection: "column", gap: 4 } }, names, ...weeks));
  }

  function TimesView(props: TimesViewProps): E {
    const { colors, corner } = props.style;
    const columns = props.columns ?? 3;
    if (!Number.isInteger(columns) || columns < 1 || columns > 8) throw new RangeError("columns is a whole number from 1 to 8");
    return h("div", { role: "group", "aria-label": props.label, style: { display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 8 } },
      ...props.times.map((time) => {
        const chosen = time === props.selected;
        return h("button", {
          key: time, type: "button", "aria-pressed": chosen, onClick: () => props.onSelect(time),
          style: { minHeight: 44, borderRadius: corner, cursor: "pointer", fontWeight: chosen ? 600 : 400,
            background: chosen ? colors.accent : "transparent", color: chosen ? colors.onAccent : colors.text, border: `1px solid ${chosen ? colors.accent : colors.border}` },
        }, time);
      }));
  }

  return { MonthView, TimesView };
}
