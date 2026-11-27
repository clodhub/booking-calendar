import SwiftUI

// The application's look: colours and the corner radius in points.
public struct BookingCalendarStyle {
    public var text: Color
    public var muted: Color
    public var accent: Color
    public var onAccent: Color
    public var border: Color
    public var surface: Color
    public var booked: Color
    public var corner: CGFloat

    public init(text: Color, muted: Color, accent: Color, onAccent: Color, border: Color, surface: Color, booked: Color, corner: CGFloat) {
        self.text = text
        self.muted = muted
        self.accent = accent
        self.onAccent = onAccent
        self.border = border
        self.surface = surface
        self.booked = booked
        self.corner = corner
    }
}

// Texts in the customer's language: what each day's state is called, read after the date.
public struct BookingCalendarLabels: Sendable {
    public var bookable, closed, byAppointment, tooSoon, tooShort, booked, previousMonth, nextMonth: String

    public init(bookable: String, closed: String, byAppointment: String, tooSoon: String, tooShort: String, booked: String, previousMonth: String,
                nextMonth: String) {
        self.bookable = bookable
        self.closed = closed
        self.byAppointment = byAppointment
        self.tooSoon = tooSoon
        self.tooShort = tooShort
        self.booked = booked
        self.previousMonth = previousMonth
        self.nextMonth = nextMonth
    }

    func name(_ status: BookingDayStatus) -> String {
        switch status {
        case .bookable: bookable
        case .closed: closed
        case .byAppointment: byAppointment
        case .tooSoon: tooSoon
        case .tooShort: tooShort
        }
    }
}

private func noon(_ date: String) -> Date {
    guard let (year, month, day) = parseBookingDate(date) else { preconditionFailure("a real YYYY-MM-DD") }
    var components = DateComponents()
    (components.year, components.month, components.day, components.hour) = (year, month, day, 12)
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    return calendar.date(from: components)!
}

private func formatter(_ locale: Locale, template: String? = nil) -> DateFormatter {
    let formatter = DateFormatter()
    formatter.locale = locale
    formatter.timeZone = TimeZone(identifier: "UTC")
    if let template {
        formatter.setLocalizedDateFormatFromTemplate(template)
    } else {
        formatter.dateStyle = .full
    }
    return formatter
}

// The full date as VoiceOver says it, such as "Monday 1 March 2027".
public func spokenDate(_ date: String, locale: Locale) -> String { formatter(locale).string(from: noon(date)) }

// The month's name and year with a capital first letter, such as "March 2027" or "Marzo de 2027".
public func monthTitle(_ month: String, locale: Locale) -> String {
    let title = formatter(locale, template: "yMMMM").string(from: noon("\(month)-01"))
    return title.prefix(1).uppercased(with: locale) + title.dropFirst()
}

// What VoiceOver says for a day: the full date, its state, and the customer's booking.
public func dayLabel(_ day: BookingCalendarDay, locale: Locale, labels: BookingCalendarLabels) -> String {
    [spokenDate(day.date, locale: locale), day.status.map(labels.name), day.booked ? labels.booked : nil].compactMap { $0 }.joined(separator: ", ")
}

// A day or a time: filled when chosen, outlined when it may be chosen, raised when focused (Apple TV, keyboards).
private struct CellStyle: ButtonStyle {
    let style: BookingCalendarStyle
    let chosen: Bool
    let outlined: Bool
    let fill: Color

    func makeBody(configuration: Configuration) -> some View {
        Cell(configuration: configuration, style: style, chosen: chosen, outlined: outlined, fill: fill)
    }

    struct Cell: View {
        let configuration: ButtonStyleConfiguration
        let style: BookingCalendarStyle
        let chosen: Bool
        let outlined: Bool
        let fill: Color
        @Environment(\.isFocused) private var focused
        @Environment(\.isEnabled) private var enabled

        var body: some View {
            configuration.label
                .font(chosen ? .body.weight(.semibold) : .body)
                .foregroundStyle(chosen ? style.onAccent : enabled ? style.text : style.muted)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(RoundedRectangle(cornerRadius: style.corner).fill(chosen ? style.accent : fill))
                .overlay(RoundedRectangle(cornerRadius: style.corner).strokeBorder(focused ? style.accent : outlined ? style.border : .clear, lineWidth: focused ? 3 : 1))
                .scaleEffect(focused ? 1.08 : configuration.isPressed ? 0.96 : 1)
                .animation(.easeOut(duration: 0.15), value: focused)
        }
    }
}

