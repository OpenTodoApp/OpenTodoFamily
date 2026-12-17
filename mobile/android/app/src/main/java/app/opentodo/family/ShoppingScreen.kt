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
    /** `picture`: a ready-made aisle's key and the name of its hue. */
    data class Section(val name: String?, val items: List<Item>, val picture: Pair<String, String>? = null)
    data class Face(val name: String, val letter: String, val hue: String)
    data class Shown(
        val title: String,
        val left: String,
        val home: String,
        val faces: List<Face>,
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
    private var hues: Map<String, Pair<Int, Int>> = emptyMap()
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
            setMargins(dp(16), 0, dp(16), dp(84))
        })
    }

    /** What the page sent: a view, or `''` for the page's own screen. */
    fun show(json: String, colours: Map<String, Int>, hues: Map<String, Pair<Int, Int>> = emptyMap()) {
        this.colours = colours
        this.hues = hues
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
        // OpenTodo's glow at the top, in the home's colour and a warm one of Family's.
        root.background = Glow(page, brand, hues["orange"]?.second ?: brand, dp(352))
        field.hint = v.words["add"]
        field.setTextColor(ink)
        field.setHintTextColor(soft)
        field.background = rounded(card, 16, line)
        snack.background = rounded(card, 8, line)
        snack.elevation = dp(4).toFloat()
        snackText.setTextColor(ink)
        snackUndo.setTextColor(link)
        snackUndo.typeface = Typeface.DEFAULT_BOLD

        val y = scroll.scrollY
        rows.removeAllViews()
        rows.setPadding(0, dp(8), 0, dp(24))
        // The home: its mark and name, and the faces of who lives there.
        val top = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(20), dp(8), dp(20), dp(8))
            addView(android.widget.ImageView(context).apply {
                setImageResource(R.drawable.ic_logo)
                importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
            }, LinearLayout.LayoutParams(dp(22), dp(22)).apply { marginEnd = dp(8) })
            addView(text(v.home, 14f, ink, bold = true).apply { maxLines = 1 }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            addView(faces(v.faces, page))
        }
        rows.addView(top)
        rows.addView(text(v.title, 28f, ink, bold = true).apply {
            setPadding(dp(20), dp(4), dp(20), 0)
            letterSpacing = -0.025f
            ViewCompat.setAccessibilityHeading(this, true)
        })
        if (v.left.isNotEmpty()) rows.addView(text(v.left, 15f, soft).apply { setPadding(dp(20), dp(2), dp(20), 0) })
        // The lists: Shopping is open; another opens in the page.
        val chips = LinearLayout(context).apply { setPadding(dp(20), dp(12), dp(20), dp(4)) }
        val chip = { label: String, on: Boolean, action: (() -> Unit)? ->
            text(label, 14f, if (on) ink else soft, bold = on).apply {
                gravity = Gravity.CENTER
                minHeight = dp(40)
                setPadding(dp(12), 0, dp(12), 0)
                background = rounded(if (on) well else android.graphics.Color.TRANSPARENT, 6, if (on) null else line)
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
        // As OpenTodo's lists: each aisle a card of rows, its name and count above it.
        val group = { items: List<Item>, ticked: Boolean ->
            val box = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                background = rounded(card, 16, null)
                elevation = dp(1).toFloat()
                outlineProvider = android.view.ViewOutlineProvider.BACKGROUND
                clipToOutline = true
            }
            items.forEachIndexed { n, item ->
                if (n > 0) box.addView(android.view.View(context).apply { setBackgroundColor(line) }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 1).apply { marginStart = dp(60) })
                box.addView(row(item, ticked, ink, soft, well, card))
            }
            rows.addView(box, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
                setMargins(dp(16), dp(2), dp(16), dp(8))
            })
        }
        for (section in v.sections) {
            if (section.items.isEmpty()) continue
            if (section.name != null) rows.addView(header(section.name, section.items.size, section.picture, ink, soft, well))
            else rows.addView(android.view.View(context), LinearLayout.LayoutParams(1, dp(12)))
            group(section.items, false)
        }
        if (v.ticked.isNotEmpty()) {
            rows.addView(header(v.words["ticked"] ?: "", v.ticked.size, null, ink, soft, well))
            group(v.ticked, true)
        }
        scroll.post { scroll.scrollTo(0, y) }
    }

    /** Family's faces, overlapping a little, each a letter on its own colour. */
    private fun faces(faces: List<Face>, page: Int) = LinearLayout(context).apply {
        orientation = LinearLayout.HORIZONTAL
        contentDescription = faces.joinToString(", ") { it.name }
        faces.forEachIndexed { n, face ->
            val (ground, ink) = hues[face.hue] ?: (colour("well", R.color.well) to colour("ink", R.color.ink))
            addView(text(face.letter, 11f, ink, bold = true).apply {
                gravity = Gravity.CENTER
                importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(ground)
                    setStroke(dp(2), page)
                }
            }, LinearLayout.LayoutParams(dp(28), dp(28)).apply { if (n > 0) marginStart = -dp(7) })
        }
    }

    private fun row(item: Item, ticked: Boolean, ink: Int, soft: Int, well: Int, card: Int): android.view.View {
        // OpenTodo's check: a 24 dp ring, filled with the mark when done.
        val mark = android.widget.ImageView(context).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(if (ticked) soft else 0)
                setStroke(dp(2), soft)
            }
            if (ticked) setImageResource(R.drawable.ic_check)
            imageTintList = android.content.res.ColorStateList.valueOf(card)
            scaleType = android.widget.ImageView.ScaleType.CENTER_INSIDE
            setPadding(dp(4), dp(4), dp(4), dp(4))
            importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        val words = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
            addView(text(item.name, 16f, if (ticked) soft else ink).apply {
                if (ticked) paintFlags = paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
            })
            item.detail?.let { addView(text(it, 13f, soft)) }
        }
        return LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(56)
            setPadding(dp(12), dp(8), dp(16), dp(8))
            background = android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(well), null, android.graphics.drawable.ColorDrawable(android.graphics.Color.WHITE))
            isClickable = true
            isFocusable = true
            contentDescription = listOfNotNull(item.name, item.detail).joinToString(", ")
            accessibilityDelegate = Check(ticked)
            setOnClickListener { send(JSONObject().put("kind", "tick").put("id", item.id).put("on", !ticked)) }
            addView(mark, LinearLayout.LayoutParams(dp(24), dp(24)).apply { marginEnd = dp(24) })
            addView(words, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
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

    /** An aisle's name, with its picture in its hue when it is a ready-made one, and how many are in it. */
    private fun header(label: String, count: Int, picture: Pair<String, String>?, ink: Int, soft: Int, well: Int) = LinearLayout(context).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        minimumHeight = dp(44)
        setPadding(dp(24), dp(10), dp(20), dp(2))
        val icon = picture?.let { AISLES[it.first] }
        val hue = picture?.let { hues[it.second] }
        if (icon != null && hue != null) addView(android.widget.ImageView(context).apply {
            setImageResource(icon)
            imageTintList = android.content.res.ColorStateList.valueOf(hue.second)
            background = rounded(hue.first, 8, null)
            setPadding(dp(4), dp(4), dp(4), dp(4))
            importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }, LinearLayout.LayoutParams(dp(24), dp(24)).apply { marginEnd = dp(8) })
        addView(text(label, 14f, ink, bold = true).apply { ViewCompat.setAccessibilityHeading(this, true) })
        addView(text(count.toString(), 12f, soft).apply {
            gravity = Gravity.CENTER
            minWidth = dp(20)
            setPadding(dp(7), 0, dp(7), 0)
            background = rounded(well, 10, null)
            importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(20)).apply { marginStart = dp(8) })
    }

    /** The top of the page in a glow of two colours, as OpenTodo's pages, fading into the page. */
    private class Glow(private val page: Int, private val one: Int, private val two: Int, private val tall: Int) : android.graphics.drawable.Drawable() {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        override fun draw(canvas: android.graphics.Canvas) {
            val w = bounds.width().toFloat()
            canvas.drawColor(page)
            for ((colour, x, y, alpha) in listOf(Quad(one, 0.12f, 0f, 0.22f), Quad(two, 0.95f, 0.08f, 0.13f))) {
                val tint = android.graphics.Color.argb((alpha * 255).toInt(), android.graphics.Color.red(colour), android.graphics.Color.green(colour), android.graphics.Color.blue(colour))
                paint.shader = android.graphics.RadialGradient(w * x, tall * y, w * 0.75f, tint, android.graphics.Color.TRANSPARENT, android.graphics.Shader.TileMode.CLAMP)
                canvas.drawRect(0f, 0f, w, tall.toFloat(), paint)
            }
        }
        override fun setAlpha(alpha: Int) = Unit
        override fun setColorFilter(filter: android.graphics.ColorFilter?) = Unit
        @Deprecated("Deprecated in Java")
        override fun getOpacity() = android.graphics.PixelFormat.OPAQUE
        private data class Quad(val colour: Int, val x: Float, val y: Float, val alpha: Float)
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
        /** The pictures of the ready-made aisles, by their key. */
        val AISLES = mapOf(
            "produce" to R.drawable.ic_aisle_produce,
            "bakery" to R.drawable.ic_aisle_bakery,
            "dairy" to R.drawable.ic_aisle_dairy,
            "meat" to R.drawable.ic_aisle_meat,
            "pantry" to R.drawable.ic_aisle_pantry,
            "frozen" to R.drawable.ic_aisle_frozen,
            "drinks" to R.drawable.ic_aisle_drinks,
            "household" to R.drawable.ic_aisle_household,
            "personal" to R.drawable.ic_aisle_personal,
        )
        private val WORD = Regex("^[a-z]{1,20}$")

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
            val faces = o.optJSONArray("faces")
            Shown(
                title = o.getString("title").take(60),
                left = o.optString("left").take(60),
                home = o.optString("home").take(60),
                faces = (0 until minOf(faces?.length() ?: 0, 6)).mapNotNull { i ->
                    val f = faces!!.getJSONObject(i)
                    val letter = f.optString("letter").take(2)
                    if (letter.isBlank()) null else Face(f.optString("name").take(60), letter, f.optString("hue").take(20))
                },
                sections = (0 until minOf(sections?.length() ?: 0, 50)).map { i ->
                    val s = sections!!.getJSONObject(i)
                    val picture = s.optJSONObject("picture")?.let { it.optString("key") to it.optString("hue") }?.takeIf { (key, hue) -> key in AISLES && WORD.matches(hue) }
                    Section(s.optString("name").take(60).ifBlank { null }, items(s.optJSONArray("items")), picture)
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
