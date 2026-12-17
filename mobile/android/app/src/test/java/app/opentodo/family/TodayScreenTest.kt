package app.opentodo.family

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class TodayScreenTest {
    @Test fun thePageSaysTheDayInItsWords() {
        val shown = TodayScreen.parse(
            """{"title":"Oggi","lead":"giovedì 17 dicembre","home":"Casa Rossi","faces":[{"name":"Ari","letter":"A","hue":"orange"}],
               "day":[{"above":["Cena",null,"Sam"],"text":"Pasta al forno"},{"above":["x"],"text":" "}],
               "groups":[{"name":"Tue","take":false,"rows":[{"id":"c1","name":"Lavastoviglie","below":"Cucina","picture":{"key":"utensils-crossed","hue":"orange"},"tick":true}]},
                         {"name":"Chi può?","take":true,"rows":[{"id":"c2","name":"Vetro","picture":{"key":"../x","hue":"teal"},"face":{"name":"Sam","letter":"S","hue":"blue"},"tick":true}]},
                         {"name":"Vuoto","take":false,"rows":[]}],
               "done":[{"name":"Letto","face":{"name":"Lia","letter":"L","hue":"pink"}}],
               "notice":{"text":"Fatto: letto","undo":true,"n":2},
               "words":{"take":"Prendo io","done":"Fatte oggi","empty":"Niente","undo":"Annulla","day":"La giornata"}}""",
        )!!
        assertEquals("Casa Rossi", shown.home)
        assertEquals(listOf("Cena · Sam" to "Pasta al forno"), shown.day)
        assertEquals(listOf("Tue", "Chi può?"), shown.groups.map { it.name })
        assertEquals(TodayScreen.Row("c1", "Lavastoviglie", "Cucina", "utensils-crossed" to "orange", null, true), shown.groups[0].rows[0])
        assertNull(shown.groups[1].rows[0].picture)
        assertEquals(Kit.Face("Sam", "S", "blue"), shown.groups[1].rows[0].face)
        assertEquals(listOf(TodayScreen.Done("Letto", Kit.Face("Lia", "L", "pink"))), shown.done)
        assertEquals(Triple("Fatto: letto", true, 2), shown.notice)
        assertEquals("Prendo io", shown.words["take"])
    }

    @Test fun whatIsNotAViewIsNothing() {
        assertNull(TodayScreen.parse("<html>"))
        assertNull(TodayScreen.parse("""{"groups":[]}"""))
    }

    @Test fun eachPictureHasADrawing() {
        assertEquals(19, TodayScreen.PICTURES.size)
    }
}