// The month with its days in weekday columns: bookable and booked days may be chosen; arrows move between `months`.
public struct BookingMonthView: View {
    let grid: BookingMonthGrid
    let locale: Locale
    let statuses: [String: BookingDayStatus]
    let booked: Set<String>
    let selected: String?
    let months: [String]
    let style: BookingCalendarStyle
    let labels: BookingCalendarLabels
    let onSelect: (String) -> Void
    let onMonth: ((String) -> Void)?

    public init(grid: BookingMonthGrid, locale: Locale, statuses: [String: BookingDayStatus] = [:], booked: Set<String> = [], selected: String? = nil,
                months: [String] = [], style: BookingCalendarStyle, labels: BookingCalendarLabels, onSelect: @escaping (String) -> Void,
                onMonth: ((String) -> Void)? = nil) {
        self.grid = grid
        self.locale = locale
        self.statuses = statuses
        self.booked = booked
        self.selected = selected
        self.months = months
        self.style = style
        self.labels = labels
        self.onSelect = onSelect
        self.onMonth = onMonth
    }

    private func neighbour(_ delta: Int) -> String? {
        guard let at = months.firstIndex(of: grid.month), months.indices.contains(at + delta) else { return nil }
        return months[at + delta]
    }

    private func arrow(_ delta: Int, symbol: String, label: String) -> some View {
        let target = neighbour(delta)
        return Button { if let target { onMonth?(target) } } label: { Image(systemName: symbol).frame(minWidth: 44, minHeight: 44) }
            .disabled(target == nil)
            .foregroundStyle(target == nil ? style.muted : style.text)
            .accessibilityLabel(label)
    }

    public var body: some View {
        var calendar = Calendar(identifier: .gregorian)
        calendar.locale = locale
        let short = calendar.shortStandaloneWeekdaySymbols
        let long = calendar.standaloneWeekdaySymbols
        return VStack(spacing: 8) {
            HStack {
                if !months.isEmpty { arrow(-1, symbol: "chevron.left", label: labels.previousMonth) }
                Spacer()
                Text(monthTitle(grid.month, locale: locale)).font(.headline).foregroundStyle(style.text).accessibilityAddTraits(.isHeader)
                Spacer()
                if !months.isEmpty { arrow(1, symbol: "chevron.right", label: labels.nextMonth) }
            }
            HStack(spacing: 4) {
                ForEach(grid.weekdays, id: \.self) { weekday in
                    Text(short[weekday]).font(.caption).foregroundStyle(style.muted).frame(maxWidth: .infinity).accessibilityLabel(long[weekday])
                }
            }
            ForEach(Array(monthDays(grid, statuses: statuses, booked: booked, selected: selected).enumerated()), id: \.offset) { _, week in
                HStack(spacing: 4) {
                    ForEach(0..<7, id: \.self) { column in
                        if let day = week[column] {
                            Button { onSelect(day.date) } label: { Text(String(day.day)).strikethrough(day.status == .closed) }
                                .buttonStyle(CellStyle(style: style, chosen: day.selected, outlined: day.status == .bookable, fill: day.booked ? style.booked : .clear))
                                .disabled(!day.selectable)
                                .accessibilityLabel(dayLabel(day, locale: locale, labels: labels))
                                .accessibilityAddTraits(day.selected ? .isSelected : [])
                        } else {
                            Color.clear.frame(maxWidth: .infinity, minHeight: 44).accessibilityHidden(true)
                        }
                    }
                }
            }
        }
        .padding(12)
        .background(RoundedRectangle(cornerRadius: style.corner).fill(style.surface))
    }
}

// The free times of a day in a grid of `columns`; the chosen one is filled.
public struct BookingTimesView: View {
    let times: [String]
    let selected: String?
    let label: String
    let columns: Int
    let style: BookingCalendarStyle
    let onSelect: (String) -> Void

    public init(times: [String], selected: String? = nil, label: String, columns: Int = 3, style: BookingCalendarStyle, onSelect: @escaping (String) -> Void) {
        precondition((1...8).contains(columns), "columns is 1 to 8")
        self.times = times
        self.selected = selected
        self.label = label
        self.columns = columns
        self.style = style
        self.onSelect = onSelect
    }

    public var body: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: columns), spacing: 8) {
            ForEach(times, id: \.self) { time in
                Button(time) { onSelect(time) }
                    .buttonStyle(CellStyle(style: style, chosen: time == selected, outlined: true, fill: .clear))
                    .accessibilityAddTraits(time == selected ? .isSelected : [])
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}
