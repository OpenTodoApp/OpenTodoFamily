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
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView

/** What the app's own screens share: OpenTodo's shape, Family's character (native-shopping D3). */
object Kit {
    data class Face(val name: String, val letter: String, val hue: String)

    /** Family's faces, overlapping a little, each a letter on its own colour. */
    fun faces(context: Context, faces: List<Face>, hues: Map<String, Pair<Int, Int>>, page: Int, well: Int, ink: Int, size: Int = 28) =
        LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            contentDescription = faces.joinToString(", ") { it.name }
            faces.forEachIndexed { n, face -> addView(face(context, face, hues, page, well, ink, size), LinearLayout.LayoutParams(dp(context, size), dp(context, size)).apply { if (n > 0) marginStart = -dp(context, 7) }) }
        }

    /** One face, read out by the name around it. */
    fun face(context: Context, face: Face, hues: Map<String, Pair<Int, Int>>, page: Int, well: Int, ink: Int, size: Int = 28) = TextView(context).apply {
        val (ground, on) = hues[face.hue] ?: (well to ink)
        text = face.letter
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size * 0.4f)
        setTextColor(on)
        typeface = Typeface.DEFAULT_BOLD
        gravity = Gravity.CENTER
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        background = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(ground)
            setStroke(dp(context, 2), page)
        }
    }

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
