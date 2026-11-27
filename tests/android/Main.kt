@file:Suppress("UNCHECKED_CAST")

import com.clodhub.bookingcalendar.BookingCalendarDay
import com.clodhub.bookingcalendar.BookingCalendarLabels
import com.clodhub.bookingcalendar.BookingDayStatus
import com.clodhub.bookingcalendar.BookingMonthGrid
import com.clodhub.bookingcalendar.bookingMonths
import com.clodhub.bookingcalendar.dayLabel
import com.clodhub.bookingcalendar.monthDays
import com.clodhub.bookingcalendar.monthGrid
import com.clodhub.bookingcalendar.monthTitle
import com.clodhub.bookingcalendar.shiftMonth
import com.clodhub.bookingcalendar.spokenDate
import com.clodhub.bookingcalendar.weekdayName
import java.io.File
import java.time.format.TextStyle
import java.util.Locale
import kotlin.system.exitProcess

// Runs the shared fixtures (tests/fixtures/month-grids.json) against the Kotlin month grid on the JVM, with the values it
// refuses, and the spoken texts. The Compose views are compiled by the Android Gradle plugin (tests/android/compose).
// Run from the package root.
fun check(condition: Boolean, message: String) {
    if (!condition) { System.err.println("FAILED: $message"); exitProcess(1) }
}

fun refused(block: () -> Unit): Boolean = try { block(); false } catch (error: IllegalArgumentException) { true }

fun number(value: Any?) = (value as Long).toInt()

fun main() {
    val fixture = Json.parse(File("tests/fixtures/month-grids.json").readText()) as Map<String, Any?>
    var assertions = 0
    for (item in fixture["grids"] as List<Map<String, Any?>>) {
        val expected = item["grid"] as Map<String, Any?>
        val grid = BookingMonthGrid(expected["month"] as String, number(expected["firstWeekday"]), (expected["weekdays"] as List<Long>).map { it.toInt() },
            expected["weeks"] as List<List<String?>>)
        check(monthGrid(item["month"] as String, number(item["firstWeekday"])) == grid, "${item["name"]}")
        assertions++
    }
    for (item in fixture["bookingMonths"] as List<Map<String, Any?>>) {
        check(bookingMonths(item["earliestDate"] as String, number(item["count"])) == item["months"], "${item["name"]}")
        assertions++
    }
    for (row in fixture["shifts"] as List<List<Any?>>) {
        check(shiftMonth(row[0] as String, number(row[1])) == row[2], "shift $row")
        assertions++
    }
    for (item in fixture["monthDays"] as List<Map<String, Any?>>) {
        val statuses = (item["statuses"] as Map<String, String>).mapValues { BookingDayStatus.of(it.value)!! }
        val days = monthDays(monthGrid(item["month"] as String, number(item["firstWeekday"])), statuses, (item["booked"] as List<String>).toSet(), item["selected"] as String?)
        val expected = (item["days"] as List<List<Map<String, Any?>?>>).map { week ->
            week.map { cell ->
                cell?.let {
                    BookingCalendarDay(it["date"] as String, number(it["day"]), (it["status"] as String?)?.let { code -> BookingDayStatus.of(code)!! },
                        it["booked"] as Boolean, it["selected"] as Boolean, it["selectable"] as Boolean)
                }
            }
        }
        check(days == expected, "${item["name"]}")
        assertions++
    }
    val invalid = fixture["invalid"] as Map<String, List<Any>>
    for (month in invalid.getValue("months").map { it as String }) check(refused { monthGrid(month, 1) } && refused { shiftMonth(month, 1) }, "month $month is refused")
    for (date in invalid.getValue("dates")) check(refused { bookingMonths(date as String, 3) }, "date $date is refused")
    for (weekday in invalid.getValue("firstWeekdays")) if (weekday is Long) check(refused { monthGrid("2027-03", weekday.toInt()) }, "weekday $weekday is refused")
    for (count in invalid.getValue("counts")) if (count is Long) check(refused { bookingMonths("2027-03-01", count.toInt()) }, "count $count is refused")
    check(refused { shiftMonth("9999-12", 1) } && refused { shiftMonth("1900-01", -1) }, "months outside 1900 to 9999 are refused")
    check(BookingDayStatus.entries.map { it.code } == listOf("bookable", "closed", "by_appointment", "too_soon", "too_short"), "the day statuses")

    // Texts from the JVM's own locale data: only their parts are fixed.
    val british = Locale.forLanguageTag("en-GB")
    check(spokenDate("2027-03-01", british).let { it.startsWith("Monday") && it.endsWith("1 March 2027") }, "spoken date ${spokenDate("2027-03-01", british)}")
    check(spokenDate("2027-03-01", Locale.forLanguageTag("es")).endsWith("1 de marzo de 2027"), "spoken date in Spanish")
    check(monthTitle("2027-03", british) == "March 2027", "month title ${monthTitle("2027-03", british)}")
    check(weekdayName(0, Locale.ENGLISH) == "Sun" && weekdayName(1, Locale.ENGLISH, TextStyle.FULL_STANDALONE) == "Monday", "weekday names")
    val labels = BookingCalendarLabels("available", "closed", "by appointment only", "too soon to book", "no time long enough", "you have a booking", "Previous month", "Next month")
    val label = dayLabel(BookingCalendarDay("2027-03-07", 7, BookingDayStatus.CLOSED, true, false, true), british, labels)
    check(label == spokenDate("2027-03-07", british) + ", closed, you have a booking", "day label $label")
    assertions += 11
    println("booking-calendar Kotlin checks passed: $assertions assertions")
}
