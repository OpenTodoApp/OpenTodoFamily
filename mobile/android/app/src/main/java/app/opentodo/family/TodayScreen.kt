package app.opentodo.family

import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewOutlineProvider
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat
import org.json.JSONArray
import org.json.JSONObject

/**
 * Today, drawn by the app on a phone (OpenSpec change native-today): the chores of the day in OpenTodo's shape and
 * Family's character. The page is the engine: it sends what to show, in words, and this sends back what the person did.
 * No chore semantics here.
 */
class TodayScreen(private val root: FrameLayout, private val send: (JSONObject) -> Unit) {
    data class Row(val id: String, val name: String, val below: String?, val picture: Pair<String, String>?, val face: Kit.Face?, val tick: Boolean)
    data class Group(val name: String, val take: Boolean, val rows: List<Row>)
    data class Done(val name: String, val face: Kit.Face?)
    data class Shown(
        val title: String,
        val lead: String,
        val home: String,
        val faces: List<Kit.Face>,
        val day: List<Pair<String, String>>,
        val groups: List<Group>,
        val done: List<Done>,
        val notice: Triple<String, Boolean, Int>?,
        val words: Map<String, String>,
    )

    private val context = root.context
    private val main = Handler(Looper.getMainLooper())
    private val scroll = ScrollView(context).apply { isFillViewport = true }
    private val rows = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private val snack = LinearLayout(context)
    private val snackText = TextView(context)
    private val snackUndo = Button(context, null, android.R.attr.borderlessButtonStyle)
    private var colours: Map<String, Int> = emptyMap()
    private var hues: Map<String, Pair<Int, Int>> = emptyMap()
    private var lastNotice = 0
    private var view: Shown? = null

    val showing get() = root.visibility == View.VISIBLE

