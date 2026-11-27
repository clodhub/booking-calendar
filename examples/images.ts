// The package's example images: the web views rendered to static HTML through a createElement that writes markup, as a
// server render would. Rendered to images/ by authoring/render_images.mjs in headless Chrome, whose window is never
// narrower than 500 pixels, so the page's content has a phone's width and the picture is cut to it.
import { bookingMonths, createBookingCalendarViews, monthGrid, type CalendarLabels, type CalendarStyle, type DayStatus } from "../implementation/web/index.ts";

export type Scene = { name: string; caption: string; width: number; height: number; html: () => string };
type Element = { type: string; props: Record<string, unknown>; children: unknown[] };

const UNITLESS = new Set(["fontWeight", "flex", "opacity", "lineHeight", "zIndex"]);
const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function h(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): unknown {
  const kept = children.flat().filter((child) => child !== null && child !== undefined && child !== false);
  if (typeof type === "function") return type({ ...(props ?? {}), children: kept });
  return { type: type as string, props: props ?? {}, children: kept };
}

function markup(node: unknown): string {
  if (typeof node === "string") return escape(node);
  const element = node as Element;
  const attributes = Object.entries(element.props).flatMap(([name, value]) => {
    if (name === "key" || typeof value === "function" || value === undefined || value === null || value === false && !name.startsWith("aria-")) return [];
    if (name === "style") {
      const css = Object.entries(value as Record<string, unknown>)
        .map(([property, given]) => `${property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${typeof given === "number" && !UNITLESS.has(property) ? `${given}px` : given}`);
      return [`style="${escape(css.join(";"))}"`];
    }
    return [value === true && !name.startsWith("aria-") ? name : `${name}="${escape(String(value))}"`];
  });
  return `<${element.type}${attributes.length ? " " + attributes.join(" ") : ""}>${element.children.map(markup).join("")}</${element.type}>`;
}

const views = createBookingCalendarViews(h);
const page = (body: string, background: string) => `<!doctype html><html><head><meta charset="utf-8"><style>
* { box-sizing: border-box; } html, body { margin: 0; height: 100%; overflow: hidden; }
body { background: ${background}; font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 16px; padding: 20px; }
button { font: inherit; } h2 { font-family: Georgia, serif; } .caption { font-size: 13px; margin: 0; }
main { width: 380px; }
</style></head><body><main>${body}</main></body></html>`;

const light: CalendarStyle = {
  colors: { text: "#2b2622", muted: "#a39a92", accent: "#7a5c3e", onAccent: "#ffffff", border: "#d9cfc4", surface: "#fffdf9", booked: "#efe3d0" }, corner: 10,
};
const dark: CalendarStyle = {
  colors: { text: "#f2ede6", muted: "#7c766f", accent: "#d4b483", onAccent: "#1b1814", border: "#4a443d", surface: "#24201c", booked: "#4b3f2f" }, corner: 4,
};
const english: CalendarLabels = { bookable: "available", closed: "closed", byAppointment: "by appointment only", tooSoon: "too soon to book",
  tooShort: "no time long enough", booked: "you have a booking", previousMonth: "Previous month", nextMonth: "Next month" };
const spanish: CalendarLabels = { bookable: "disponible", closed: "cerrado", byAppointment: "solo con cita", tooSoon: "demasiado pronto",
  tooShort: "sin hueco suficiente", booked: "tienes una reserva", previousMonth: "Mes anterior", nextMonth: "Mes siguiente" };

// Example Studio's March 2027 as its server answers it: closed on Sundays, too soon before the 3rd.
const march: Record<string, DayStatus> = {};
for (let day = 1; day <= 31; day++) {
  const date = `2027-03-${String(day).padStart(2, "0")}`;
  march[date] = day % 7 === 0 ? "closed" : day < 3 ? "too_soon" : day === 12 ? "too_short" : "bookable";
}
const slots = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "15:00", "15:30", "16:00", "16:30", "17:00"];

export const scenes: Scene[] = [
  {
    name: "booking", caption: "Choosing a day of March 2027 at Example Studio, then a free time: Sundays closed, the 1st and 2nd too soon", width: 420, height: 640,
    html: () => page(markup(h("div", { style: { display: "flex", flexDirection: "column", gap: 16 } },
      h(views.MonthView, { grid: monthGrid("2027-03", 1), language: "en-GB", statuses: march, selected: "2027-03-09", months: bookingMonths("2027-03-01", 6),
        style: light, labels: english, onSelect: () => {}, onMonth: () => {} }),
      h("p", { class: "caption", style: { color: light.colors.muted } }, "Free times on Tuesday 9 March"),
      h(views.TimesView, { times: slots, selected: "10:30", label: "Free times on Tuesday 9 March", style: light, onSelect: () => {} }))), "#f4efe8"),
  },
  {
    name: "my-bookings", caption: "A customer's own bookings by month, in Spanish, weeks from Monday, in a dark look", width: 420, height: 400,
    html: () => page(markup(h(views.MonthView, { grid: monthGrid("2027-04", 1), language: "es", booked: ["2027-04-06", "2027-04-21"], selected: "2027-04-21",
      months: bookingMonths("2027-03-01", 6), style: dark, labels: spanish, onSelect: () => {}, onMonth: () => {} })), "#141210"),
  },
];
