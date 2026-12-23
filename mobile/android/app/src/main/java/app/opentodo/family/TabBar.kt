package app.opentodo.family

import android.content.res.ColorStateList
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.widget.ImageView
import android.widget.LinearLayout
import org.json.JSONObject

/**
 * The places of the home along the bottom of a phone (app-shells D7), as Android draws its own bars: the page says which
 * places there are, in its language and colours, and which is open; a tap opens one in the page.
 */
class TabBar(private val bar: LinearLayout, private val open: (String) -> Unit, private val add: () -> Unit) {
    /** What the page last said, parsed; no places means no bar. */
    data class State(
        val places: List<Pair<String, String>>,
        val current: String?,
        val colours: Map<String, Int>,
        val dark: Boolean?,
        val add: String? = null,
        /** Each of the page's hues: its ground and the ink on it, its full colour and the ink on that. */
        val hues: Map<String, Kit.Hue> = emptyMap(),
    )

    private val capsule = LinearLayout(bar.context).apply { orientation = LinearLayout.HORIZONTAL; setPadding(dp(4), dp(4), dp(4), dp(4)) }
    private val plus = ImageView(bar.context).apply {
        setImageResource(R.drawable.ic_add)
        scaleType = ImageView.ScaleType.CENTER
        isClickable = true
        isFocusable = true
        elevation = dp(4).toFloat()
        setOnClickListener { add() }
    }
    private var shown: List<Pair<String, String>> = emptyList()
    var state: State? = null
        private set

    /** The page has places for the bar. */
    val wanted get() = shown.isNotEmpty()

    init {
        // As OpenTodo's app: a capsule 12 dp in from the sides, 8 dp above the system's bar, + beside it on Today.
        bar.gravity = Gravity.BOTTOM
        bar.clipToPadding = false
        bar.addView(capsule, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        bar.addView(plus, LinearLayout.LayoutParams(dp(64), dp(64)).apply { marginStart = dp(8) })
        capsule.elevation = dp(6).toFloat()
        plus.visibility = View.GONE
    }

    fun show(json: String) {
        val state = parse(json) ?: return
        this.state = state
        if (state.places != shown) build(state.places)
        paint(state)
    }

    private fun build(places: List<Pair<String, String>>) {
        shown = places
        capsule.removeAllViews()
        bar.visibility = if (places.isEmpty()) View.GONE else View.VISIBLE
        for ((id, label) in places) {
            // As OpenTodo's bar: icons only, the label read out.
            val icon = ImageView(bar.context).apply {
                tag = id
                setImageResource(ICONS[id] ?: R.drawable.ic_place_today)
                scaleType = ImageView.ScaleType.CENTER
                isClickable = true
                isFocusable = true
                contentDescription = label
                tooltipText = label
                accessibilityDelegate = Tab
                setOnClickListener { open(id) }
            }
            capsule.addView(icon, LinearLayout.LayoutParams(0, dp(56), 1f).apply { marginEnd = dp(2) })
        }
    }

    private fun paint(state: State) {
        val colour = { name: String, fallback: Int -> state.colours[name] ?: bar.context.getColor(fallback) }
        val brand = colour("brand", R.color.brand)
        val soft = colour("soft", R.color.soft)
        val dark = state.dark == true
        bar.setBackgroundColor(colour("page", R.color.page))
        capsule.background = GradientDrawable().apply {
            cornerRadius = dp(40).toFloat()
            setColor(colour("bar", R.color.field))
            setStroke(dp(1), colour("line", R.color.line))
        }
        plus.background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(brand) }
        plus.imageTintList = ColorStateList.valueOf(android.graphics.Color.WHITE)
        plus.contentDescription = state.add
        plus.visibility = if (state.add != null) View.VISIBLE else View.GONE
        for (i in 0 until capsule.childCount) {
            val tab = capsule.getChildAt(i) as ImageView
            val on = tab.tag == state.current
            tab.isSelected = on
            tab.imageTintList = ColorStateList.valueOf(if (on) colour("link", R.color.brand) else soft)
            // The open place on a raised pill, as in OpenTodo.
            tab.background = if (on) GradientDrawable().apply {
                cornerRadius = dp(28).toFloat()
                setColor(colour(if (dark) "well" else "bar", R.color.field))
            } else null
            tab.elevation = if (on) dp(2).toFloat() else 0f
            tab.outlineProvider = android.view.ViewOutlineProvider.BACKGROUND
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
            "calendar" to R.drawable.ic_place_calendar,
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
                for (name in listOf("bar", "well", "ink", "soft", "line", "page", "brand", "link")) {
                    val value = c?.optString(name).orEmpty()
                    colourOf(value)?.let { put(name, it) }
                }
            }
            val h = o.optJSONObject("hues")
            val hues = buildMap {
                for (name in h?.keys()?.asSequence().orEmpty().take(30)) {
                    val pair = h!!.optJSONArray(name) ?: continue
                    val ground = colourOf(pair.optString(0))
                    val ink = colourOf(pair.optString(1))
                    val full = colourOf(pair.optString(2))
                    val onFull = colourOf(pair.optString(3))
                    if (ID.matches(name) && ground != null && ink != null) put(name, Kit.Hue(ground, ink, full ?: ink, onFull ?: ground))
                }
            }
            val add = o.optString("add").take(40).takeIf { o.has("add") && !o.isNull("add") && it.isNotBlank() }
            State(places, current, colours, if (o.has("dark")) o.optBoolean("dark") else null, add, hues)
        } catch (e: Exception) {
            null
        }

        /** `#rrggbb` as a colour; anything else is nothing. */
        fun colourOf(value: String): Int? = if (HEX.matches(value)) (0xFF000000 or value.substring(1).toLong(16)).toInt() else null

        /** The one that opens a place: only one of the bar's, as the page named it. */
        fun script(id: String) = "location.hash = ${JSONObject.quote("#/$id")}"
    }
}
