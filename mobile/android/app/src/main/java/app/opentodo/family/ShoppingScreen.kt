package app.opentodo.family

import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat
import org.json.JSONArray
import org.json.JSONObject

/**
 * Shopping, drawn by the app on a phone (OpenSpec changes native-shopping and native-house-of-rooms): a tile for each
 * thing in the colour of its aisle, the cart and the field at the thumb.
 * The page is the engine: it sends what to show, in words, and this sends back what the person did, as an intent. No
 * list semantics here.
 */
class ShoppingScreen(private val root: FrameLayout, private val send: (JSONObject) -> Unit) {
    /** `face`: who gets it, and `whose` the same in words; `claim`: what holding it does, nothing without (OpenSpec change i-get-it). */
    data class Item(
        val id: String,
        val name: String,
        val detail: String?,
        val drawing: String? = null,
        val face: Kit.Face? = null,
        val whose: String? = null,
        val claim: String? = null,
    )
    /** `hue`: the name of the colour of its tiles. */
    data class Section(val name: String?, val items: List<Item>, val hue: String = "slate")
    data class Shown(
        val title: String,
        val left: String,
        val home: String,
        val faces: List<Kit.Face>,
        val sections: List<Section>,
        val ticked: List<Item>,
        val lists: List<Pair<String, String>>,
        val notice: Triple<String, Boolean, Int>?,
        val words: Map<String, String>,
        val me: Kit.Face? = null,
        /** Whether the sky is the evening's; none when the home has a picture of its own. */
        val evening: Boolean? = null,
    )

    private val context = root.context
    private val column = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private val scroll = ScrollView(context).apply { isFillViewport = true }
    private val rows = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private val field = EditText(context)
    private val cart = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private val strip = Kit.Strip(context, scroll)
    private val snack: Kit.Snack
    private var colours: Map<String, Int> = emptyMap()
    private var hues: Map<String, Kit.Hue> = emptyMap()
    private var view: Shown? = null
    /** All that is in the cart is shown, not only the last few. */
    private var wide = false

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
        val list = FrameLayout(context).apply {
            addView(scroll, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
            addView(strip, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, 0))
        }
        snack = Kit.Snack(list) { send(JSONObject().put("kind", "undo")) }
        column.addView(list, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        column.addView(cart, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { setMargins(dp(16), dp(8), dp(16), 0) })
        field.apply {
            setSingleLine()
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            imeOptions = EditorInfo.IME_ACTION_SEND
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            setPadding(dp(22), 0, dp(22), 0)
            setOnEditorActionListener { _, action, _ ->
                if (action != EditorInfo.IME_ACTION_SEND && action != EditorInfo.IME_ACTION_DONE) return@setOnEditorActionListener false
                val line = text.toString().trim()
                if (line.isNotEmpty()) {
                    send(JSONObject().put("kind", "add").put("line", line))
                    setText("")
                }
                true
            }
        }
        val bottom = FrameLayout(context).apply { setPadding(dp(16), dp(10), dp(16), dp(10)) }
        bottom.addView(field, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, dp(52)))
        column.addView(bottom)
        root.addView(column, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
    }

