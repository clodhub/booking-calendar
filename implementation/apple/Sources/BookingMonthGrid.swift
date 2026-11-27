import Foundation

// The month a booking screen shows. Months are YYYY-MM and dates YYYY-MM-DD on the business's clock; weekdays are 0
// (Sunday) to 6 (Saturday), as opening-hours numbers them.
public enum BookingDayStatus: String, CaseIterable, Sendable {
    case bookable
    case closed
    case byAppointment = "by_appointment"
    case tooSoon = "too_soon"
    case tooShort = "too_short"
}

public struct BookingMonthGrid: Equatable, Sendable {
    public var month: String
    public var firstWeekday: Int
    // The weekday of each column, starting with firstWeekday.
    public var weekdays: [Int]
    // Four to six weeks of seven cells: a date, or nil outside the month.
    public var weeks: [[String?]]

    public init(month: String, firstWeekday: Int, weekdays: [Int], weeks: [[String?]]) {
        self.month = month
        self.firstWeekday = firstWeekday
        self.weekdays = weekdays
        self.weeks = weeks
    }
}

public struct BookingCalendarDay: Equatable, Sendable {
    public var date: String
    public var day: Int
    public var status: BookingDayStatus?
    public var booked: Bool
    public var selected: Bool
    public var selectable: Bool

    public init(date: String, day: Int, status: BookingDayStatus?, booked: Bool, selected: Bool, selectable: Bool) {
        self.date = date
        self.day = day
        self.status = status
        self.booked = booked
        self.selected = selected
        self.selectable = selectable
    }
}

private func isLeap(_ year: Int) -> Bool { (year % 4 == 0 && year % 100 != 0) || year % 400 == 0 }
private func daysIn(_ year: Int, _ month: Int) -> Int { [31, isLeap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] }

// Days since 1970-01-01 in the proleptic Gregorian calendar.
private func civilDays(_ year: Int, _ month: Int, _ day: Int) -> Int {
    let y = month <= 2 ? year - 1 : year
    let era = (y >= 0 ? y : y - 399) / 400
    let yearOfEra = y - era * 400
    let dayOfYear = (153 * (month + (month > 2 ? -3 : 9)) + 2) / 5 + day - 1
    return era * 146_097 + yearOfEra * 365 + yearOfEra / 4 - yearOfEra / 100 + dayOfYear - 719_468
}

private func digits(_ text: Substring) -> Int? { text.allSatisfy { $0.isASCII && $0.isNumber } ? Int(text) : nil }

// The year and month of YYYY-MM from 1900, or nil.
func parseBookingMonth(_ month: String) -> (Int, Int)? {
    let parts = month.split(separator: "-", omittingEmptySubsequences: false)
    guard parts.count == 2, parts[0].count == 4, parts[1].count == 2, let year = digits(parts[0]), let number = digits(parts[1]),
          year >= 1900, (1...12).contains(number) else { return nil }
    return (year, number)
}

// The year, month and day of a real YYYY-MM-DD from 1900, or nil.
func parseBookingDate(_ date: String) -> (Int, Int, Int)? {
    let parts = date.split(separator: "-", omittingEmptySubsequences: false)
    guard parts.count == 3, parts[2].count == 2, let (year, number) = parseBookingMonth("\(parts[0])-\(parts[1])"), let day = digits(parts[2]),
          (1...daysIn(year, number)).contains(day) else { return nil }
    return (year, number, day)
}

private func padded(_ value: Int, _ width: Int) -> String {
    let text = String(value)
    return String(repeating: "0", count: max(0, width - text.count)) + text
}

private func monthText(_ year: Int, _ month: Int) -> String { "\(padded(year, 4))-\(padded(month, 2))" }

// The month's weeks, starting on firstWeekday (0 Sunday to 6 Saturday).
public func monthGrid(month: String, firstWeekday: Int) -> BookingMonthGrid {
    guard let (year, number) = parseBookingMonth(month) else { preconditionFailure("month is YYYY-MM from 1900") }
    precondition((0...6).contains(firstWeekday), "firstWeekday is 0 to 6")
    let first = ((civilDays(year, number, 1) + 4) % 7 + 7) % 7
    var cells: [String?] = Array(repeating: nil, count: (first - firstWeekday + 7) % 7)
    cells += (1...daysIn(year, number)).map { "\(month)-\(padded($0, 2))" }
    while cells.count % 7 != 0 { cells.append(nil) }
    let weeks = stride(from: 0, to: cells.count, by: 7).map { Array(cells[$0..<$0 + 7]) }
    return BookingMonthGrid(month: month, firstWeekday: firstWeekday, weekdays: (0..<7).map { (firstWeekday + $0) % 7 }, weeks: weeks)
}

// The month `delta` months after (or before) `month`, from 1900 to 9999.
public func shiftMonth(_ month: String, by delta: Int) -> String {
    guard let (year, number) = parseBookingMonth(month) else { preconditionFailure("month is YYYY-MM from 1900") }
    let index = year * 12 + number - 1 + delta
    precondition((1900 * 12...9999 * 12 + 11).contains(index), "the month falls outside 1900 to 9999")
    return monthText(index / 12, index % 12 + 1)
}

// The months a booking may reach: the month of the earliest bookable date and those after it, `count` in all (1 to 36).
public func bookingMonths(earliestDate: String, count: Int) -> [String] {
    guard let (year, number, _) = parseBookingDate(earliestDate) else { preconditionFailure("earliestDate is a real YYYY-MM-DD from 1900") }
    precondition((1...36).contains(count), "count is 1 to 36")
    return (0..<count).map { shiftMonth(monthText(year, number), by: $0) }
}

// What each cell of the grid shows: the day's status from the server (nil when it gave none), whether the customer has
// a booking that day, whether it is the selected day, and whether it may be chosen: a bookable day or a booked one.
public func monthDays(_ grid: BookingMonthGrid, statuses: [String: BookingDayStatus] = [:], booked: Set<String> = [], selected: String? = nil) -> [[BookingCalendarDay?]] {
    grid.weeks.map { week in
        week.map { date in
            date.map { date in
                let status = statuses[date]
                let isBooked = booked.contains(date)
                return BookingCalendarDay(date: date, day: Int(date.suffix(2))!, status: status, booked: isBooked, selected: date == selected,
                                          selectable: status == .bookable || isBooked)
            }
        }
    }
}
