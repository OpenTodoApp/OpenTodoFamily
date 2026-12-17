package app.opentodo.family

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BridgeTest {
    @Test fun theScriptNamesTheVersionAndTheCapabilities() {
        val script = Bridge.script("0.6.0", Bridge.VISIBLE)
        assertTrue(script.contains("app: \"0.6.0\""))
        assertTrue(script.contains("""["screen","notify","server"]"""))
        assertTrue(script.contains("bridge: 1"))
    }

    @Test fun aHiddenRunCannotLeaveTheHome() {
        assertTrue("background" in Bridge.HIDDEN)
        assertFalse("server" in Bridge.HIDDEN)
        assertFalse("screen" in Bridge.HIDDEN)
        assertFalse("background" in Bridge.VISIBLE)
    }

    @Test fun aVersionCannotBreakOutOfTheScript() {
        assertTrue(Bridge.script("\"; alert(1); \"", Bridge.VISIBLE).contains("""app: "\"; alert(1); \"""""))
    }
}
