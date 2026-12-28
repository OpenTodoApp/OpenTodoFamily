package app.opentodo.family

import android.content.res.Configuration
import android.view.View
import android.view.Window
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/**
 * Edge to edge, as Android 15 wants: the content keeps clear of the bars and the keyboard, on the page's colour. A bar of
 * places, when there is one, reaches under the system's navigation and steps aside for the keyboard. With `top`, the
 * content goes up behind the clock and is told how much room that takes: the home's sky begins there.
 */
object Insets {
    fun pad(root: View, window: Window, bar: View? = null, wanted: () -> Boolean = { false }, top: ((Int) -> Unit)? = null) {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val night = (root.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        look(root, window, night)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val keyboard = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
            val withBar = bar != null && wanted() && keyboard == 0
            bar?.visibility = if (withBar) View.VISIBLE else View.GONE
            val dp = v.resources.displayMetrics.density
            bar?.setPadding((12 * dp).toInt(), (8 * dp).toInt(), (12 * dp).toInt(), (if (withBar) bars.bottom else 0) + (8 * dp).toInt())
            top?.invoke(bars.top)
            v.setPadding(bars.left, if (top != null) 0 else bars.top, bars.right, if (withBar) 0 else maxOf(bars.bottom, keyboard))
            WindowInsetsCompat.CONSUMED
        }
    }

    /** The system's bars take dark icons on a light page, light ones on a dark page. */
    fun look(root: View, window: Window, dark: Boolean) {
        WindowCompat.getInsetsController(window, root).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }
}
