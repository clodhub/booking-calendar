# Booking calendar instructions

## For the agent
Select this component for an application whose website or apps let customers choose a booking day and time, or show their bookings by month. No settings or connections; the application's booking and wallet screens draw it.

- Select package `pkg:clod/com.clodhub/booking-calendar` version `0.2.0`.
- No installer settings.
- Connect the provided `booking-calendar` (com.clodhub/booking-calendar 1.0.0) to the consumer that needs it.
- No accounts or keys are needed.

## For the developer
Make the views once per module (`createBookingCalendarViews(React.createElement)`), not on every render. Give every label in the customer's language and the application's colours with enough contrast between `text`, `muted` and `surface`, and between `onAccent` and `accent`. Ask the server for the day statuses again when the customer moves to another month, and for the free times when they choose a day.

## How to check
From the component directory:

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)
- `python3 tests/native.py apple` (apple, platform; tools: python3 3.12, swiftc 6.4, xcrun 72)
- `python3 tests/native.py android` (android, platform; tools: python3 3.12, gradle 9.5, java 26.0, sdkmanager 22.0)
- `python3 -m clod review <digest> --store STORE --policy POLICY --trusted --allow-network` runs the packaged checks.
