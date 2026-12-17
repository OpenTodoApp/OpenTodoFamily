package app.opentodo.family

import android.content.res.ColorStateList
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject

/**
 * The places of the home along the bottom of a phone (app-shells D7), as Android draws its own bars: the page says which
 * places there are, in its language and colours, and which is open; a tap opens one in the page.
 */
class TabBar(private val bar: LinearLayout, private val open: (String) -> Unit) {
    /** What the page last said, parsed; no places means no bar. */
    data class State(val places: List<Pair<String, String>>, val current: String?, val colours: Map<String, Int>, val dark: Boolean?)

    private var shown: List<Pair<String, String>> = emptyList()
    var state: State? = null
        private set

    /** The page has places for the bar. */
    val wanted get() = shown.isNotEmpty()

    fun show(json: String) {
        val state = parse(json) ?: return
        this.state = state
        if (state.places != shown) build(state.places)
        paint(state)
    }

    private fun build(places: List<Pair<String, String>>) {
        shown = places
        bar.removeAllViews()
        bar.visibility = if (places.isEmpty()) View.GONE else View.VISIBLE
        for ((id, label) in places) {
            val icon = ImageView(bar.context).apply {
                setImageResource(ICONS[id] ?: R.drawable.ic_place_today)
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
                scaleType = ImageView.ScaleType.CENTER
            }
            val text = TextView(bar.context).apply {
                this.text = label
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
                gravity = Gravity.CENTER
                maxLines = 1
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            }
            val tab = LinearLayout(bar.context).apply {
                tag = id
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                isClickable = true
                isFocusable = true
                contentDescription = label
                accessibilityDelegate = Tab
                setOnClickListener { open(id) }
                addView(icon, LinearLayout.LayoutParams(dp(56), dp(32)))
                addView(text, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(4) })
            }
            bar.addView(tab, LinearLayout.LayoutParams(0, dp(80), 1f))
        }
    }

    private fun paint(state: State) {
        val colour = { name: String, fallback: Int -> state.colours[name] ?: bar.context.getColor(fallback) }
        val ink = colour("ink", R.color.ink)
        val soft = colour("soft", R.color.soft)
        val well = colour("well", R.color.well)
        bar.setBackgroundColor(colour("bar", R.color.field))
        for (i in 0 until bar.childCount) {
            val tab = bar.getChildAt(i) as LinearLayout
            val on = tab.tag == state.current
            tab.isSelected = on
            val icon = tab.getChildAt(0) as ImageView
            val text = tab.getChildAt(1) as TextView
            icon.imageTintList = ColorStateList.valueOf(if (on) ink else soft)
            icon.background = if (on) GradientDrawable().apply { cornerRadius = dp(16).toFloat(); setColor(well) } else null
            text.setTextColor(if (on) ink else soft)
            text.paint.isFakeBoldText = on
            text.invalidate()
        }
    }

    private fun dp(value: Int) = (value * bar.resources.displayMetrics.density).toInt()

    /** Read as a tab, selected or not, as the system's own bars are. */
    private object Tab : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: android.view.accessibility.AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.className = "android.widget.TabWidget"
            info.isSelected = host.isSelected
        }
    }

    companion object {
        val ICONS = mapOf(
            "today" to R.drawable.ic_place_today,
            "lists" to R.drawable.ic_place_lists,
            "cleaning" to R.drawable.ic_place_cleaning,
            "meals" to R.drawable.ic_place_meals,
            "home" to R.drawable.ic_place_home,
        )
        private val ID = Regex("^[a-z]{1,20}$")
        private val HEX = Regex("^#[0-9a-fA-F]{6}$")

        /** The page's word, checked: places it names with a short id and label, colours as `#rrggbb`. */
        fun parse(json: String): State? = try {
            val o = JSONObject(json)
            val list = o.getJSONArray("places")
            val places = (0 until minOf(list.length(), 7)).mapNotNull { i ->
                val p = list.getJSONObject(i)
                val id = p.getString("id")
                val label = p.getString("label").take(40)
                if (ID.matches(id) && label.isNotBlank()) id to label else null
            }
            val current = o.optString("current").takeIf { o.has("current") && !o.isNull("current") && ID.matches(it) }
            val c = o.optJSONObject("colours")
            val colours = buildMap {
                for (name in listOf("bar", "well", "ink", "soft", "line", "page", "brand")) {
                    val value = c?.optString(name).orEmpty()
                    if (HEX.matches(value)) put(name, (0xFF000000 or value.substring(1).toLong(16)).toInt())
                }
            }
            State(places, current, colours, if (o.has("dark")) o.optBoolean("dark") else null)
        } catch (e: Exception) {
            null
        }

        /** The one that opens a place: only one of the bar's, as the page named it. */
        fun script(id: String) = "location.hash = ${JSONObject.quote("#/$id")}"
    }
}
