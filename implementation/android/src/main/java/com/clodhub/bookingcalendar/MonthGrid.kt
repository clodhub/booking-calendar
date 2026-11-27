package com.clodhub.bookingcalendar

import java.time.DateTimeException
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.format.TextStyle
import java.util.Locale

// The month a booking screen shows. Months are YYYY-MM and dates YYYY-MM-DD on the business's clock; weekdays are 0
// (Sunday) to 6 (Saturday), as opening-hours numbers them.
enum class BookingDayStatus(val code: String) {
    BOOKABLE("bookable"), CLOSED("closed"), BY_APPOINTMENT("by_appointment"), TOO_SOON("too_soon"), TOO_SHORT("too_short");

    companion object {
        fun of(code: String): BookingDayStatus? = entries.firstOrNull { it.code == code }
    }
}

// weekdays: the weekday of each column, starting with firstWeekday; weeks: four to six weeks of seven cells, a date or
// null outside the month.
data class BookingMonthGrid(val month: String, val firstWeekday: Int, val weekdays: List<Int>, val weeks: List<List<String?>>)

data class BookingCalendarDay(val date: String, val day: Int, val status: BookingDayStatus?, val booked: Boolean, val selected: Boolean, val selectable: Boolean)

// Texts in the customer's language: what each day's state is called, read after the date.
data class BookingCalendarLabels(
    val bookable: String,
    val closed: String,
    val byAppointment: String,
    val tooSoon: String,
    val tooShort: String,
    val booked: String,
    val previousMonth: String,
    val nextMonth: String,
) {
    fun name(status: BookingDayStatus): String = when (status) {
        BookingDayStatus.BOOKABLE -> bookable
        BookingDayStatus.CLOSED -> closed
        BookingDayStatus.BY_APPOINTMENT -> byAppointment
        BookingDayStatus.TOO_SOON -> tooSoon
        BookingDayStatus.TOO_SHORT -> tooShort
    }
}

private val MONTH = Regex("""(\d{4})-(0[1-9]|1[0-2])""")
private val DATE = Regex("""(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])""")

private fun yearMonth(month: String): YearMonth {
    val match = requireNotNull(MONTH.matchEntire(month)) { "month is YYYY-MM from 1900" }
    val year = match.groupValues[1].toInt()
    require(year >= 1900) { "month is YYYY-MM from 1900" }
    return YearMonth.of(year, match.groupValues[2].toInt())
}

private fun localDate(date: String): LocalDate {
    val match = requireNotNull(DATE.matchEntire(date)) { "date is a real YYYY-MM-DD from 1900" }
    require(match.groupValues[1].toInt() >= 1900) { "date is a real YYYY-MM-DD from 1900" }
    return try {
        LocalDate.of(match.groupValues[1].toInt(), match.groupValues[2].toInt(), match.groupValues[3].toInt())
    } catch (error: DateTimeException) {
        throw IllegalArgumentException("date is a real YYYY-MM-DD from 1900", error)
    }
}

private fun text(month: YearMonth) = "%04d-%02d".format(Locale.ROOT, month.year, month.monthValue)

// 0 (Sunday) to 6 (Saturday).
private fun weekday(day: DayOfWeek) = day.value % 7

// The month's weeks, starting on firstWeekday (0 Sunday to 6 Saturday).
fun monthGrid(month: String, firstWeekday: Int): BookingMonthGrid {
    val yearMonth = yearMonth(month)
    require(firstWeekday in 0..6) { "firstWeekday is a whole number from 0 to 6" }
    val cells = MutableList<String?>((weekday(yearMonth.atDay(1).dayOfWeek) - firstWeekday + 7) % 7) { null }
    for (day in 1..yearMonth.lengthOfMonth()) cells.add("$month-%02d".format(Locale.ROOT, day))
    while (cells.size % 7 != 0) cells.add(null)
    return BookingMonthGrid(month, firstWeekday, List(7) { (firstWeekday + it) % 7 }, cells.chunked(7))
}

// The month `delta` months after (or before) `month`, from 1900 to 9999.
fun shiftMonth(month: String, delta: Int): String {
    val shifted = yearMonth(month).plusMonths(delta.toLong())
    require(shifted.year in 1900..9999) { "the month falls outside 1900 to 9999" }
    return text(shifted)
}

// The months a booking may reach: the month of the earliest bookable date and those after it, `count` in all (1 to 36).
fun bookingMonths(earliestDate: String, count: Int): List<String> {
    val first = YearMonth.from(localDate(earliestDate))
    require(count in 1..36) { "count is a whole number from 1 to 36" }
    return List(count) { shiftMonth(text(first), it) }
}

// What each cell of the grid shows: the day's status from the server (null when it gave none), whether the customer
// has a booking that day, whether it is the selected day, and whether it may be chosen: a bookable day or a booked one.
fun monthDays(grid: BookingMonthGrid, statuses: Map<String, BookingDayStatus> = emptyMap(), booked: Set<String> = emptySet(), selected: String? = null): List<List<BookingCalendarDay?>> =
    grid.weeks.map { week ->
        week.map { date ->
            date?.let {
                val status = statuses[it]
                val isBooked = it in booked
                BookingCalendarDay(it, it.takeLast(2).toInt(), status, isBooked, it == selected, status == BookingDayStatus.BOOKABLE || isBooked)
            }
        }
    }

// The full date as TalkBack says it, such as "Monday, 1 March 2027".
fun spokenDate(date: String, locale: Locale): String = DateTimeFormatter.ofLocalizedDate(FormatStyle.FULL).withLocale(locale).format(localDate(date))

// The month's name and year with a capital first letter, such as "March 2027" or "Marzo 2027".
fun monthTitle(month: String, locale: Locale): String =
    DateTimeFormatter.ofPattern("LLLL yyyy", locale).format(yearMonth(month)).replaceFirstChar { it.titlecase(locale) }

// A weekday's name, 0 (Sunday) to 6 (Saturday).
fun weekdayName(weekday: Int, locale: Locale, style: TextStyle = TextStyle.SHORT_STANDALONE): String =
    DayOfWeek.of(if (weekday == 0) 7 else weekday).getDisplayName(style, locale)

// What TalkBack says for a day: the full date, its state, and the customer's booking.
fun dayLabel(day: BookingCalendarDay, locale: Locale, labels: BookingCalendarLabels): String =
    listOfNotNull(spokenDate(day.date, locale), day.status?.let(labels::name), if (day.booked) labels.booked else null).joinToString(", ")
