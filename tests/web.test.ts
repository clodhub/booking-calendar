import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as web from "../implementation/web/index.ts";
import {
  DAY_STATUSES, bookingMonths, createBookingCalendarViews, dayLabel, monthDays, monthGrid, monthTitle, shiftMonth, spokenDate, weekdayNames,
  type CalendarDay, type DayStatus,
} from "../implementation/web/index.ts";
import { bookingPage, englishLabels, exampleStyle } from "../examples/consumer.ts";
import { scenes } from "../examples/images.ts";

type Fixture = {
  grids: { name: string; month: string; firstWeekday: number; grid: unknown }[];
  bookingMonths: { name: string; earliestDate: string; count: number; months: string[] }[];
  shifts: [string, number, string][];
  monthDays: { name: string; month: string; firstWeekday: number; statuses: Record<string, DayStatus>; booked: string[]; selected: string | null; days: unknown }[];
  invalid: { months: string[]; dates: string[]; firstWeekdays: number[]; counts: number[] };
};
const fixture: Fixture = JSON.parse(readFileSync(new URL("./fixtures/month-grids.json", import.meta.url), "utf8"));

// A stand-in for React.createElement: elements as plain objects, function components called at once.
type Node = { type: string; props: Record<string, unknown>; children: unknown[] };
function h(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): unknown {
  const kept = children.flat().filter((child) => child !== null && child !== undefined && child !== false);
  if (typeof type === "function") return type({ ...(props ?? {}), children: kept });
  return { type: type as string, props: props ?? {}, children: kept };
}
function all(node: unknown, test: (node: Node) => boolean, found: Node[] = []): Node[] {
  if (typeof node === "object" && node !== null && "type" in node) {
    const element = node as Node;
    if (test(element)) found.push(element);
    for (const child of element.children) all(child, test, found);
  }
  return found;
}
const text = (node: Node): string => node.children.map((child) => (typeof child === "string" ? child : text(child as Node))).join("");

test("the entry module exports the grid, the views and their texts", () => {
  assert.deepEqual(Object.keys(web).sort(), ["DAY_STATUSES", "bookingMonths", "createBookingCalendarViews", "dayLabel", "monthDays", "monthGrid", "monthTitle",
    "shiftMonth", "spokenDate", "weekdayNames"]);
  assert.deepEqual(DAY_STATUSES, ["bookable", "closed", "by_appointment", "too_soon", "too_short"]);
});

test("month grids, booking months, shifts and day states from the shared fixtures", () => {
  for (const item of fixture.grids) assert.deepEqual(monthGrid(item.month, item.firstWeekday), item.grid, item.name);
  for (const item of fixture.bookingMonths) assert.deepEqual(bookingMonths(item.earliestDate, item.count), item.months, item.name);
  for (const [month, delta, expected] of fixture.shifts) assert.equal(shiftMonth(month, delta), expected, `${month} ${delta}`);
  for (const item of fixture.monthDays) {
    assert.deepEqual(monthDays(monthGrid(item.month, item.firstWeekday), item.statuses, item.booked, item.selected), item.days, item.name);
  }
});

test("values from the shared fixtures that only a programming mistake gives are refused", () => {
  for (const month of fixture.invalid.months) {
    assert.throws(() => monthGrid(month, 1), RangeError, month);
    assert.throws(() => shiftMonth(month, 1), RangeError, month);
  }
  for (const date of fixture.invalid.dates) assert.throws(() => bookingMonths(date, 3), RangeError, date);
  for (const weekday of fixture.invalid.firstWeekdays) assert.throws(() => monthGrid("2027-03", weekday), RangeError, String(weekday));
  for (const count of fixture.invalid.counts) assert.throws(() => bookingMonths("2027-03-01", count), RangeError, String(count));
  assert.throws(() => shiftMonth("9999-12", 1), RangeError);
  assert.throws(() => shiftMonth("1900-01", -1), RangeError);
  assert.throws(() => shiftMonth("2027-03", 0.5), RangeError);
  assert.throws(() => monthDays(monthGrid("2027-03", 1), { "2027-03-01": "open" as DayStatus }), RangeError);
});

