# Booking calendar component

## Purpose and facilities
`booking-calendar` shows a customer the month with the days they may book, then the free times of the day they choose, and in the wallet their own bookings by month. Its month grid (the weeks of a month starting on any weekday, blanks outside the month), the months a booking may reach, month shifts and the state of each day (the status the server gives, the customer's booking, the chosen day, and whether the day may be chosen: bookable or booked) are written in TypeScript, Swift and Kotlin and each language's check runs the same fixtures. The views are React components made with the application's own `createElement` (so the component imports no package) for the website and the Windows screens, SwiftUI views for iPhone, iPad, Mac and Apple TV (where the days take the focus and grow when focused), and Compose functions for Android. They take their colours and corner radius from the application, so they wear the application's look, and every day button is read with its full date in the customer's language, its state and the customer's booking. The component never talks to a server: the application fills the views from its server's answers, the status of each day of a month and the free times of a day.

Facilities: `booking-calendar` (A month view of bookable and booked days and a grid of a day's free times, on the web, Apple devices and Android).

## User inputs
No settings. The application passes the language or locale, the first weekday of the week (1 for Monday in most of Europe, 0 for Sunday), the colours and corner of its look, and the texts that name each day's state in the customer's language.

## Artefacts and dependencies
`component.json` maps every `implementation/` source into `components/booking-calendar/`:

- `implementation/android/src/main/java/com/clodhub/bookingcalendar/BookingCalendarViews.kt` -> `components/booking-calendar/android/src/main/java/com/clodhub/bookingcalendar/BookingCalendarViews.kt`
- `implementation/android/src/main/java/com/clodhub/bookingcalendar/MonthGrid.kt` -> `components/booking-calendar/android/src/main/java/com/clodhub/bookingcalendar/MonthGrid.kt`
- `implementation/apple/Sources/BookingCalendarViews.swift` -> `components/booking-calendar/apple/Sources/BookingCalendarViews.swift`
- `implementation/apple/Sources/BookingMonthGrid.swift` -> `components/booking-calendar/apple/Sources/BookingMonthGrid.swift`
- `implementation/web/calendar.ts` -> `components/booking-calendar/web/calendar.ts`
- `implementation/web/index.ts` -> `components/booking-calendar/web/index.ts`
- `implementation/web/views.ts` -> `components/booking-calendar/web/views.ts`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.5, python3 3.12, swiftc 6.4, xcrun 72, gradle 9.5, java 26.0, sdkmanager 22.0. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/booking-calendar.json` defines `booking-calendar` (com.clodhub/booking-calendar) version 1.0.0.

## Required interfaces
None.

## Integration
Web: `const { MonthView, TimesView } = createBookingCalendarViews(React.createElement)` once, then `<MonthView grid={monthGrid(month, 1)} language={lang} statuses={byDate} selected={date} months={bookingMonths(answer.earliestDate, 6)} style={look} labels={texts} onSelect={setDate} onMonth={setMonth} />` with `byDate` from the server's day statuses for the month and `<TimesView times={slots} selected={time} label={...} style={look} onSelect={setTime} />` with the day's free times. Apple: `BookingMonthView(grid: monthGrid(month: month, firstWeekday: 1), locale: locale, statuses: byDate, selected: date, months: months, style: BookingCalendarStyle(...), labels: BookingCalendarLabels(...), onSelect: { date = $0 }, onMonth: { month = $0 })` and `BookingTimesView(times:selected:label:style:onSelect:)`; on Apple TV the same views take the remote's focus. Android: `BookingMonthView(grid, locale, style, labels, onSelect = { date = it }, statuses = byDate, selected = date, months = months, onMonth = { month = it })` and `BookingTimesView(times, label, style, onSelect)`. For the wallet's calendar pass `booked` (the dates of the customer's bookings) and no statuses: booked days may then be chosen.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
None. The views draw what the application gives them.

## Verification
Required-local: `node --test tests/web.test.ts` runs the shared fixtures (`tests/fixtures/month-grids.json`: 10 grids with leap and common Februaries, four to six weeks and every first weekday, 4 lists of booking months, 6 shifts, 2 sets of day states, and the values to refuse), the spoken dates and month names in English and Spanish, the React views through a stand-in createElement (a grid of rows, the weekday names, 31 buttons with their labels, pressed and disabled states, the arrows and the times group), the example and the example images' scenes. Platform: `python3 tests/native.py apple` compiles the Swift with `tests/apple/main.swift` for this Mac and runs the same fixtures, the spoken texts and the views' bodies, then type-checks every source, SwiftUI views included, for the iOS simulator, Mac Catalyst and the Apple TV simulator. `python3 tests/native.py android` builds `tests/android/gradle` with Gradle (the Kotlin sources but the Compose views, run on the JVM against the same fixtures and refusals), then `tests/android/compose` compiles every Kotlin source with the Compose views using the Android Gradle plugin 8.13.2, Kotlin 2.4.21 and Compose's bill of materials 2025.12.01, as android-host's application does; it needs the Android SDK (found through `sdkmanager`) and downloads the plugins and Compose when Gradle's cache lacks them. No view is drawn on a device by any check; `authoring/render_images.mjs` draws the web views for the package's images in headless Chrome.

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)
- `python3 tests/native.py apple` (apple, platform; tools: python3 3.12, swiftc 6.4, xcrun 72)
- `python3 tests/native.py android` (android, platform; tools: python3 3.12, gradle 9.5, java 26.0, sdkmanager 22.0)

## Scenarios and presentation
On Example Studio's booking page in March 2027 Sundays are struck through, the 1st and 2nd are too soon and the 12th has no time long enough for a 90-minute booking; the customer chooses Tuesday 9 March and the free times appear in three columns; they choose 10:30. With VoiceOver the 9th is read as "Tuesday 9 March 2027, available". In the wallet the April calendar marks the two days they have bookings, in Spanish with weeks from Monday. On Apple TV the remote moves the focus between days, the focused day grows and shows the accent outline.

## Updates and removal
Patch updates replace the files only; the component keeps no data.
