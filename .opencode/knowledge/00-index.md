# booking-calendar ownership

Repository: https://github.com/clodhub/booking-calendar.git.
Current code: `implementation/android/src/main/java/com/clodhub/bookingcalendar/BookingCalendarViews.kt`, `implementation/android/src/main/java/com/clodhub/bookingcalendar/MonthGrid.kt`, `implementation/apple/Sources/BookingCalendarViews.swift`, `implementation/apple/Sources/BookingMonthGrid.swift`, `implementation/web/calendar.ts`, `implementation/web/index.ts`, `implementation/web/views.ts`.
`component.json`, `tools.lock.json` and `visual/` are generated from `authoring/spec.json`. Licence documents belong to their respective authors and are included as supplied. `CONTRACT.md`, `INSTRUCTIONS.md` and `SOURCE.md` are hand-written and kept on regeneration.
Every artefact installs under `components/booking-calendar/`, which clod places at `components/<slot id>/` of the application; other code reaches this component only through the entry modules in each interface document's `x-clodhub-modules` (paths relative to the component root; set by the scaffolder from `spec.modules`, or from `implementation/<platform>/index.ts` and the native source folders).
