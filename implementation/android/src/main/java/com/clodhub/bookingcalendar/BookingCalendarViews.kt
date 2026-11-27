package com.clodhub.bookingcalendar

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import java.time.format.TextStyle
import java.util.Locale

// The application's look: colours and the corner radius.
data class BookingCalendarStyle(
    val text: Color,
    val muted: Color,
    val accent: Color,
    val onAccent: Color,
    val border: Color,
    val surface: Color,
    val booked: Color,
    val corner: Dp,
)

// A day or a time: filled when chosen, outlined when it may be chosen; at least 48 dp high for touch.
@Composable
private fun Cell(text: String, description: String, chosen: Boolean, outlined: Boolean, enabled: Boolean, fill: Color, struck: Boolean,
                 style: BookingCalendarStyle, onClick: () -> Unit, modifier: Modifier) {
    val shape = RoundedCornerShape(style.corner)
    Box(
        modifier
            .defaultMinSize(minHeight = 48.dp)
            .background(if (chosen) style.accent else fill, shape)
            .border(1.dp, if (outlined && !chosen) style.border else Color.Transparent, shape)
            .clickable(enabled = enabled, onClick = onClick)
            .semantics(mergeDescendants = true) {
                contentDescription = description
                role = Role.Button
                selected = chosen
                if (!enabled) disabled()
            },
        contentAlignment = Alignment.Center,
    ) {
        Text(text, color = if (chosen) style.onAccent else if (enabled) style.text else style.muted,
            fontWeight = if (chosen) FontWeight.SemiBold else FontWeight.Normal, textDecoration = if (struck) TextDecoration.LineThrough else null)
    }
}

// The month with its days in weekday columns: bookable and booked days may be chosen; arrows move between `months`.
@Composable
fun BookingMonthView(
    grid: BookingMonthGrid,
    locale: Locale,
    style: BookingCalendarStyle,
    labels: BookingCalendarLabels,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    statuses: Map<String, BookingDayStatus> = emptyMap(),
    booked: Set<String> = emptySet(),
    selected: String? = null,
    months: List<String> = emptyList(),
    onMonth: ((String) -> Unit)? = null,
) {
    val at = months.indexOf(grid.month)
    @Composable
    fun arrow(delta: Int, symbol: String, description: String) {
        val target = if (at >= 0) months.getOrNull(at + delta) else null
        Cell(symbol, description, chosen = false, outlined = false, enabled = target != null, fill = Color.Transparent, struck = false, style = style,
            onClick = { if (target != null) onMonth?.invoke(target) }, modifier = Modifier.defaultMinSize(minWidth = 48.dp))
    }
    Column(modifier.background(style.surface, RoundedCornerShape(style.corner)).padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            if (months.isNotEmpty()) arrow(-1, "‹", labels.previousMonth)
            Spacer(Modifier.weight(1f))
            Text(monthTitle(grid.month, locale), color = style.text, fontWeight = FontWeight.SemiBold,
                modifier = Modifier.semantics { heading() })
            Spacer(Modifier.weight(1f))
            if (months.isNotEmpty()) arrow(1, "›", labels.nextMonth)
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            for (weekday in grid.weekdays) {
                Text(weekdayName(weekday, locale), color = style.muted, modifier = Modifier.weight(1f).semantics {
                    contentDescription = weekdayName(weekday, locale, TextStyle.FULL_STANDALONE)
                })
            }
        }
        for (week in monthDays(grid, statuses, booked, selected)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                for (day in week) {
                    if (day == null) {
                        Spacer(Modifier.weight(1f))
                    } else {
                        Cell(day.day.toString(), dayLabel(day, locale, labels), chosen = day.selected, outlined = day.status == BookingDayStatus.BOOKABLE,
                            enabled = day.selectable, fill = if (day.booked) style.booked else Color.Transparent, struck = day.status == BookingDayStatus.CLOSED,
                            style = style, onClick = { onSelect(day.date) }, modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

// The free times of a day in rows of `columns`; the chosen one is filled.
@Composable
fun BookingTimesView(
    times: List<String>,
    label: String,
    style: BookingCalendarStyle,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    selected: String? = null,
    columns: Int = 3,
) {
    require(columns in 1..8) { "columns is a whole number from 1 to 8" }
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        for (row in times.chunked(columns)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (time in row) {
                    Cell(time, time, chosen = time == selected, outlined = true, enabled = true, fill = Color.Transparent, struck = false, style = style,
                        onClick = { onSelect(time) }, modifier = Modifier.weight(1f))
                }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}
