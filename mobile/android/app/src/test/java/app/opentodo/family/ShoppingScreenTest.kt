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

    @Test fun theHomeItsFacesAndTheAislePictures() {
        val shown = ShoppingScreen.parse(
            """{"title":"Spesa","home":"Casa Rossi","faces":[{"name":"Ari","letter":"A","hue":"orange"},{"name":"x","letter":""}],
               "sections":[{"name":"Frutta","picture":{"key":"produce","hue":"green"},"items":[]},
               {"name":"Mio","picture":{"key":"../x","hue":"green"},"items":[]}]}""",
        )!!
        assertEquals("Casa Rossi", shown.home)
        assertEquals(listOf(ShoppingScreen.Face("Ari", "A", "orange")), shown.faces)
        assertEquals("produce" to "green", shown.sections[0].picture)
        assertNull(shown.sections[1].picture)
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
