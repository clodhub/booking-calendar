# Source mapping

Reference revision: `219d7dc979278f850fe0efd83c5e11eee26c3217` of `george-mcintyre/totalsculpt` (the totalsculpt.com web monorepo). Paths below are relative to that repository's root.

- `implementation/web/calendar.ts` <- the booking page's day choice, `web/apps/beauty-center/src/app/[locale]/reserve/page.tsx:477-509,1105-1115`: a browser date input. Generalised: a month grid on any first weekday whose days carry the status the application gives them (bookable, closed, by appointment, too soon, too short), the customer's own bookings and the chosen day, and the months a booking may reach. The day numbering 0 (Sunday) to 6 is the source's (`web/apps/beauty-center/src/lib/booking-rules.ts:3-8`).
- `implementation/web/views.ts` <- the free times grid, `web/apps/beauty-center/src/app/[locale]/reserve/page.tsx:1137-1160`: three columns of buttons, the chosen time filled with the accent. Generalised: React components made with the application's `createElement`, a month view replacing the date input, colours and corners from the application instead of the brand's classes, and screen reader labels with full dates. Left behind: the booking steps, the basket and the WhatsApp hint around them, which stay in the application.
- `implementation/web/index.ts`: new; the entry module.
- `implementation/apple/Sources/BookingMonthGrid.swift`, `implementation/android/src/main/java/com/clodhub/bookingcalendar/MonthGrid.kt`: new; the same grid, months and day states in Swift and Kotlin, run against the same fixtures, with each platform's spoken texts.
- `implementation/apple/Sources/BookingCalendarViews.swift`: new; the views in SwiftUI, with focus on Apple TV.
- `implementation/android/src/main/java/com/clodhub/bookingcalendar/BookingCalendarViews.kt`: new; the views in Compose.
- `tests/web.test.ts`, `tests/apple/main.swift`, `tests/android/Main.kt`, `tests/android/Json.kt`, `tests/android/gradle/*`, `tests/android/compose/*`, `tests/native.py`, `tests/fixtures/month-grids.json`, `examples/consumer.ts`, `examples/images.ts`: new.
