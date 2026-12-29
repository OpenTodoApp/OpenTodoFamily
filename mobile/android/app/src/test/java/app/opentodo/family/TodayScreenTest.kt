package app.opentodo.family

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class TodayScreenTest {
    @Test fun thePageSaysTheDayInItsWords() {
        val shown = TodayScreen.parse(
            """{"title":"Oggi","lead":"giovedì 17 dicembre","home":"Casa Rossi","faces":[{"name":"Ari","letter":"A","hue":"orange"}],
               "day":[{"above":["Cena",null,"Sam"],"text":"Pasta al forno","face":{"name":"Sam","letter":"S","hue":"blue"}},{"above":["x"],"text":" "}],
               "groups":[{"name":"Tue","take":false,"rows":[{"id":"c1","name":"Lavastoviglie","below":"Cucina","picture":{"key":"utensils-crossed","hue":"orange"},"tick":true}]},
                         {"name":"Chi può?","take":true,"rows":[{"id":"c2","name":"Vetro","picture":{"key":"../x","hue":"teal"},"face":{"name":"Sam","letter":"S","hue":"blue"},"tick":true}]},
                         {"name":"Vuoto","take":false,"rows":[]}],
               "done":[{"name":"Letto","face":{"name":"Lia","letter":"L","hue":"pink"}}],
               "notice":{"text":"Fatto: letto","undo":true,"n":2},
               "words":{"take":"Prendo io","done":"Fatte oggi","empty":"Niente","undo":"Annulla","day":"La giornata"}}""",
        )!!
        assertEquals("Casa Rossi", shown.home)
        assertEquals(listOf(TodayScreen.Brief("Cena · Sam", "Pasta al forno", Kit.Face("Sam", "S", "blue"))), shown.day)
        assertEquals(listOf("Tue", "Chi può?"), shown.groups.map { it.name })
        assertEquals(TodayScreen.Row("c1", "Lavastoviglie", "Cucina", "utensils-crossed" to "orange", null, true), shown.groups[0].rows[0])
        assertNull(shown.groups[1].rows[0].picture)
        assertNull(shown.me)
        assertNull(shown.scene)
        assertEquals(Kit.Face("Sam", "S", "blue"), shown.groups[1].rows[0].face)
        assertEquals(listOf(TodayScreen.Done("Letto", Kit.Face("Lia", "L", "pink"))), shown.done)
        assertEquals(Triple("Fatto: letto", true, 2), shown.notice)
        assertEquals("Prendo io", shown.words["take"])
    }

    @Test fun whatIsNotAViewIsNothing() {
        assertNull(TodayScreen.parse("<html>"))
        assertNull(TodayScreen.parse("""{"groups":[]}"""))
    }

    @Test fun theHouseMyTilesAndTheFacesDrawn() {
        val shown = TodayScreen.parse(
            """{"title":"Mercoledì","lead":"23 dicembre","home":"Casa","faces":[],
               "me":{"name":"Ari","letter":"A","hue":"orange","drawing":"cat","mood":"happy"},
               "scene":{"lit":12,"evening":true},"calm":"La tua parte è fatta",
               "groups":[{"name":"Ari, 2 cose","take":false,"mine":true,"rows":[{"id":"c1","name":"Pacco","picture":{"key":"package","hue":"orange"},"tick":true}]},
                         {"name":"Altri","take":false,"people":true,"rows":[{"id":"c2","name":"Letto","picture":{"key":"note","hue":"blue"},"face":{"name":"Bo","letter":"B","hue":"teal","drawing":"../x","mood":"sad"},"tick":true}]}],
               "done":[],"words":{}}""",
        )!!
        assertEquals(Kit.Face("Ari", "A", "orange", "cat", "happy"), shown.me)
        assertEquals(8 to true, shown.scene)
        assertEquals("La tua parte è fatta", shown.calm)
        assertEquals(listOf(true, false), shown.groups.map { it.mine })
        assertEquals(listOf(false, true), shown.groups.map { it.people })
        assertEquals(Kit.Face("Bo", "B", "teal"), shown.groups[1].rows[0].face)
    }

    @Test fun eachChorePictureOfThePageHasADrawing() {
        val drawings = org.json.JSONObject(javaClass.classLoader!!.getResource("drawings/drawings.json")!!.readText(Charsets.UTF_8))
        for (key in listOf("utensils", "utensils-crossed", "washing-machine", "shirt", "trash-2", "sprout", "flower-2", "paw-print", "bed-double",
            "toy-brick", "backpack", "book-open", "bath", "brush-cleaning", "chef-hat", "refrigerator", "shopping-cart", "car", "package", "note")) {
            assertTrue(key, drawings.has("chore-$key"))
        }
        // Every shape is only M, L, C and Z, with the numbers each one takes.
        for (name in drawings.keys()) {
            val parts = drawings.getJSONObject(name).getJSONArray("parts")
            for (i in 0 until parts.length()) for ((letter, numbers) in Drawings.commands(parts.getJSONObject(i).getString("p"))) {
                assertEquals("$name $letter", mapOf('M' to 2, 'L' to 2, 'C' to 6, 'Z' to 0)[letter], numbers.size)
            }
        }
    }
}
