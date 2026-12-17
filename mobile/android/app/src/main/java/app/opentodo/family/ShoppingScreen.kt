package app.opentodo.family

import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.Button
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
 * Shopping, drawn by the app on a phone (OpenSpec change native-shopping): big rows for one hand, the field at the thumb.
 * The page is the engine: it sends what to show, in words, and this sends back what the person did, as an intent. No
 * list semantics here.
 */
class ShoppingScreen(private val root: FrameLayout, private val send: (JSONObject) -> Unit) {
    data class Item(val id: String, val name: String, val detail: String?)
    data class Section(val name: String?, val items: List<Item>)
    data class Shown(
        val title: String,
        val left: String,
        val sections: List<Section>,
        val ticked: List<Item>,
        val lists: List<Pair<String, String>>,
        val notice: Triple<String, Boolean, Int>?,
        val words: Map<String, String>,
    )

    private val context = root.context
    private val main = Handler(Looper.getMainLooper())
    private val column = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private val scroll = ScrollView(context).apply { isFillViewport = true }
    private val rows = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private val field = EditText(context)
    private val snack = LinearLayout(context)
    private val snackText = TextView(context)
    private val snackUndo = Button(context, null, android.R.attr.borderlessButtonStyle)
    private var colours: Map<String, Int> = emptyMap()
    private var lastNotice = 0
    private var view: Shown? = null

    val showing get() = root.visibility == android.view.View.VISIBLE