    init {
        scroll.addView(rows)
        root.addView(scroll, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        snack.apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14), dp(2), dp(4), dp(2))
            visibility = View.GONE
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
            addView(snackText, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            addView(snackUndo, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(44)))
        }
        snackText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
        snackUndo.isAllCaps = false
        snackUndo.typeface = Typeface.DEFAULT_BOLD
        snackUndo.setOnClickListener {
            send(JSONObject().put("kind", "undo"))
            snack.visibility = View.GONE
        }
        root.addView(snack, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM).apply {
            setMargins(dp(16), 0, dp(16), dp(16))
        })
    }

    /** What the page sent: a view, or `''` for the page's own screen. */
    fun show(json: String, colours: Map<String, Int>, hues: Map<String, Pair<Int, Int>>) {
        this.colours = colours
        this.hues = hues
        val next = if (json.isEmpty()) null else parse(json)
        view = next
        root.visibility = if (next == null) View.GONE else View.VISIBLE
        if (next == null) return
        draw(next)
        val notice = next.notice
        if (notice != null && notice.third != lastNotice) {
            lastNotice = notice.third
            snackText.text = notice.first
            snackUndo.text = next.words["undo"]
            snackUndo.visibility = if (notice.second) View.VISIBLE else View.GONE
            snack.visibility = View.VISIBLE
            main.removeCallbacksAndMessages(null)
            main.postDelayed({ snack.visibility = View.GONE }, 7_000)
        }
    }

    /** The page's colours changed: drawn again in them, if shown. */
    fun recolour(colours: Map<String, Int>, hues: Map<String, Pair<Int, Int>>) {
        if (colours == this.colours && hues == this.hues) return
        this.colours = colours
        this.hues = hues
        view?.let { draw(it) }
    }

    private fun colour(name: String, fallback: Int) = colours[name] ?: context.getColor(fallback)

    private fun draw(v: Shown) {
        val page = colour("page", R.color.page)
        val card = colour("bar", R.color.field)
        val ink = colour("ink", R.color.ink)
        val soft = colour("soft", R.color.soft)
        val line = colour("line", R.color.line)
        val well = colour("well", R.color.well)
        val brand = colour("brand", R.color.brand)
        val link = colour("link", R.color.brand)
        root.background = Kit.Glow(page, brand, hues["orange"]?.second ?: brand, dp(352))
        snack.background = rounded(card, 8, line)
        snack.elevation = dp(4).toFloat()
        snackText.setTextColor(ink)
        snackUndo.setTextColor(link)

        val y = scroll.scrollY
        rows.removeAllViews()
        rows.setPadding(0, dp(8), 0, dp(32))
        rows.addView(LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(20), dp(8), dp(20), dp(8))
            addView(ImageView(context).apply {
                setImageResource(R.drawable.ic_logo)
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            }, LinearLayout.LayoutParams(dp(22), dp(22)).apply { marginEnd = dp(8) })
            addView(text(v.home, 14f, ink, bold = true).apply { maxLines = 1 }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            addView(Kit.faces(context, v.faces, hues, page, well, ink))
        })
        rows.addView(text(v.title, 28f, ink, bold = true).apply {
            setPadding(dp(20), dp(4), dp(20), 0)
            letterSpacing = -0.025f
            ViewCompat.setAccessibilityHeading(this, true)
        })
        rows.addView(text(v.lead, 15f, soft).apply { setPadding(dp(20), dp(2), dp(20), dp(12)) })

        // What else the day has, in one card; tapped, the page's Today with all of it.
        rows.addView(LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(20), dp(14), dp(14), dp(14))
            minimumHeight = dp(56)
            background = RippleDrawable(ColorStateList.valueOf(well), rounded(card, 16, null), null)
            elevation = dp(1).toFloat()
            outlineProvider = ViewOutlineProvider.BACKGROUND
            isClickable = true
            isFocusable = true
            setOnClickListener { send(JSONObject().put("kind", "page")) }
            if (v.day.isEmpty()) addView(text(v.words["day"] ?: "", 16f, ink), LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            v.day.forEachIndexed { n, (above, words) ->
                if (n > 0) addView(View(context).apply { setBackgroundColor(line) }, LinearLayout.LayoutParams(dp(1), LinearLayout.LayoutParams.MATCH_PARENT).apply { setMargins(dp(12), 0, dp(12), 0) })
                addView(LinearLayout(context).apply {
                    orientation = LinearLayout.VERTICAL
                    addView(text(above, 12.5f, link, bold = true).apply { maxLines = 1 })
                    addView(text(words, 16f, ink, bold = true).apply { maxLines = 2 })
                }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            }
            addView(ImageView(context).apply {
                setImageResource(R.drawable.ic_chevron)
                imageTintList = ColorStateList.valueOf(soft)
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            }, LinearLayout.LayoutParams(dp(20), dp(20)))
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { setMargins(dp(16), 0, dp(16), dp(8)) })

        if (v.groups.isEmpty()) {
            rows.addView(text(v.words["empty"] ?: "", 17f, soft).apply {
                gravity = Gravity.CENTER
                setPadding(dp(20), dp(40), dp(20), dp(40))
            })
        }
        val box = { build: LinearLayout.() -> Unit ->
            rows.addView(LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                background = rounded(card, 16, null)
                elevation = dp(1).toFloat()
                outlineProvider = ViewOutlineProvider.BACKGROUND
                clipToOutline = true
                build()
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { setMargins(dp(16), dp(2), dp(16), dp(8)) })
        }
        val separator = { into: LinearLayout -> into.addView(View(context).apply { setBackgroundColor(line) }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 1).apply { marginStart = dp(60) }) }
        for (group in v.groups) {
            rows.addView(header(group.name, group.rows.size, ink, soft, well))
            box {
                group.rows.forEachIndexed { n, r ->
                    if (n > 0) separator(this)
                    addView(row(r, group.take, v.words["take"] ?: "", ink, soft, well, card, page, link))
                }
            }
        }
        if (v.done.isNotEmpty()) {
            rows.addView(header(v.words["done"] ?: "", v.done.size, ink, soft, well))
            box {
                v.done.forEachIndexed { n, d ->
                    if (n > 0) separator(this)
                    addView(LinearLayout(context).apply {
                        orientation = LinearLayout.HORIZONTAL
                        gravity = Gravity.CENTER_VERTICAL
                        minimumHeight = dp(48)
                        setPadding(dp(12), dp(6), dp(14), dp(6))
                        addView(ring(true, soft, card), LinearLayout.LayoutParams(dp(24), dp(24)).apply { marginEnd = dp(24) })
                        addView(text(d.name, 15f, soft).apply { paintFlags = paintFlags or Paint.STRIKE_THRU_TEXT_FLAG }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
                        d.face?.let { addView(Kit.face(context, it, hues, card, well, ink, 26), LinearLayout.LayoutParams(dp(26), dp(26))) }
                        contentDescription = listOfNotNull(d.name, d.face?.name).joinToString(", ")
                    })
                }
            }
        }
        scroll.post { scroll.scrollTo(0, y) }
    }

    private fun ring(done: Boolean, soft: Int, card: Int) = ImageView(context).apply {
        background = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(if (done) soft else 0)
            setStroke(dp(2), soft)
        }
        if (done) setImageResource(R.drawable.ic_check)
        imageTintList = ColorStateList.valueOf(card)
        scaleType = ImageView.ScaleType.CENTER_INSIDE
        setPadding(dp(4), dp(4), dp(4), dp(4))
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    }

    private fun row(r: Row, takes: Boolean, take: String, ink: Int, soft: Int, well: Int, card: Int, page: Int, link: Int): View {
        val line = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(60)
            setPadding(0, 0, dp(12), 0)
        }
        // OpenTodo's check, ticked by the page; a chore of the next days has none.
        if (r.tick) {
            line.addView(FrameLayout(context).apply {
                isClickable = true
                isFocusable = true
                contentDescription = r.name
                accessibilityDelegate = Check
                background = RippleDrawable(ColorStateList.valueOf(well), null, ColorDrawable(Color.WHITE))
                setOnClickListener { send(JSONObject().put("kind", "tick").put("id", r.id).put("on", true)) }
                addView(ring(false, soft, card), FrameLayout.LayoutParams(dp(24), dp(24), Gravity.CENTER))
            }, LinearLayout.LayoutParams(dp(48), dp(60)))
        } else line.addView(View(context), LinearLayout.LayoutParams(dp(20), 1))
        line.addView(LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(8), dp(8), dp(8))
            isClickable = true
            isFocusable = true
            contentDescription = listOfNotNull(r.name, r.below, r.face?.name).joinToString(", ")
            setOnClickListener { send(JSONObject().put("kind", "chore").put("id", r.id)) }
            addView(text(r.name, 16f, ink).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO })
            r.below?.let { addView(text(it, 13f, soft).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }) }
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        if (takes) {
            line.addView(text(take, 13.5f, link, bold = true).apply {
                gravity = Gravity.CENTER
                minHeight = dp(36)
                setPadding(dp(12), 0, dp(12), 0)
                background = rounded(hues["green"]?.first ?: well, 18, null)
                isClickable = true
                isFocusable = true
                contentDescription = "$take: ${r.name}"
                setOnClickListener { send(JSONObject().put("kind", "take").put("id", r.id)) }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(8) })
        }
        r.face?.let { line.addView(Kit.face(context, it, hues, card, well, ink, 26), LinearLayout.LayoutParams(dp(26), dp(26)).apply { marginEnd = dp(8) }) }
        // Family's chore picture, in the colour of whose it is.
        val icon = r.picture?.let { PICTURES[it.first] }
        val hue = r.picture?.let { hues[it.second] }
        if (icon != null && hue != null) line.addView(ImageView(context).apply {
            setImageResource(icon)
            imageTintList = ColorStateList.valueOf(hue.second)
            background = rounded(hue.first, 11, null)
            setPadding(dp(9), dp(9), dp(9), dp(9))
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }, LinearLayout.LayoutParams(dp(36), dp(36)))
        return line
    }

    /** Read as a checkbox that ticks the chore. */
    private object Check : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: android.view.accessibility.AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.className = "android.widget.CheckBox"
            info.isCheckable = true
            info.isChecked = false
        }
    }

    private fun header(label: String, count: Int, ink: Int, soft: Int, well: Int) = LinearLayout(context).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        minimumHeight = dp(44)
        setPadding(dp(24), dp(10), dp(20), dp(2))
        addView(text(label, 14f, ink, bold = true).apply { ViewCompat.setAccessibilityHeading(this, true) })
        addView(text(count.toString(), 12f, soft).apply {
            gravity = Gravity.CENTER
            minWidth = dp(20)
            setPadding(dp(7), 0, dp(7), 0)
            background = rounded(well, 10, null)
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(20)).apply { marginStart = dp(8) })
    }

    private fun text(value: String, size: Float, colour: Int, bold: Boolean = false) = TextView(context).apply {
        text = value
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        setTextColor(colour)
        if (bold) typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }

    private fun rounded(fill: Int, radius: Int, stroke: Int?) = GradientDrawable().apply {
        cornerRadius = dp(radius).toFloat()
        setColor(fill)
        stroke?.let { setStroke(dp(1), it) }
    }

    private fun dp(value: Int) = Kit.dp(context, value)

    companion object {
        /** The chore pictures, by the names the page gives them. */
        val PICTURES = mapOf(
            "utensils" to R.drawable.ic_chore_utensils,
            "utensils-crossed" to R.drawable.ic_chore_utensils_crossed,
            "washing-machine" to R.drawable.ic_chore_washing_machine,
            "shirt" to R.drawable.ic_chore_shirt,
            "trash-2" to R.drawable.ic_chore_trash_2,
            "sprout" to R.drawable.ic_chore_sprout,
            "flower-2" to R.drawable.ic_chore_flower_2,
            "paw-print" to R.drawable.ic_chore_paw_print,
            "bed-double" to R.drawable.ic_chore_bed_double,
            "toy-brick" to R.drawable.ic_chore_toy_brick,
            "backpack" to R.drawable.ic_chore_backpack,
            "book-open" to R.drawable.ic_chore_book_open,
            "bath" to R.drawable.ic_chore_bath,
            "brush-cleaning" to R.drawable.ic_chore_brush_cleaning,
            "chef-hat" to R.drawable.ic_chore_chef_hat,
            "refrigerator" to R.drawable.ic_chore_refrigerator,
            "shopping-cart" to R.drawable.ic_chore_shopping_cart,
            "car" to R.drawable.ic_chore_car,
            "package" to R.drawable.ic_chore_package,
        )
        private val WORD = Regex("^[a-z]{1,20}$")

        private fun face(o: JSONObject?): Kit.Face? {
            val letter = o?.optString("letter")?.take(2).orEmpty()
            return if (o == null || letter.isBlank()) null else Kit.Face(o.optString("name").take(60), letter, o.optString("hue").take(20))
        }

        /** The page's view, checked and cut to size; `null` when it is not one. */
        fun parse(json: String): Shown? = try {
            val o = JSONObject(json)
            fun list(a: JSONArray?, most: Int) = (0 until minOf(a?.length() ?: 0, most)).map { a!!.getJSONObject(it) }
            val words = o.optJSONObject("words")
            val notice = o.optJSONObject("notice")
            Shown(
                title = o.getString("title").take(60),
                lead = o.optString("lead").take(80),
                home = o.optString("home").take(60),
                faces = list(o.optJSONArray("faces"), 6).mapNotNull { face(it) },
                day = list(o.optJSONArray("day"), 3).map { b ->
                    val above = b.optJSONArray("above")
                    val words = (0 until minOf(above?.length() ?: 0, 4)).mapNotNull { above!!.optString(it).takeIf { w -> !above.isNull(it) && w.isNotBlank() } }
                    words.joinToString(" · ").take(80) to b.optString("text").take(120)
                }.filter { it.second.isNotBlank() },
                groups = list(o.optJSONArray("groups"), 10).map { g ->
                    Group(g.optString("name").take(60), g.optBoolean("take"), list(g.optJSONArray("rows"), 300).mapNotNull { r ->
                        val id = r.optString("id").take(200)
                        val name = r.optString("name").take(200)
                        val p = r.optJSONObject("picture")
                        val picture = p?.let { it.optString("key") to it.optString("hue") }?.takeIf { (key, hue) -> key in PICTURES && WORD.matches(hue) }
                        if (id.isEmpty() || name.isBlank()) null
                        else Row(id, name, r.optString("below").take(120).ifBlank { null }, picture, face(r.optJSONObject("face")), r.optBoolean("tick"))
                    })
                }.filter { it.rows.isNotEmpty() },
                done = list(o.optJSONArray("done"), 100).mapNotNull { d ->
                    val name = d.optString("name").take(200)
                    if (name.isBlank()) null else Done(name, face(d.optJSONObject("face")))
                },
                notice = notice?.let { Triple(it.optString("text").take(200), it.optBoolean("undo"), it.optInt("n")) },
                words = buildMap {
                    for (key in listOf("take", "done", "empty", "undo", "day")) put(key, words?.optString(key)?.take(60) ?: "")
                },
            )
        } catch (e: Exception) {
            null
        }
    }
}
