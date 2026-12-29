package app.opentodo.family

import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewOutlineProvider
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
    /** `mine`: large tiles in my full colour; `people`: a card for each person, which opens their rows. */
    data class Group(val name: String, val take: Boolean, val rows: List<Row>, val mine: Boolean = false, val people: Boolean = false)
    /** What else the day has, and whose it is. */
    data class Brief(val above: String, val text: String, val face: Kit.Face? = null)
    data class Done(val name: String, val face: Kit.Face?)
    data class Shown(
        val title: String,
        val lead: String,
        val home: String,
        val faces: List<Kit.Face>,
        val day: List<Brief>,
        val groups: List<Group>,
        val done: List<Done>,
        val notice: Triple<String, Boolean, Int>?,
        val words: Map<String, String>,
        val me: Kit.Face? = null,
        /** The windows lit, and whether it is evening; none when the home has a picture of its own. */
        val scene: Pair<Int, Boolean>? = null,
        val calm: String? = null,
    )

    private val context = root.context
    private val scroll = ScrollView(context).apply { isFillViewport = true }
    private val rows = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private val strip = Kit.Strip(context, scroll)
    private val snack: Kit.Snack
    private var colours: Map<String, Int> = emptyMap()
    private var hues: Map<String, Kit.Hue> = emptyMap()
    private var view: Shown? = null
    /** Whose rows are open among everyone else's; none chosen yet when `null`, and closed by hand when empty. */
    private var opened: String? = null

    /** How much room the clock takes, over the sky. */
    var top = 0
        set(value) {
            if (field == value) return
            field = value
            view?.let { draw(it) }
        }

    val showing get() = root.visibility == View.VISIBLE

    init {
        scroll.addView(rows)
        root.addView(scroll, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        root.addView(strip, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, 0))
        snack = Kit.Snack(root) { send(JSONObject().put("kind", "undo")) }
    }

    /** What the page sent: a view, or `''` for the page's own screen. */
    fun show(json: String, colours: Map<String, Int>, hues: Map<String, Kit.Hue>) {
        this.colours = colours
        this.hues = hues
        val next = if (json.isEmpty()) null else parse(json)
        view = next
        root.visibility = if (next == null) View.GONE else View.VISIBLE
        if (next == null) return
        draw(next)
        snack.say(next.notice, next.words["undo"])
    }

    /** The page's colours changed: drawn again in them, if shown. */
    fun recolour(colours: Map<String, Int>, hues: Map<String, Kit.Hue>) {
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
        val night = Color.luminance(page) < 0.5f
        val display = Kit.display(context)
        root.background = ColorDrawable(page)
        snack.colour(card, line, ink, link)

        val y = scroll.scrollY
        rows.removeAllViews()
        rows.setPadding(0, 0, 0, dp(32))

        // The home behind the title, its windows lit as chores get done; over it, the day and who is using the app.
        val scene = v.scene?.let { SceneView(context, it.first, it.second, night, page, brand) }
        rows.addView(Kit.title(context, v.title, v.lead, v.me, hues, ink, scene, SKY, top))
        strip.over(page, top, if (scene != null) dp(SKY) else 0)

        // What else the day has, a card each in the colour of whose it is; tapped, the page's Today with all of it.
        pairs(v.day.ifEmpty { listOf(Brief("", v.words["day"] ?: "")) }, top = 12) { b ->
            val hue = b.face?.let { hues[it.hue] }
            LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                minimumHeight = dp(68)
                setPadding(dp(if (hue != null) 10 else 18), dp(10), dp(12), dp(10))
                background = RippleDrawable(ColorStateList.valueOf(well), rounded(hue?.ground ?: card, 24, null), null)
                isClickable = true
                isFocusable = true
                contentDescription = listOf(b.above, b.text).filter { it.isNotEmpty() }.joinToString(", ")
                setOnClickListener { send(JSONObject().put("kind", "page")) }
                if (b.face != null && hue != null) addView(Kit.face(context, b.face, hues, null), LinearLayout.LayoutParams(dp(44), dp(44)).apply { marginEnd = dp(8) })
                addView(LinearLayout(context).apply {
                    orientation = LinearLayout.VERTICAL
                    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
                    if (b.above.isNotEmpty()) addView(text(b.above, 14f, hue?.ink ?: soft).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END })
                    addView(text(b.text, 16f, hue?.ink ?: ink, bold = true).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END })
                }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            }
        }

        if (v.groups.isEmpty() && v.calm == null) {
            rows.addView(text(v.words["empty"] ?: "", 17f, soft).apply {
                gravity = Gravity.CENTER
                setPadding(dp(20), dp(40), dp(20), dp(40))
            })
        }
        // Once all mine are done: a calm place to arrive at, in my colour.
        val me = v.me?.let { hues[it.hue] }
        if (v.calm != null && v.me != null && me != null) {
            rows.addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(20), dp(20), dp(20), dp(20))
                background = rounded(me.full, 32, null)
                addView(Kit.face(context, v.me.copy(mood = v.me.mood?.let { "happy" }), hues, null, onFull = true), LinearLayout.LayoutParams(dp(112), dp(112)).apply { marginEnd = dp(20) })
                addView(text(v.calm, 28f, me.onFull).apply {
                    typeface = display
                    ViewCompat.setAccessibilityHeading(this, true)
                }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { setMargins(dp(16), dp(16), dp(16), dp(4)) })
        }

        val box = { build: LinearLayout.() -> Unit ->
            rows.addView(LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                background = rounded(card, 24, null)
                elevation = dp(1).toFloat()
                outlineProvider = ViewOutlineProvider.BACKGROUND
                clipToOutline = true
                build()
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { setMargins(dp(16), dp(2), dp(16), dp(8)) })
        }
        val separator = { into: LinearLayout -> into.addView(View(context).apply { setBackgroundColor(line) }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 1).apply { marginStart = dp(76) }) }
        for (group in v.groups) {
            if (group.mine && me != null) {
                rows.addView(header(group.name, ink, display, 24f))
                pairs(group.rows) { tile(it, me, brand) }
                continue
            }
            rows.addView(header(group.name, ink, display, 20f))
            var shown = group.rows
            if (group.people) {
                // Everyone else at a glance: a card for each, and the rows of the one that is open. With only one of them
                // there is nothing to choose, so theirs are open until they are closed.
                val people = group.rows.groupBy { it.face }
                val open = opened ?: people.keys.singleOrNull()?.name
                pairs(people.entries.toList()) { (face, theirs) ->
                    person(face, theirs, face?.name == open, ink, card) {
                        opened = if (face?.name == open) "" else face?.name
                        draw(v)
                    }
                }
                shown = people.entries.firstOrNull { it.key?.name == open }?.value ?: continue
            }
            box {
                shown.forEachIndexed { n, r ->
                    if (n > 0) separator(this)
                    addView(row(r, group.take, v.words["take"] ?: "", ink, soft, well, card))
                }
            }
        }
        if (v.done.isNotEmpty()) {
            rows.addView(header(v.words["done"] ?: "", ink, display, 20f))
            box {
                v.done.forEachIndexed { n, d ->
                    if (n > 0) separator(this)
                    addView(LinearLayout(context).apply {
                        orientation = LinearLayout.HORIZONTAL
                        gravity = Gravity.CENTER_VERTICAL
                        minimumHeight = dp(52)
                        setPadding(dp(16), dp(6), dp(16), dp(6))
                        addView(ring(true, soft, card), LinearLayout.LayoutParams(dp(24), dp(24)).apply { setMargins(dp(12), 0, dp(24), 0) })
                        addView(text(d.name, 15f, soft).apply { paintFlags = paintFlags or Paint.STRIKE_THRU_TEXT_FLAG }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
                        d.face?.let { addView(Kit.face(context, it, hues, null), LinearLayout.LayoutParams(dp(32), dp(32))) }
                        contentDescription = listOfNotNull(d.name, d.face?.name).joinToString(", ")
                    })
                }
            }
        }
        scroll.post { scroll.scrollTo(0, y) }
    }

    /** Two in a row, of the same height; one left over has the row to itself. */
    private fun <T> pairs(all: List<T>, top: Int = 0, view: (T) -> View) {
        all.chunked(2).forEachIndexed { n, pair ->
            rows.addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                pair.forEachIndexed { i, one ->
                    addView(view(one), LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f).apply { if (i > 0) marginStart = dp(10) })
                }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { setMargins(dp(16), dp(if (n == 0) top else 0), dp(16), dp(10)) })
        }
    }

    /** A person with something to do: up to three drawings of it, and no number. */
    private fun person(face: Kit.Face?, theirs: List<Row>, open: Boolean, ink: Int, card: Int, toggle: () -> Unit) = LinearLayout(context).apply {
        val hue = face?.let { hues[it.hue] }
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        minimumHeight = dp(76)
        setPadding(dp(10), dp(10), dp(12), dp(10))
        background = rounded(hue?.ground ?: card, 24, null).apply { if (open) setStroke(dp(2), hue?.ink ?: ink) }
        isClickable = true
        isFocusable = true
        contentDescription = (listOfNotNull(face?.name) + theirs.map { it.name }).joinToString(", ")
        isSelected = open
        setOnClickListener { toggle() }
        face?.let { addView(Kit.face(context, it, hues, null), LinearLayout.LayoutParams(dp(52), dp(52)).apply { marginEnd = dp(10) }) }
        addView(LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
            addView(text(face?.name ?: "", 16f, hue?.ink ?: ink, bold = true).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END })
            addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                theirs.take(3).forEach { addView(DrawingView(context, listOf("chore-${picture(it)}")), LinearLayout.LayoutParams(dp(28), dp(28)).apply { marginEnd = dp(2) }) }
            })
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    }

    /** One of mine, in my full colour: the upper half, with the drawing, ticks it; the name opens it. */
    private fun tile(r: Row, me: Kit.Hue, brand: Int): View {
        val check = ImageView(context).apply {
            setImageResource(R.drawable.ic_check)
            // An empty circle: still to do.
            imageTintList = ColorStateList.valueOf(Color.TRANSPARENT)
            background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(0x73FFFFFF); setStroke(dp(5) / 2, me.onFull) }
            scaleType = ImageView.ScaleType.CENTER_INSIDE
            setPadding(dp(8), dp(8), dp(8), dp(8))
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = rounded(me.full, 28, null)
            addView(FrameLayout(context).apply {
                setPadding(dp(14), dp(14), dp(14), dp(4))
                isClickable = true
                isFocusable = true
                contentDescription = r.name
                accessibilityDelegate = Check
                background = RippleDrawable(ColorStateList.valueOf(0x33FFFFFF), null, rounded(Color.WHITE, 28, null))
                setOnClickListener {
                    if (!it.isEnabled) return@setOnClickListener
                    it.isEnabled = false
                    // The check fills at once; the page ticks it and sends the day again.
                    (check.background as GradientDrawable).apply { setColor(brand); setStroke(0, brand) }
                    check.imageTintList = ColorStateList.valueOf(Color.WHITE)
                    check.animate().scaleX(1.2f).scaleY(1.2f).setDuration(120).withEndAction { check.animate().scaleX(1f).scaleY(1f).setDuration(120) }
                    buzz(it)
                    send(JSONObject().put("kind", "tick").put("id", r.id).put("on", true))
                }
                addView(FrameLayout(context).apply {
                    background = rounded(0x73FFFFFF, 24, null)
                    addView(DrawingView(context, listOf("chore-${picture(r)}")), FrameLayout.LayoutParams(dp(64), dp(64), Gravity.CENTER))
                }, FrameLayout.LayoutParams(dp(80), dp(80)))
                addView(check, FrameLayout.LayoutParams(dp(38), dp(38), Gravity.END or Gravity.TOP))
            })
            addView(LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.BOTTOM
                minimumHeight = dp(72)
                setPadding(dp(16), dp(4), dp(16), dp(14))
                isClickable = true
                isFocusable = true
                contentDescription = listOfNotNull(r.name, r.below).joinToString(", ")
                setOnClickListener { send(JSONObject().put("kind", "chore").put("id", r.id)) }
                addView(text(r.name, 18f, me.onFull).apply {
                    typeface = Kit.display(context)
                    hyphenationFrequency = android.text.Layout.HYPHENATION_FREQUENCY_NORMAL
                    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
                })
                r.below?.let { addView(text(it, 14f, me.onFull, medium = true).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }) }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        }
    }

    /** The drawing of a chore: the one the page named, or a list with two ticks. */
    private fun picture(r: Row) = r.picture?.first?.takeIf { Drawings.get(context, "chore-$it") != null } ?: "note"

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

    private fun row(r: Row, takes: Boolean, take: String, ink: Int, soft: Int, well: Int, card: Int): View {
        val line = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(68)
            setPadding(dp(12), 0, dp(8), 0)
        }
        // The chore's drawing on the pale colour of whose it is.
        val hue = r.picture?.let { hues[it.second] }
        line.addView(FrameLayout(context).apply {
            background = rounded(hue?.ground ?: well, 16, null)
            addView(DrawingView(context, listOf("chore-${picture(r)}")), FrameLayout.LayoutParams(dp(38), dp(38), Gravity.CENTER))
        }, LinearLayout.LayoutParams(dp(48), dp(48)).apply { marginEnd = dp(14) })
        line.addView(LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(10), dp(8), dp(10))
            isClickable = true
            isFocusable = true
            contentDescription = listOfNotNull(r.name, r.below, r.face?.name).joinToString(", ")
            setOnClickListener { send(JSONObject().put("kind", "chore").put("id", r.id)) }
            addView(text(r.name, 16f, ink).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO })
            r.below?.let { addView(text(it, 13.5f, soft).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }) }
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        r.face?.let { line.addView(Kit.face(context, it, hues, null), LinearLayout.LayoutParams(dp(32), dp(32)).apply { marginEnd = dp(4) }) }
        if (takes) {
            line.addView(text(take, 15f, ink, medium = true).apply {
                gravity = Gravity.CENTER
                minHeight = dp(44)
                setPadding(dp(16), 0, dp(16), 0)
                background = RippleDrawable(ColorStateList.valueOf(0x22000000), rounded(colour("tint", R.color.tint), 22, null), null)
                isClickable = true
                isFocusable = true
                contentDescription = "$take: ${r.name}"
                setOnClickListener { send(JSONObject().put("kind", "take").put("id", r.id)) }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(4) })
        } else if (r.tick) {
            // OpenTodo's check, ticked by the page; a chore of the next days has none.
            line.addView(FrameLayout(context).apply {
                isClickable = true
                isFocusable = true
                contentDescription = r.name
                accessibilityDelegate = Check
                background = RippleDrawable(ColorStateList.valueOf(well), null, ColorDrawable(Color.WHITE))
                setOnClickListener {
                    buzz(it)
                    send(JSONObject().put("kind", "tick").put("id", r.id).put("on", true))
                }
                addView(ring(false, soft, card), FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER))
            }, LinearLayout.LayoutParams(dp(48), dp(56)))
        }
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

    private fun header(label: String, ink: Int, display: Typeface, size: Float) = text(label, size, ink).apply {
        typeface = display
        minHeight = dp(44)
        gravity = Gravity.CENTER_VERTICAL
        setPadding(dp(20), dp(18), dp(20), dp(6))
        ViewCompat.setAccessibilityHeading(this, true)
    }

    private fun buzz(view: View) = view.performHapticFeedback(
        if (android.os.Build.VERSION.SDK_INT >= 30) android.view.HapticFeedbackConstants.CONFIRM else android.view.HapticFeedbackConstants.VIRTUAL_KEY,
    )

    private fun text(value: String, size: Float, colour: Int, bold: Boolean = false, medium: Boolean = false) = TextView(context).apply {
        text = value
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        setTextColor(colour)
        if (bold) typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        else if (medium) typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }

    private fun rounded(fill: Int, radius: Int, stroke: Int?) = Kit.rounded(context, fill, radius, stroke)

    private fun dp(value: Int) = Kit.dp(context, value)

    companion object {
        /** The sky of Today below the clock, as the page's. */
        private const val SKY = 172
        private val WORD = Regex("^[a-z]{1,20}$")
        private val PICTURE = Regex("^[a-z0-9]{1,20}(-[a-z0-9]{1,20}){0,2}$")

        private fun face(o: JSONObject?) = Kit.faceOf(o)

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
                day = list(o.optJSONArray("day"), 4).map { b ->
                    val above = b.optJSONArray("above")
                    val words = (0 until minOf(above?.length() ?: 0, 4)).mapNotNull { above!!.optString(it).takeIf { w -> !above.isNull(it) && w.isNotBlank() } }
                    Brief(words.joinToString(" · ").take(80), b.optString("text").take(120), face(b.optJSONObject("face")))
                }.filter { it.text.isNotBlank() },
                groups = list(o.optJSONArray("groups"), 10).map { g ->
                    Group(g.optString("name").take(60), g.optBoolean("take"), mine = g.optBoolean("mine"), people = g.optBoolean("people"), rows = list(g.optJSONArray("rows"), 300).mapNotNull { r ->
                        val id = r.optString("id").take(200)
                        val name = r.optString("name").take(200)
                        val p = r.optJSONObject("picture")
                        val picture = p?.let { it.optString("key") to it.optString("hue") }?.takeIf { (key, hue) -> PICTURE.matches(key) && WORD.matches(hue) }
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
                me = face(o.optJSONObject("me")),
                scene = o.optJSONObject("scene")?.let { it.optInt("lit").coerceIn(0, 8) to it.optBoolean("evening") },
                calm = o.optString("calm").take(80).ifBlank { null },
            )
        } catch (e: Exception) {
            null
        }
    }
}