    init {
        scroll.addView(rows)
        column.addView(scroll, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        field.apply {
            setSingleLine()
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            imeOptions = EditorInfo.IME_ACTION_SEND
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            setPadding(dp(16), 0, dp(16), 0)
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
        snack.apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), dp(4), dp(4), dp(4))
            visibility = android.view.View.GONE
            accessibilityLiveRegion = android.view.View.ACCESSIBILITY_LIVE_REGION_POLITE
            addView(snackText, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            addView(snackUndo, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(48)))
        }
        snackText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
        snackUndo.isAllCaps = false
        snackUndo.setOnClickListener {
            send(JSONObject().put("kind", "undo"))
            snack.visibility = android.view.View.GONE
        }
        root.addView(column, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        root.addView(snack, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM).apply {
            setMargins(dp(16), 0, dp(16), dp(80))
        })
    }

    /** What the page sent: a view, or `''` for the page's own screen. */
    fun show(json: String, colours: Map<String, Int>) {
        this.colours = colours
        val next = if (json.isEmpty()) null else parse(json)
        view = next
        root.visibility = if (next == null) android.view.View.GONE else android.view.View.VISIBLE
        if (next == null) return
        draw(next)
        val notice = next.notice
        if (notice != null && notice.third != lastNotice) {
            lastNotice = notice.third
            snackText.text = notice.first
            snackUndo.text = next.words["undo"]
            snackUndo.visibility = if (notice.second) android.view.View.VISIBLE else android.view.View.GONE
            snack.visibility = android.view.View.VISIBLE
            main.removeCallbacksAndMessages(null)
            main.postDelayed({ snack.visibility = android.view.View.GONE }, 7_000)
        }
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
        root.setBackgroundColor(page)
        field.hint = v.words["add"]
        field.setTextColor(ink)
        field.setHintTextColor(soft)
        field.background = rounded(card, 16, line)
        snack.background = rounded(ink, 12, null)
        snack.elevation = dp(6).toFloat()
        snackText.setTextColor(page)
        snackUndo.setTextColor(page)

        val y = scroll.scrollY
        rows.removeAllViews()
        rows.setPadding(0, dp(16), 0, dp(24))
        rows.addView(text(v.title, 28f, ink, bold = true).apply {
            setPadding(dp(20), dp(8), dp(20), 0)
            ViewCompat.setAccessibilityHeading(this, true)
        })
        // The lists: Shopping is open; another opens in the page.
        val chips = LinearLayout(context).apply { setPadding(dp(20), dp(12), dp(20), dp(4)) }
        val chip = { label: String, on: Boolean, action: (() -> Unit)? ->
            text(label, 15f, if (on) page else ink).apply {
                gravity = Gravity.CENTER
                minHeight = dp(44)
                setPadding(dp(14), 0, dp(14), 0)
                background = rounded(if (on) ink else card, 12, line)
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
        if (v.left.isNotEmpty()) rows.addView(text(v.left, 15f, soft).apply { setPadding(dp(20), dp(8), dp(20), 0) })
        if (v.sections.all { it.items.isEmpty() }) {
            rows.addView(text(v.words["empty"] ?: "", 17f, soft).apply {
                gravity = Gravity.CENTER
                setPadding(dp(20), dp(48), dp(20), dp(48))
            })
        }
        // As OpenTodo's lists: each aisle a card of rows, its name above it.
        val group = { items: List<Item>, ticked: Boolean ->
            val box = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                background = rounded(card, 16, null)
                clipToOutline = true
            }
            items.forEachIndexed { n, item ->
                if (n > 0) box.addView(android.view.View(context).apply { setBackgroundColor(line) }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 1).apply { marginStart = dp(60) })
                box.addView(row(item, ticked, ink, soft, brand, well))
            }
            rows.addView(box, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
                setMargins(dp(16), dp(4), dp(16), dp(8))
            })
        }
        for (section in v.sections) {
            if (section.items.isEmpty()) continue
            section.name?.let { rows.addView(header(it, soft)) } ?: rows.addView(android.view.View(context), LinearLayout.LayoutParams(1, dp(12)))
            group(section.items, false)
        }
        if (v.ticked.isNotEmpty()) {
            rows.addView(header(v.words["ticked"] ?: "", soft))
            group(v.ticked, true)
        }
        scroll.post { scroll.scrollTo(0, y) }
    }

    private fun row(item: Item, ticked: Boolean, ink: Int, soft: Int, brand: Int, well: Int): android.view.View {
        // OpenTodo's check: a 24 dp ring, filled with the mark when done.
        val mark = android.widget.ImageView(context).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(if (ticked) brand else 0)
                setStroke(dp(2), if (ticked) brand else soft)
            }
            if (ticked) setImageResource(R.drawable.ic_check)
            scaleType = android.widget.ImageView.ScaleType.CENTER_INSIDE
            setPadding(dp(4), dp(4), dp(4), dp(4))
            importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        val name = text(item.name, 17f, if (ticked) soft else ink).apply {
            if (ticked) paintFlags = paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
            importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        return LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(52)
            setPadding(dp(18), dp(6), dp(16), dp(6))
            background = android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(well), null, android.graphics.drawable.ColorDrawable(android.graphics.Color.WHITE))
            isClickable = true
            isFocusable = true
            contentDescription = listOfNotNull(item.name, item.detail).joinToString(", ")
            accessibilityDelegate = Check(ticked)
            setOnClickListener { send(JSONObject().put("kind", "tick").put("id", item.id).put("on", !ticked)) }
            addView(mark, LinearLayout.LayoutParams(dp(24), dp(24)).apply { marginEnd = dp(18) })
            addView(name, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            item.detail?.let { addView(text(it, 15f, soft).apply { importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO }) }
        }
    }

    /** Read as a checkbox, ticked or not. */
    private class Check(val ticked: Boolean) : android.view.View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: android.view.View, info: android.view.accessibility.AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.className = "android.widget.CheckBox"
            info.isCheckable = true
            info.isChecked = ticked
        }
    }

    private fun header(label: String, soft: Int) = text(label, 14f, soft, bold = true).apply {
        setPadding(dp(32), dp(16), dp(20), dp(2))
        ViewCompat.setAccessibilityHeading(this, true)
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

    private fun rounded(fill: Int, radius: Int, stroke: Int?) = GradientDrawable().apply {
        cornerRadius = dp(radius).toFloat()
        setColor(fill)
        stroke?.let { setStroke(dp(1), it) }
    }

    private fun dp(value: Int) = (value * context.resources.displayMetrics.density).toInt()

    companion object {
        /** The page's view, checked and cut to size; `null` when it is not one. */
        fun parse(json: String): Shown? = try {
            val o = JSONObject(json)
            fun items(a: JSONArray?) = (0 until minOf(a?.length() ?: 0, 500)).mapNotNull { i ->
                val one = a!!.getJSONObject(i)
                val id = one.optString("id").take(200)
                val name = one.optString("name").take(200)
                if (id.isEmpty() || name.isBlank()) null else Item(id, name, one.optString("detail").take(60).ifBlank { null })
            }
            val sections = o.optJSONArray("sections")
            val lists = o.optJSONArray("lists")
            val words = o.optJSONObject("words")
            val notice = o.optJSONObject("notice")
            Shown(
                title = o.getString("title").take(60),
                left = o.optString("left").take(60),
                sections = (0 until minOf(sections?.length() ?: 0, 50)).map { i ->
                    val s = sections!!.getJSONObject(i)
                    Section(s.optString("name").take(60).ifBlank { null }, items(s.optJSONArray("items")))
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
            )
        } catch (e: Exception) {
            null
        }

        /** The script that tells the page what the person did. */
        fun script(intent: JSONObject) = "dispatchEvent(new CustomEvent('family-intent', { detail: $intent }))"
    }
}
