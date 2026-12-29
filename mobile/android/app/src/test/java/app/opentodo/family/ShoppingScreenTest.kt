package app.opentodo.family

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ShoppingScreenTest {
    @Test fun thePageSaysWhatToShowInItsWords() {
        val shown = ShoppingScreen.parse(
            """{"title":"Spesa","left":"3 cose","sections":[{"name":"Frigo","items":[{"id":"a","name":"latte","detail":"2"}]},
               {"items":[{"id":"b","name":"pane"}]}],"ticked":[{"id":"c","name":"uova"}],"lists":[{"id":"l1","name":"Farmacia"}],
               "notice":{"text":"latte: nel carrello","undo":true,"n":4},
               "words":{"add":"Cosa serve?","ticked":"Nel carrello","empty":"Niente","undo":"Annulla","edit":"Corsie","shopping":"Spesa"}}""",
        )!!
        assertEquals("Spesa", shown.title)
        assertEquals(listOf("Frigo", null), shown.sections.map { it.name })
        assertEquals(ShoppingScreen.Item("a", "latte", "2"), shown.sections[0].items[0])
        assertNull(shown.sections[1].items[0].detail)
        assertEquals(listOf("uova"), shown.ticked.map { it.name })
        assertEquals(listOf("l1" to "Farmacia"), shown.lists)
        assertEquals(Triple("latte: nel carrello", true, 4), shown.notice)
        assertEquals("Annulla", shown.words["undo"])
    }

    @Test fun theHomeItsFacesAndTheColourOfEachAisle() {
        val shown = ShoppingScreen.parse(
            """{"title":"Spesa","home":"Casa Rossi","faces":[{"name":"Ari","letter":"A","hue":"orange"},{"name":"x","letter":""}],
               "sections":[{"name":"Frutta","aisle":"produce","items":[]},
               {"name":"Mio","aisle":"../x","items":[]},{"name":"Feste","hue":"pink","items":[]},{"name":"Brutto","hue":"<b>","items":[]}]}""",
        )!!
        assertEquals("Casa Rossi", shown.home)
        assertEquals(listOf(Kit.Face("Ari", "A", "orange")), shown.faces)
        // An older server does not say the colour: a ready-made aisle has its own.
        assertEquals(listOf("green", "slate", "pink", "slate"), shown.sections.map { it.hue })
        assertNull(shown.me)
        assertNull(shown.evening)
    }

    @Test fun thingsAreDrawnUnderTheSky() {
        val shown = ShoppingScreen.parse(
            """{"title":"Spesa","me":{"name":"Ari","letter":"A","hue":"orange","drawing":"cat","mood":"happy"},"scene":{"evening":true},
               "sections":[{"hue":"blue","items":[{"id":"a","name":"latte","drawing":"food-milk"},{"id":"b","name":"x","drawing":"../x"}]}],
               "ticked":[{"id":"c","name":"mele","drawing":"food-apple"}]}""",
        )!!
        assertEquals(Kit.Face("Ari", "A", "orange", "cat", "happy"), shown.me)
        assertEquals(true, shown.evening)
        assertEquals(listOf("food-milk", null), shown.sections[0].items.map { it.drawing })
        assertEquals("food-apple", shown.ticked[0].drawing)
    }

    @Test fun aThingIsSomebodys() {
        val items = ShoppingScreen.parse(
            """{"title":"Spesa","sections":[{"items":[
               {"id":"a","name":"latte","face":{"name":"Ari","letter":"A","hue":"orange","drawing":"cat"},"whose":"ci pensa Ari","claim":"Non ci penso io"},
               {"id":"b","name":"pane","face":{"letter":""}}]}]}""",
        )!!.sections[0].items
        assertEquals(Kit.Face("Ari", "A", "orange", "cat"), items[0].face)
        assertEquals("ci pensa Ari", items[0].whose)
        assertEquals("Non ci penso io", items[0].claim)
        // An older page, or a helper's, says none of it.
        assertEquals(ShoppingScreen.Item("b", "pane", null), items[1])
    }

    @Test fun whatIsNotAViewIsNothing() {
        assertNull(ShoppingScreen.parse("<html>"))
        assertNull(ShoppingScreen.parse("""{"sections":[]}"""))
    }

    @Test fun itemsWithoutANameAreLeftOut() {
        val shown = ShoppingScreen.parse("""{"title":"S","sections":[{"items":[{"id":"","name":"x"},{"id":"a","name":" "}]}]}""")!!
        assertEquals(0, shown.sections[0].items.size)
    }

    @Test fun anIntentIsDataInTheScript() {
        val intent = JSONObject().put("kind", "add").put("line", "'); alert(1); ('")
        assertEquals(
            """dispatchEvent(new CustomEvent('family-intent', { detail: {"kind":"add","line":"'); alert(1); ('"} }))""",
            ShoppingScreen.script(intent),
        )
    }
}
