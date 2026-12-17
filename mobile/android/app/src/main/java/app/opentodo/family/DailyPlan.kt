package app.opentodo.family

import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime

/**
 * The daily notification as the web app hands it over (`scheduleDaily`): `{hour, title, open, days, inbox}`. `days` are
 * the dates on which the person has a chore open; each gets one notification at `hour` there, unless that has passed.
 * `inbox` says whether to read the server's inbox in the background. Pure, so it is unit-tested.
 */
data class DailyPlan(val hour: Int, val title: String, val open: String, val days: List<LocalDate>, val inbox: Boolean) {
    /** The moments still to come, at most two. */
    fun moments(now: ZonedDateTime, zone: ZoneId = now.zone): List<Long> {
        if (hour !in 0..23 || title.isEmpty()) return emptyList()
        return days.map { it.atTime(hour, 0).atZone(zone) }
            .filter { it.isAfter(now) }
            .map { it.toInstant().toEpochMilli() }
            .distinct()
            .sorted()
            .take(MAX)
    }

    companion object {
        const val MAX = 2
        val NONE = DailyPlan(-1, "", "/", emptyList(), false)

        fun parse(json: String?): DailyPlan {
            if (json == null) return NONE
            return try {
                val o = JSONObject(json)
                val days = o.optJSONArray("days")
                val list = (0 until (days?.length() ?: 0)).mapNotNull { i ->
                    try { LocalDate.parse(days!!.getString(i)) } catch (e: Exception) { null }
                }
                DailyPlan(o.optInt("hour", -1), o.optString("title").take(200), safePath(o.optString("open")), list, o.optBoolean("inbox"))
            } catch (e: Exception) {
                NONE
            }
        }

        /** A path of the home's own app, never another address: `/#/today`. */
        fun safePath(path: String?): String =
            if (path != null && path.startsWith("/") && !path.startsWith("//") && !path.contains('\\') && path.length < 200) path else "/"
    }
}