    /** What the page sent: a view, or `''` for the page's own screen. */
    fun show(json: String, colours: Map<String, Int>, hues: Map<String, Kit.Hue> = emptyMap()) {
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
        val tint = colour("tint", R.color.tint)
        val night = Color.luminance(page) < 0.5f
        root.setBackgroundColor(page)
        field.hint = v.words["add"]
        field.setTextColor(ink)
        field.setHintTextColor(soft)
        field.background = rounded(card, 26, line)
        snack.colour(card, line, ink, link)

        val y = scroll.scrollY
        rows.removeAllViews()
        rows.setPadding(0, 0, 0, dp(16))
        // The hills of the page's lists behind the title; over them, how much is left and who is using the app.
        val scene = v.evening?.let { SceneView(context, null, it, night, page, brand) }
        rows.addView(Kit.title(context, v.title, v.left, v.me, hues, ink, scene, SKY, top))
        strip.over(page, top, if (scene != null) dp(SKY) else 0)
        // The lists: Shopping is open; another opens in the page.
        val chips = LinearLayout(context).apply { setPadding(dp(16), dp(12), dp(8), dp(4)) }
        val chip = { label: String, on: Boolean, action: (() -> Unit)? ->
            text(label, 16f, if (on) link else ink).apply {
                gravity = Gravity.CENTER
                minHeight = dp(44)
                setPadding(dp(18), 0, dp(18), 0)
                background = rounded(if (on) tint else card, 22, if (on) link else line)
                isSelected = on
                if (action != null) setOnClickListener { action() }
            }
        }
        chips.addView(chip(v.words["shopping"] ?: v.title, true, null), margin())
        for ((id, name) in v.lists) chips.addView(chip(name, false) { send(JSONObject().put("kind", "open").put("list", id)) }, margin())
        chips.addView(chip(v.words["edit"] ?: "", false) { send(JSONObject().put("kind", "page")) }, margin())
        rows.addView(HorizontalScrollView(context).apply {
            isHorizontalScrollBarEnabled = false
            addView(chips)
        })
        if (v.sections.all { it.items.isEmpty() }) {
            rows.addView(text(v.words["empty"] ?: "", 17f, soft).apply {
                gravity = Gravity.CENTER
                setPadding(dp(20), dp(48), dp(20), dp(48))
            })
        }
        // One tile after the other, in the order of the store: an aisle begins where its name is.
        val tiles = v.sections.flatMap { s -> s.items.mapIndexed { n, item -> Triple(item, s.hue, s.name.takeIf { n == 0 }) } }
        val columns = columns()
        val cells = { some: List<View?>, tall: Int ->
            rows.addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(dp(12), 0, dp(12), 0)
                repeat(columns) { n -> addView(some.getOrNull(n) ?: View(context), LinearLayout.LayoutParams(0, tall, 1f).apply { setMargins(dp(4), dp(4), dp(4), dp(4)) }) }
            })
        }
        tiles.chunked(columns).forEach { some ->
            val row = some.map { (item, hue, _) -> tile(item, hues[hue]?.ground ?: well, ink, card).apply { id = View.generateViewId() } }
            // The names of a row stand on one line, just over their tiles, and each is read before its own.
            if (some.any { it.third != null }) cells(some.mapIndexed { n, (_, _, aisle) ->
                aisle?.let { name ->
                    text(name, 14f, ink, bold = true).apply {
                        gravity = Gravity.BOTTOM
                        hyphenationFrequency = android.text.Layout.HYPHENATION_FREQUENCY_NORMAL
                        setPadding(dp(4), dp(8), dp(4), 0)
                        ViewCompat.setAccessibilityHeading(this, true)
                        accessibilityTraversalBefore = row[n].id
                    }
                }
            }, LinearLayout.LayoutParams.MATCH_PARENT)
            cells(row, LinearLayout.LayoutParams.MATCH_PARENT)
        }
        fill(v, brand, ink, card)
        scroll.post { scroll.scrollTo(0, y) }
    }

    /** Three tiles in a row on a phone, fewer with large letters, more on a wide screen. */
    private fun columns(): Int = context.resources.configuration.let { ((it.screenWidthDp - 24) / (108f * it.fontScale.coerceIn(1f, 1.6f))).toInt().coerceIn(2, 6) }

    /** The drawing of a thing, or its first letter when nobody drew it. */
    private fun thing(item: Item, ink: Int, card: Int): View =
        if (item.drawing != null) DrawingView(context, listOf(item.drawing))
        else text(item.name.take(item.name.offsetByCodePoints(0, 1)).uppercase(), 20f, ink).apply {
            typeface = Kit.display(context)
            gravity = Gravity.CENTER
            includeFontPadding = false
            background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(card) }
        }

    /** A thing to take, on the colour of its aisle: a tap puts it in the cart, holding it says who gets it. */
    private fun tile(item: Item, ground: Int, ink: Int, card: Int) = FrameLayout(context).apply {
        minimumHeight = dp(124)
        background = RippleDrawable(ColorStateList.valueOf(0x22000000), rounded(ground, 24, null), null)
        isClickable = true
        isFocusable = true
        contentDescription = listOfNotNull(item.name, item.detail, item.whose).joinToString(", ")
        accessibilityDelegate = Check(false, item.claim)
        setOnClickListener { tick(it, item, true) }
        if (item.claim != null) setOnLongClickListener {
            send(JSONObject().put("kind", "claim").put("id", item.id))
            true
        }
        addView(inside(item, ink, card), FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        item.face?.let {
            addView(Kit.face(context, it, hues, card), FrameLayout.LayoutParams(dp(36), dp(36), Gravity.TOP or Gravity.END).apply { setMargins(0, dp(3), dp(3), 0) })
        }
    }

    private fun inside(item: Item, ink: Int, card: Int) = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER_HORIZONTAL
        minimumHeight = dp(124)
        setPadding(dp(8), dp(12), dp(8), dp(10))
        addView(thing(item, ink, card), LinearLayout.LayoutParams(dp(54), dp(54)))
        addView(LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
            addView(text(capital(item.name), 16f, ink).apply {
                gravity = Gravity.CENTER
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
                hyphenationFrequency = android.text.Layout.HYPHENATION_FREQUENCY_NORMAL
            })
            item.detail?.let { addView(text(it, 14f, ink).apply { gravity = Gravity.CENTER }) }
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f).apply { topMargin = dp(6) })
    }

    /** What is in the cart stays in sight while the list scrolls; a tap puts a thing back. */
    private fun fill(v: Shown, brand: Int, ink: Int, card: Int) {
        val on = Kit.on(brand)
        cart.removeAllViews()
        cart.visibility = if (v.ticked.isEmpty()) View.GONE else View.VISIBLE
        cart.background = rounded(brand, 24, null)
        cart.setPadding(dp(12), dp(8), dp(12), dp(8))
        val more = v.ticked.size > FEW
        if (!more) wide = false
        val line = LinearLayout(context).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        line.addView(LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(48)
            setPadding(dp(8), 0, dp(8), 0)
            contentDescription = "${v.ticked.size} ${v.words["ticked"]}"
            addView(text(v.ticked.size.toString(), 28f, on).apply { typeface = Kit.display(context); includeFontPadding = false; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO })
            addView(text(v.words["ticked"] ?: "", 14f, on).apply { maxLines = 2; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = dp(8) })
            isFocusable = true
            if (more) {
                isClickable = true
                setOnClickListener { wide = !wide; view?.let { now -> draw(now) } }
            }
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        if (!wide) v.ticked.takeLast(FEW).forEach { line.addView(back(it, false, ink, card), LinearLayout.LayoutParams(dp(48), dp(48)).apply { marginStart = dp(4) }) }
        cart.addView(line)
        if (wide) cart.addView(ScrollView(context).apply {
            addView(LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                v.ticked.chunked(2).forEach { two ->
                    addView(LinearLayout(context).apply {
                        orientation = LinearLayout.HORIZONTAL
                        two.forEachIndexed { n, item -> addView(back(item, true, ink, card), LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f).apply { if (n > 0) marginStart = dp(8) }) }
                        if (two.size == 1) addView(View(context), LinearLayout.LayoutParams(0, 1, 1f).apply { marginStart = dp(8) })
                    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) })
                }
            })
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, if (v.ticked.size > 8) dp(224) else LinearLayout.LayoutParams.WRAP_CONTENT))
    }

    private fun back(item: Item, named: Boolean, ink: Int, card: Int) = LinearLayout(context).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = if (named) Gravity.CENTER_VERTICAL else Gravity.CENTER
        minimumHeight = dp(48)
        if (named) setPadding(dp(6), dp(4), dp(10), dp(4))
        background = rounded(card, 16, null)
        isClickable = true
        isFocusable = true
        contentDescription = item.name
        accessibilityDelegate = Check(true)
        setOnClickListener { tick(it, item, false) }
        addView(thing(item, ink, if (named) colour("well", R.color.well) else card), LinearLayout.LayoutParams(dp(36), dp(36)))
        if (named) addView(text(capital(item.name), 15f, ink).apply { maxLines = 2; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = dp(8) })
    }

    /** Said once to the page, which sends the list again. */
    private fun tick(view: View, item: Item, on: Boolean) {
        if (!view.isEnabled) return
        view.isEnabled = false
        view.postDelayed({ view.isEnabled = true }, 1_000) // if nothing came of it
        view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
        send(JSONObject().put("kind", "tick").put("id", item.id).put("on", on))
    }

    private fun capital(name: String) = name.replaceFirstChar { it.titlecase() }

    /** Read as a checkbox, ticked or not, and what holding it does. */
    private class Check(val ticked: Boolean, val hold: String? = null) : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.className = "android.widget.CheckBox"
            info.isCheckable = true
            info.isChecked = ticked
            if (hold != null) info.addAction(AccessibilityAction(AccessibilityNodeInfo.ACTION_LONG_CLICK, hold))
        }
    }

    private fun text(value: String, size: Float, colour: Int, bold: Boolean = false) = TextView(context).apply {
        text = value
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        setTextColor(colour)
        if (bold) typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }

    private fun margin() = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
        marginEnd = dp(8)
    }

    private fun rounded(fill: Int, radius: Int, stroke: Int?) = Kit.rounded(context, fill, radius, stroke)

    private fun dp(value: Int) = (value * context.resources.displayMetrics.density).toInt()

    companion object {
        /** The sky of a place below the clock, with room for what is left above the hills. */
        private const val SKY = 112
        /** So many things of the cart are in sight before it is opened. */
        private const val FEW = 3
        private val DRAWING = Regex("^food-[a-z-]{1,30}$")
        private val HUE = Regex("^[a-z]{1,20}$")

        /** The colour of each ready-made aisle, for a home whose server does not say it yet. */
        val AISLES = mapOf(
            "produce" to "green",
            "bakery" to "orange",
            "dairy" to "blue",
            "meat" to "red",
            "pantry" to "yellow",
            "frozen" to "cyan",
            "drinks" to "teal",
            "household" to "violet",
            "personal" to "pink",
        )

        /** The page's view, checked and cut to size; `null` when it is not one. */
        fun parse(json: String): Shown? = try {
            val o = JSONObject(json)
            fun items(a: JSONArray?) = (0 until minOf(a?.length() ?: 0, 500)).mapNotNull { i ->
                val one = a!!.getJSONObject(i)
                val id = one.optString("id").take(200)
                val name = one.optString("name").take(200)
                if (id.isEmpty() || name.isBlank()) null else Item(
                    id,
                    name,
                    one.optString("detail").take(60).ifBlank { null },
                    one.optString("drawing").takeIf { DRAWING.matches(it) },
                    Kit.faceOf(one.optJSONObject("face")),
                    one.optString("whose").take(120).ifBlank { null },
                    one.optString("claim").take(60).ifBlank { null },
                )
            }
            val sections = o.optJSONArray("sections")
            val lists = o.optJSONArray("lists")
            val words = o.optJSONObject("words")
            val notice = o.optJSONObject("notice")
            val faces = o.optJSONArray("faces")
            Shown(
                title = o.getString("title").take(60),
                left = o.optString("left").take(60),
                home = o.optString("home").take(60),
                faces = (0 until minOf(faces?.length() ?: 0, 6)).mapNotNull { i -> Kit.faceOf(faces!!.optJSONObject(i)) },
                sections = (0 until minOf(sections?.length() ?: 0, 50)).map { i ->
                    val s = sections!!.getJSONObject(i)
                    Section(s.optString("name").take(60).ifBlank { null }, items(s.optJSONArray("items")), s.optString("hue").takeIf { HUE.matches(it) } ?: AISLES[s.optString("aisle")] ?: "slate")
                },
                ticked = items(o.optJSONArray("ticked")),
                lists = (0 until minOf(lists?.length() ?: 0, 50)).mapNotNull { i ->
                    val l = lists!!.getJSONObject(i)
                    val id = l.optString("id").take(200)
                    if (id.isEmpty()) null else id to l.optString("name").take(60)
                },
                notice = notice?.let { Triple(it.optString("text").take(200), it.optBoolean("undo"), it.optInt("n")) },
                words = buildMap {
                    for (key in listOf("add", "ticked", "empty", "undo", "edit", "shopping")) put(key, words?.optString(key)?.take(60) ?: "")
                },
                me = Kit.faceOf(o.optJSONObject("me")),
                evening = o.optJSONObject("scene")?.optBoolean("evening"),
            )
        } catch (e: Exception) {
            null
        }

        /** The script that tells the page what the person did. */
        fun script(intent: JSONObject) = "dispatchEvent(new CustomEvent('family-intent', { detail: $intent }))"
    }
}