test("dates, months and weekdays as people read them, in their language", () => {
  // The locale data comes with Node, so only the parts are fixed: the comma after the weekday differs between versions.
  assert.match(spokenDate("2027-03-01", "en-GB"), /^Monday,? 1 March 2027$/);
  assert.match(spokenDate("2027-03-01", "es"), /^lunes,? 1 de marzo de 2027$/);
  assert.equal(monthTitle("2027-03", "en"), "March 2027");
  assert.equal(monthTitle("2027-03", "es"), "Marzo de 2027");
  assert.deepEqual(weekdayNames("en", "short"), ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  assert.equal(weekdayNames("es", "long")[1], "lunes");
  const day: CalendarDay = { date: "2027-03-07", day: 7, status: "closed", booked: true, selected: false, selectable: true };
  assert.match(dayLabel(day, "en-GB", englishLabels), /^Sunday,? 7 March 2027, closed, you have a booking$/);
  assert.match(dayLabel({ ...day, status: null, booked: false }, "en-GB", englishLabels), /^Sunday,? 7 March 2027$/);
});

test("the month view: a grid of rows with the weekday names, a button per day with its spoken label, choosable days only", () => {
  const { MonthView } = createBookingCalendarViews(h);
  const chosen: string[] = [];
  const months: string[] = [];
  const view = MonthView({ grid: monthGrid("2027-03", 1), language: "en-GB", statuses: { "2027-03-01": "bookable", "2027-03-07": "closed", "2027-03-02": "too_soon" },
    booked: ["2027-03-20"], selected: "2027-03-01", months: ["2027-03", "2027-04"], style: exampleStyle, labels: englishLabels,
    onSelect: (date) => chosen.push(date), onMonth: (month) => months.push(month) });
  const grid = all(view, (node) => node.props.role === "grid")[0];
  assert.equal(grid.props["aria-label"], "March 2027");
  assert.equal(all(grid, (node) => node.props.role === "row").length, 6, "the weekday row and five weeks");
  assert.deepEqual(all(grid, (node) => node.props.role === "columnheader").map(text), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  const days = all(grid, (node) => node.type === "button");
  assert.equal(days.length, 31);
  const first = days[0];
  assert.match(first.props["aria-label"] as string, /^Monday,? 1 March 2027, available$/);
  assert.equal(first.props["aria-pressed"], true);
  assert.equal((first.props.style as Record<string, unknown>).background, exampleStyle.colors.accent);
  assert.equal(days[1].props.disabled, true, "too soon");
  assert.match(days[6].props["aria-label"] as string, /^Sunday,? 7 March 2027, closed$/);
  assert.equal(days[19].props.disabled, false, "a booked day may be chosen");
  (days[19].props.onClick as () => void)();
  (first.props.onClick as () => void)();
  assert.equal(days[1].props.onClick, undefined);
  assert.deepEqual(chosen, ["2027-03-20", "2027-03-01"]);
  const arrows = all(view, (node) => node.type === "button" && !days.includes(node));
  assert.deepEqual(arrows.map((node) => [node.props["aria-label"], node.props.disabled]), [["Previous month", true], ["Next month", false]]);
  (arrows[1].props.onClick as () => void)();
  assert.deepEqual(months, ["2027-04"]);
  assert.ok(days.every((node) => (node.props.style as Record<string, unknown>).minHeight === 44), "touch targets of 44 points");
});

test("the times view: a labelled group of buttons, the chosen one pressed", () => {
  const { TimesView } = createBookingCalendarViews(h);
  const picked: string[] = [];
  const view = TimesView({ times: ["09:00", "09:30", "15:00"], selected: "09:30", label: "Free times on Monday 1 March", columns: 2, style: exampleStyle,
    onSelect: (time) => picked.push(time) }) as Node;
  assert.equal(view.props.role, "group");
  assert.equal(view.props["aria-label"], "Free times on Monday 1 March");
  assert.equal((view.props.style as Record<string, unknown>).gridTemplateColumns, "repeat(2, 1fr)");
  const buttons = all(view, (node) => node.type === "button");
  assert.deepEqual(buttons.map((node) => [text(node), node.props["aria-pressed"]]), [["09:00", false], ["09:30", true], ["15:00", false]]);
  (buttons[2].props.onClick as () => void)();
  assert.deepEqual(picked, ["15:00"]);
  assert.throws(() => TimesView({ times: [], label: "x", columns: 0, style: exampleStyle, onSelect: () => {} }), RangeError);
});

test("the example builds Example Studio's booking page from its server's answers", () => {
  const days = { month: "2027-03", earliestDate: "2027-03-01", days: [{ date: "2027-03-01", status: "bookable" as const }, { date: "2027-03-07", status: "closed" as const }] };
  const events = { onDate: () => {}, onTime: () => {}, onMonth: () => {} };
  const page = bookingPage(h, days, { date: "2027-03-01", slots: [{ time: "09:00" }, { time: "09:30" }] }, { date: "2027-03-01", time: null }, events);
  assert.equal(all(page, (node) => node.props.role === "grid").length, 1);
  assert.deepEqual(all(page, (node) => node.props.role === "group").map((node) => node.props["aria-label"]), ["Free times on 2027-03-01"]);
  assert.equal(all(bookingPage(h, days, null, { date: null, time: null }, events), (node) => node.props.role === "group").length, 0);
});

test("the example images' scenes render the views to whole pages", () => {
  assert.deepEqual(scenes.map((scene) => scene.name), ["booking", "my-bookings"]);
  for (const scene of scenes) {
    const html = scene.html();
    assert.ok(html.startsWith("<!doctype html>") && html.includes('role="grid"'), scene.name);
    assert.ok(scene.caption.length <= 140 && scene.width > 0 && scene.height > 0, scene.name);
  }
  const booking = scenes[0].html();
  assert.equal((booking.match(/<button /g) ?? []).length, 2 + 31 + 12);
  assert.match(booking, /aria-pressed="true"[^>]*>9<\/button>/);
  assert.match(scenes[1].html(), /Abril de 2027/);
});
