package app.opentodo.family

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BridgeTest {
    @Test fun theScriptNamesTheVersionAndTheCapabilities() {
        val script = Bridge.script("0.6.0", Bridge.visible(true))
        assertTrue(script.contains("app: \"0.6.0\""))
        assertTrue(script.contains("""["screen","notify","server","bar","shopping","today"]"""))
        assertTrue(script.contains("bridge: 1"))
    }

    @Test fun aHiddenRunCannotLeaveTheHome() {
        assertTrue("background" in Bridge.HIDDEN)
        assertFalse("server" in Bridge.HIDDEN)
        assertFalse("screen" in Bridge.HIDDEN)
        assertFalse("background" in Bridge.visible(true))
    }

    @Test fun onlyAPhoneDrawsTheBar() {
        assertTrue("bar" in Bridge.visible(true))
        assertFalse("bar" in Bridge.visible(false))
        assertFalse("shopping" in Bridge.visible(false))
        assertFalse("today" in Bridge.visible(false))
        assertFalse("bar" in Bridge.HIDDEN)
    }

    @Test fun aVersionCannotBreakOutOfTheScript() {
        assertTrue(Bridge.script("\"; alert(1); \"", Bridge.visible(true)).contains("""app: "\"; alert(1); \"""""))
    }
}

class OriginOfTest {
    @Test fun aWholeLinkGivesItsOrigin() {
        org.junit.Assert.assertEquals("https://family.example", ServerAddress.originOf("https://family.example/#/today"))
        org.junit.Assert.assertEquals("http://192.168.1.4:8080", ServerAddress.originOf(" http://192.168.1.4:8080/ "))
        org.junit.Assert.assertEquals("family.example", ServerAddress.originOf("family.example"))
        org.junit.Assert.assertEquals("https://family.example", ServerAddress.originOf("https://family.example"))
    }
}
