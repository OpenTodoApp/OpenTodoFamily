package app.opentodo.family

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat

/** What the app's own screens share: OpenTodo's shape, Family's character (native-shopping D3). */
object Kit {
    /** A person as the page sends them: their drawing and its mood when they have one (native-lived-in). */
    data class Face(val name: String, val letter: String, val hue: String, val drawing: String? = null, val mood: String? = null)

    /** One of the page's hues: the pale ground and the ink on it, and the full colour and the ink on that. */
    data class Hue(val ground: Int, val ink: Int, val full: Int = ink, val onFull: Int = ground)

    /** One face, read out by the name around it. */
    fun face(context: Context, face: Face, hues: Map<String, Hue>, ring: Int?, onFull: Boolean = false): View = FaceView(context, face, hues[face.hue], ring, onFull)

    /** The page's display letters, for titles and tiles: Familjen Grotesk, bold. */
    fun display(context: Context): Typeface = context.resources.getFont(R.font.familjen_grotesk_bold)

    /** A face as the page sends it, checked; `null` when it is not one. */
    fun faceOf(o: org.json.JSONObject?): Face? {
        val letter = o?.optString("letter")?.take(2).orEmpty()
        if (o == null || letter.isBlank()) return null
        val drawing = o.optString("drawing").takeIf { WORDS.matches(it) }
        val mood = o.optString("mood").takeIf { drawing != null && it in MOODS }
        return Face(o.optString("name").take(60), letter, o.optString("hue").take(20), drawing, mood)
    }

    private val WORDS = Regex("^[a-z]{1,20}(-[a-z0-9]{1,20})?$")
    private val MOODS = setOf("awake", "happy", "asleep")

    fun dp(context: Context, value: Int) = (value * context.resources.displayMetrics.density).toInt()

    /**
     * The top of a place, as the page's: its title and who is using the app, over the sky, which begins behind the clock
     * (`top` of it). `tall` is the sky's height below the clock.
     */
    fun title(context: Context, title: String, lead: String, me: Face?, hues: Map<String, Hue>, ink: Int, scene: SceneView?, tall: Int, top: Int): View =
        FrameLayout(context).apply {
            val height = if (scene != null) dp(context, tall) + top else FrameLayout.LayoutParams.WRAP_CONTENT
            if (scene != null) addView(scene, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, height))
            val over = if (scene == null) ink else scene.ink
            addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(dp(context, 20), top + dp(context, 14), dp(context, 20), if (scene != null) 0 else dp(context, 8))
                addView(LinearLayout(context).apply {
                    orientation = LinearLayout.VERTICAL
                    addView(TextView(context).apply {
                        text = title
                        typeface = display(context)
                        setTextSize(TypedValue.COMPLEX_UNIT_SP, 36f)
                        setTextColor(over)
                        letterSpacing = -0.03f
                        includeFontPadding = false
                        maxLines = 1
                        ellipsize = TextUtils.TruncateAt.END
                        ViewCompat.setAccessibilityHeading(this, true)
                    })
                    if (lead.isNotEmpty()) addView(TextView(context).apply {
                        text = lead
                        typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
                        setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
                        setTextColor(over)
                        includeFontPadding = false
                        setPadding(0, dp(context, 5), 0, 0)
                    })
                }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
                me?.let { addView(face(context, it, hues, null).apply { contentDescription = it.name }, LinearLayout.LayoutParams(dp(context, 44), dp(context, 44))) }
            }, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, height))
        }

    /** Behind the clock, the page's colour once the sky is scrolled away, so that nothing is read through it. */
    class Strip(context: Context, private val scroll: ScrollView) : View(context) {
        private var sky = 0

        init {
            importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
            scroll.setOnScrollChangeListener { _, _, _, _, _ -> look() }
        }

        /** `sky`: how tall the sky is, 0 for none. */
        fun over(page: Int, top: Int, sky: Int) {
            this.sky = sky
            setBackgroundColor(page)
            if (layoutParams.height != top) layoutParams = layoutParams.apply { height = top }
            look()
        }

        private fun look() {
            visibility = if (scroll.scrollY > sky) VISIBLE else INVISIBLE
        }
    }

    /** The last thing done, with its Undo, for seven seconds over the bottom of `into`. */
    class Snack(into: FrameLayout, undo: () -> Unit) {
        private val main = Handler(Looper.getMainLooper())
        private val words = TextView(into.context)
        private val back = Button(into.context, null, android.R.attr.borderlessButtonStyle)
        private val bar = LinearLayout(into.context)
        private var last = 0

        init {
            val dp = { value: Int -> dp(into.context, value) }
            bar.apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                minimumHeight = dp(52)
                setPadding(dp(20), dp(4), dp(8), dp(4))
                elevation = dp(4).toFloat()
                visibility = View.GONE
                accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
                addView(words, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
                addView(back, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(48)))
            }
            words.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            back.isAllCaps = false
            back.typeface = Typeface.DEFAULT_BOLD
            back.setOnClickListener {
                undo()
                bar.visibility = View.GONE
            }
            into.addView(bar, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM).apply {
                setMargins(dp(16), 0, dp(16), dp(12))
            })
        }

        fun colour(card: Int, line: Int, ink: Int, link: Int) {
            bar.background = rounded(bar.context, card, 26, line)
            words.setTextColor(ink)
            back.setTextColor(link)
        }

        /** A notice is said once, by its number. */
        fun say(notice: Triple<String, Boolean, Int>?, undo: String?) {
            if (notice == null || notice.third == last) return
            last = notice.third
            words.text = notice.first
            back.text = undo
            back.visibility = if (notice.second) View.VISIBLE else View.GONE
            bar.visibility = View.VISIBLE
            main.removeCallbacksAndMessages(null)
            main.postDelayed({ bar.visibility = View.GONE }, 7_000)
        }
    }

    /** What is written on the home's colour: white, or nearly black on a light one. */
    fun on(brand: Int) = if (Color.luminance(brand) > 0.18f) 0xFF10131F.toInt() else Color.WHITE

    fun rounded(context: Context, fill: Int, radius: Int, stroke: Int? = null) = GradientDrawable().apply {
        cornerRadius = dp(context, radius).toFloat()
        setColor(fill)
        stroke?.let { setStroke(dp(context, 1), it) }
    }
}
