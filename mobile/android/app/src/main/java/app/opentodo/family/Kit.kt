package app.opentodo.family

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.view.View
import android.widget.LinearLayout

/** What the app's own screens share: OpenTodo's shape, Family's character (native-shopping D3). */
object Kit {
    /** A person as the page sends them: their drawing and its mood when they have one (native-lived-in). */
    data class Face(val name: String, val letter: String, val hue: String, val drawing: String? = null, val mood: String? = null)

    /** One of the page's hues: the pale ground and the ink on it, and the full colour and the ink on that. */
    data class Hue(val ground: Int, val ink: Int, val full: Int = ink, val onFull: Int = ground)

    /** Family's faces, overlapping a little. */
    fun faces(context: Context, faces: List<Face>, hues: Map<String, Hue>, page: Int, size: Int = 28) =
        LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            contentDescription = faces.joinToString(", ") { it.name }
            faces.forEachIndexed { n, face -> addView(face(context, face, hues, page), LinearLayout.LayoutParams(dp(context, size), dp(context, size)).apply { if (n > 0) marginStart = -dp(context, 7) }) }
        }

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

    /** The top of the page in a glow of two colours, as OpenTodo's pages, fading into the page. */
    class Glow(private val page: Int, private val one: Int, private val two: Int, private val tall: Int) : Drawable() {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        override fun draw(canvas: Canvas) {
            val w = bounds.width().toFloat()
            canvas.drawColor(page)
            for ((colour, x, y, alpha) in listOf(Spot(one, 0.12f, 0f, 0.22f), Spot(two, 0.95f, 0.08f, 0.13f))) {
                val tint = Color.argb((alpha * 255).toInt(), Color.red(colour), Color.green(colour), Color.blue(colour))
                paint.shader = RadialGradient(w * x, tall * y, w * 0.75f, tint, Color.TRANSPARENT, Shader.TileMode.CLAMP)
                canvas.drawRect(0f, 0f, w, tall.toFloat(), paint)
            }
        }
        override fun setAlpha(alpha: Int) = Unit
        override fun setColorFilter(filter: ColorFilter?) = Unit
        @Deprecated("Deprecated in Java")
        override fun getOpacity() = PixelFormat.OPAQUE
        private data class Spot(val colour: Int, val x: Float, val y: Float, val alpha: Float)
    }
}
