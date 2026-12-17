package app.opentodo.family

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class TabBarTest {
    private val page = """
        {"places":[{"id":"today","label":"Oggi"},{"id":"lists","label":"Liste"}],"current":"lists","add":"Nuova faccenda",
         "colours":{"bar":"#ffffff","well":"#e7e9ec","ink":"#17191c","soft":"#5c6169","line":"#dee0e3"},"dark":false}
    """

    @Test fun thePageSaysItsPlacesInItsLanguage() {
        val state = TabBar.parse(page)!!
        assertEquals(listOf("today" to "Oggi", "lists" to "Liste"), state.places)
        assertEquals("lists", state.current)
        assertEquals(0xFFFFFFFF.toInt(), state.colours["bar"])
        assertEquals(0xFF17191C.toInt(), state.colours["ink"])
        assertEquals(false, state.dark)
        assertEquals("Nuova faccenda", state.add)
    }

    @Test fun onTheSettingsNoPlaceIsOpen() {
        assertNull(TabBar.parse("""{"places":[{"id":"today","label":"Today"}],"current":null}""")!!.current)
    }

    @Test fun noPlacesMeansNoBar() {
        assertTrue(TabBar.parse("""{"places":[]}""")!!.places.isEmpty())
    }

    @Test fun whatIsNotAPlaceIsLeftOut() {
        val state = TabBar.parse(
            """{"places":[{"id":"x');alert(1)//","label":"Bad"},{"id":"meals","label":" "},{"id":"home","label":"Home"}],
               "current":"../x","colours":{"bar":"red","ink":"#12345"}}""",
        )!!
        assertEquals(listOf("home" to "Home"), state.places)
        assertNull(state.current)
        assertTrue(state.colours.isEmpty())
        assertNull(state.dark)
        assertNull(state.add)
    }

    @Test fun theHuesAreGroundAndInk() {
        val state = TabBar.parse(
            """{"places":[],"hues":{"orange":["#ffe9e1","#8b3104"],"x');":["#000000","#ffffff"],"blue":["red","#ffffff"]}}""",
        )!!
        assertEquals(mapOf("orange" to (0xFFFFE9E1.toInt() to 0xFF8B3104.toInt())), state.hues)
    }

    @Test fun notJsonIsNothing() {
        assertNull(TabBar.parse("<html>"))
    }

    @Test fun theTapOpensThePlaceByItsAddress() {
        assertEquals("location.hash = \"#/lists\"", TabBar.script("lists"))
        assertFalse(TabBar.ICONS.isEmpty())
    }
}
