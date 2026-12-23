package app.opentodo.family

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.ZoneId
import java.time.ZonedDateTime

class DailyPlanTest {
    private val rome = ZoneId.of("Europe/Rome")
    private fun at(day: Int, hour: Int, minute: Int = 0) = ZonedDateTime.of(2026, 12, day, hour, minute, 0, 0, rome)

    @Test fun todayAndTomorrowAtTheHour() {
        val plan = DailyPlan.parse("""{"hour":8,"title":"There is something for you today.","open":"/#/today","days":["2026-12-17","2026-12-18"],"inbox":true}""")
        assertTrue(plan.inbox)
        assertEquals(listOf(at(17, 8), at(18, 8)).map { it.toInstant().toEpochMilli() }, plan.moments(at(17, 7)))
    }

    @Test fun notWhenTheHourHasPassed() {
        val plan = DailyPlan.parse("""{"hour":8,"title":"t","open":"/","days":["2026-12-17","2026-12-18"]}""")
        assertEquals(listOf(at(18, 8).toInstant().toEpochMilli()), plan.moments(at(17, 8, 1)))
        assertFalse(plan.inbox)
    }

    @Test fun nothingWithoutAnHourOrDays() {
        assertTrue(DailyPlan.parse("""{"hour":-1,"title":"t","days":["2026-12-17"]}""").moments(at(17, 1)).isEmpty())
        assertTrue(DailyPlan.parse("""{"hour":8,"title":"t","days":[]}""").moments(at(17, 1)).isEmpty())
        assertTrue(DailyPlan.parse("{}").moments(at(17, 1)).isEmpty())
        assertTrue(DailyPlan.parse("not json").moments(at(17, 1)).isEmpty())
        assertTrue(DailyPlan.parse(null).moments(at(17, 1)).isEmpty())
    }

    @Test fun atMostTwoAndBadDaysSkipped() {
        val plan = DailyPlan.parse("""{"hour":9,"title":"t","days":["2026-12-19","nope","2026-12-17","2026-12-18","2026-12-17"]}""")
        assertEquals(2, plan.moments(at(17, 1)).size)
        assertEquals(at(17, 9).toInstant().toEpochMilli(), plan.moments(at(17, 1))[0])
    }

    @Test fun onlyPathsOfTheHome() {
        assertEquals("/#/today", DailyPlan.safePath("/#/today"))
        assertEquals("/", DailyPlan.safePath("//evil.example"))
        assertEquals("/", DailyPlan.safePath("https://evil.example"))
        assertEquals("/", DailyPlan.safePath("/\\evil"))
        assertEquals("/", DailyPlan.safePath(null))
    }

    @Test fun familyIsKnownByItsManifest() {
        assertTrue(FamilyCheck.isFamily("""{"name":"OpenTodo Family","short_name":"Family"}"""))
        assertTrue(FamilyCheck.isFamily("""{"name":"OpenTodoFamily"}"""))
        assertFalse(FamilyCheck.isFamily("""{"name":"OpenTodo"}"""))
        assertFalse(FamilyCheck.isFamily("<html>"))
    }
}
