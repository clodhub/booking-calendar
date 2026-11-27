import Foundation
import SwiftUI

// Runs the shared fixtures (tests/fixtures/month-grids.json) against the Swift month grid, then builds the views and
// their spoken texts. The values the fixtures refuse stop a Swift program (precondition), so only the other languages
// check them. Run from the package root.
func check(_ condition: Bool, _ message: String) {
    if !condition { FileHandle.standardError.write(Data("FAILED: \(message)\n".utf8)); exit(1) }
}

func grid(_ value: Any?) -> BookingMonthGrid {
    let fields = value as! [String: Any]
    return BookingMonthGrid(month: fields["month"] as! String, firstWeekday: fields["firstWeekday"] as! Int, weekdays: fields["weekdays"] as! [Int],
                            weeks: (fields["weeks"] as! [[Any]]).map { $0.map { $0 as? String } })
}

let fixture = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: "tests/fixtures/month-grids.json"))) as! [String: Any]
var assertions = 0
for item in fixture["grids"] as! [[String: Any]] {
    let made = monthGrid(month: item["month"] as! String, firstWeekday: item["firstWeekday"] as! Int)
    check(made == grid(item["grid"]), "\(item["name"]!): \(made.weeks)")
    assertions += 1
}
for item in fixture["bookingMonths"] as! [[String: Any]] {
    check(bookingMonths(earliestDate: item["earliestDate"] as! String, count: item["count"] as! Int) == item["months"] as! [String], "\(item["name"]!)")
    assertions += 1
}
for row in fixture["shifts"] as! [[Any]] {
    check(shiftMonth(row[0] as! String, by: row[1] as! Int) == row[2] as! String, "shift \(row)")
    assertions += 1
}
for item in fixture["monthDays"] as! [[String: Any]] {
    let statuses = (item["statuses"] as! [String: String]).mapValues { BookingDayStatus(rawValue: $0)! }
    let days = monthDays(monthGrid(month: item["month"] as! String, firstWeekday: item["firstWeekday"] as! Int), statuses: statuses,
                         booked: Set(item["booked"] as! [String]), selected: item["selected"] as? String)
    let expected = (item["days"] as! [[Any]]).map { week in
        week.map { cell -> BookingCalendarDay? in
            guard let fields = cell as? [String: Any] else { return nil }
            return BookingCalendarDay(date: fields["date"] as! String, day: fields["day"] as! Int, status: (fields["status"] as? String).map { BookingDayStatus(rawValue: $0)! },
                                      booked: fields["booked"] as! Bool, selected: fields["selected"] as! Bool, selectable: fields["selectable"] as! Bool)
        }
    }
    check(days == expected, "\(item["name"]!)")
    assertions += 1
}
check(BookingDayStatus.allCases.map(\.rawValue) == ["bookable", "closed", "by_appointment", "too_soon", "too_short"], "the day statuses")

// Texts from the system's own locale data: only their parts are fixed.
let british = Locale(identifier: "en_GB")
let spoken = spokenDate("2027-03-01", locale: british)
check(spoken.contains("Monday") && spoken.contains("1 March 2027"), "spoken date \(spoken)")
check(spokenDate("2027-03-01", locale: Locale(identifier: "es")).contains("1 de marzo de 2027"), "spoken date in Spanish")
check(monthTitle("2027-03", locale: british) == "March 2027", "month title \(monthTitle("2027-03", locale: british))")
let labels = BookingCalendarLabels(bookable: "available", closed: "closed", byAppointment: "by appointment only", tooSoon: "too soon to book",
                                   tooShort: "no time long enough", booked: "you have a booking", previousMonth: "Previous month", nextMonth: "Next month")
let day = BookingCalendarDay(date: "2027-03-07", day: 7, status: .closed, booked: true, selected: false, selectable: true)
let label = dayLabel(day, locale: british, labels: labels)
check(label.hasPrefix(spokenDate("2027-03-07", locale: british)) && label.hasSuffix(", closed, you have a booking"), "day label \(label)")

let style = BookingCalendarStyle(text: .primary, muted: .secondary, accent: .brown, onAccent: .white, border: .gray, surface: .clear, booked: .yellow, corner: 10)
let month = BookingMonthView(grid: monthGrid(month: "2027-03", firstWeekday: 1), locale: british, statuses: ["2027-03-01": .bookable], booked: ["2027-03-20"],
                             selected: "2027-03-01", months: ["2027-03", "2027-04"], style: style, labels: labels, onSelect: { _ in }, onMonth: { _ in })
_ = month.body
_ = BookingTimesView(times: ["09:00", "09:30"], selected: "09:30", label: "Free times", style: style, onSelect: { _ in }).body
assertions += 6
print("booking-calendar Swift checks passed: \(assertions) assertions")
