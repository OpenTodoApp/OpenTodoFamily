package app.opentodo.family

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View
import org.json.JSONObject
import kotlin.math.cbrt
import kotlin.math.min
import kotlin.math.pow

/**
 * The web app's drawings, the same in the app (OpenSpec change native-lived-in): people, chores and the house, from
 * mobile/shared/drawings/drawings.json, which scripts/drawings.mjs makes from web/src/assets/drawings.svg. Each shape is a
 * path of M, L, C and Z; its colour is a colour, or a name the screen fills in (c, d and l of a person, the sky...).
 */
object Drawings {
    class Part(val path: Path, val fill: String?, val stroke: String?, val width: Float, val cap: Paint.Cap, val join: Paint.Join, val opacity: Float)
    class Drawing(val box: RectF, val parts: List<Part>)

    private var all: Map<String, Drawing>? = null

    fun get(context: Context, name: String): Drawing? {
        val loaded = all ?: load(context.assets.open("drawings.json").bufferedReader().use { it.readText() }).also { all = it }
        return loaded[name]
    }

    fun load(json: String): Map<String, Drawing> {
        val o = JSONObject(json)
        return o.keys().asSequence().associateWith { name ->
            val d = o.getJSONObject(name)
            val b = d.getJSONArray("box")
            val box = RectF(b.getDouble(0).toFloat(), b.getDouble(1).toFloat(), (b.getDouble(0) + b.getDouble(2)).toFloat(), (b.getDouble(1) + b.getDouble(3)).toFloat())
            val parts = d.getJSONArray("parts")
            Drawing(box, (0 until parts.length()).map { i ->
                val p = parts.getJSONObject(i)
                Part(
                    path(p.getString("p")),
                    p.optString("f").ifEmpty { null },
                    p.optString("s").ifEmpty { null },
                    p.optDouble("w", 1.0).toFloat(),
                    if (p.optString("cap") == "round") Paint.Cap.ROUND else if (p.optString("cap") == "square") Paint.Cap.SQUARE else Paint.Cap.BUTT,
                    if (p.optString("join") == "round") Paint.Join.ROUND else if (p.optString("join") == "bevel") Paint.Join.BEVEL else Paint.Join.MITER,
                    p.optDouble("o", 1.0).toFloat(),
                )
            })
        }
    }

    /** `M1 2L3 4C5 6 7 8 9 10Z` as a path. */
    fun path(d: String): Path {
        val path = Path()
        for (step in commands(d)) when (step.first) {
            'M' -> path.moveTo(step.second[0], step.second[1])
            'L' -> path.lineTo(step.second[0], step.second[1])
            'C' -> step.second.let { n -> path.cubicTo(n[0], n[1], n[2], n[3], n[4], n[5]) }
            'Z' -> path.close()
        }
        return path
    }

    /** Each letter with its numbers. */
    fun commands(d: String): List<Pair<Char, FloatArray>> =
        Regex("([MLCZ])([^MLCZ]*)").findAll(d).map { m ->
            m.groupValues[1][0] to m.groupValues[2].trim().split(' ').filter { it.isNotEmpty() }.map { it.toFloat() }.toFloatArray()
        }.toList()

    /** The colours a person's drawing takes from their full colour, as the page's `.drawn` makes them. */
    fun tones(full: Int) = mapOf("c" to full, "d" to mix(full, 0xFF101828.toInt(), 0.7f), "l" to mix(full, Color.WHITE, 0.32f))

    /** `a` with `share` of it, and the rest `b`, mixed as the page's `color-mix(in oklab)`. */
    fun mix(a: Int, b: Int, share: Float): Int {
        val x = oklab(a)
        val y = oklab(b)
        return fromOklab(FloatArray(3) { x[it] * share + y[it] * (1 - share) })
    }

    private fun linear(c: Int) = (c / 255f).let { if (it <= 0.04045f) it / 12.92f else ((it + 0.055f) / 1.055f).pow(2.4f) }
    private fun gamma(v: Float) = (if (v <= 0.0031308f) 12.92f * v else 1.055f * v.pow(1 / 2.4f) - 0.055f).coerceIn(0f, 1f)

    private fun oklab(c: Int): FloatArray {
        val r = linear(Color.red(c))
        val g = linear(Color.green(c))
        val b = linear(Color.blue(c))
        val l = cbrt(0.4122214708f * r + 0.5363325363f * g + 0.0514459929f * b)
        val m = cbrt(0.2119034982f * r + 0.6806995451f * g + 0.1073969566f * b)
        val s = cbrt(0.0883024619f * r + 0.2817188376f * g + 0.6299787005f * b)
        return floatArrayOf(
            0.2104542553f * l + 0.7936177850f * m - 0.0040720468f * s,
            1.9779984951f * l - 2.4285922050f * m + 0.4505937099f * s,
            0.0259040371f * l + 0.7827717662f * m - 0.8086757660f * s,
        )
    }

    private fun fromOklab(lab: FloatArray): Int {
        val l = (lab[0] + 0.3963377774f * lab[1] + 0.2158037573f * lab[2]).pow(3)
        val m = (lab[0] - 0.1055613458f * lab[1] - 0.0638541728f * lab[2]).pow(3)
        val s = (lab[0] - 0.0894841775f * lab[1] - 1.2914855480f * lab[2]).pow(3)
        val r = gamma(4.0767416621f * l - 3.3077115913f * m + 0.2309699292f * s)
        val g = gamma(-1.2684380046f * l + 2.6097574011f * m - 0.3413193965f * s)
        val b = gamma(-0.0041960863f * l - 0.7034186147f * m + 1.7076147010f * s)
        return Color.rgb((r * 255).toInt(), (g * 255).toInt(), (b * 255).toInt())
    }

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)

    /** One drawing, fitted into `into` and centred, in the colours given for its names. */
    fun draw(canvas: Canvas, drawing: Drawing, into: RectF, colours: Map<String, Int>) {
        val scale = min(into.width() / drawing.box.width(), into.height() / drawing.box.height())
        canvas.save()
        canvas.translate(into.centerX() - drawing.box.centerX() * scale, into.centerY() - drawing.box.centerY() * scale)
        canvas.scale(scale, scale)
        for (part in drawing.parts) {
            val alpha = (part.opacity * 255).toInt()
            colourOf(part.fill, colours)?.let {
                paint.style = Paint.Style.FILL
                paint.color = it
                paint.alpha = Color.alpha(it) * alpha / 255
                canvas.drawPath(part.path, paint)
            }
            colourOf(part.stroke, colours)?.let {
                paint.style = Paint.Style.STROKE
                paint.color = it
                paint.alpha = Color.alpha(it) * alpha / 255
                paint.strokeWidth = part.width
                paint.strokeCap = part.cap
                paint.strokeJoin = part.join
                canvas.drawPath(part.path, paint)
            }
        }
        canvas.restore()
    }

    private fun colourOf(value: String?, colours: Map<String, Int>): Int? = when {
        value == null -> null
        value.startsWith("#") -> TabBar.colourOf(if (value.length == 4) "#" + value.drop(1).map { "$it$it" }.joinToString("") else value)
        else -> colours[value]
    }
}

/** Some drawings, one over the other, fitted into the view. */
class DrawingView(context: Context, private val names: List<String>, private val colours: Map<String, Int> = emptyMap()) : View(context) {
    private val box = RectF()

    init {
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    }

    override fun onDraw(canvas: Canvas) {
        box.set(paddingLeft.toFloat(), paddingTop.toFloat(), (width - paddingRight).toFloat(), (height - paddingBottom).toFloat())
        for (name in names) Drawings.get(context, name)?.let { Drawings.draw(canvas, it, box, colours) }
    }
}

/**
 * A person, as the page's Face: their drawing in their full colour on their pale one, with its mood when it is a creature,
 * or the first letter of their name. On a tile in their own full colour, the ground is white.
 */
class FaceView(context: Context, private val face: Kit.Face, private val hue: Kit.Hue?, private val ring: Int?, private val onFull: Boolean = false) : View(context) {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val box = RectF()

    init {
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    }

    override fun onDraw(canvas: Canvas) {
        val size = min(width, height).toFloat()
        val cx = width / 2f
        val cy = height / 2f
        paint.style = Paint.Style.FILL
        paint.color = if (onFull) 0xFCFFFFFF.toInt() else hue?.ground ?: 0xFFE5E7EB.toInt()
        canvas.drawCircle(cx, cy, size / 2, paint)
        val drawing = face.drawing?.let { Drawings.get(context, it) }
        if (drawing != null) {
            val inner = size * 0.38f
            box.set(cx - inner, cy - inner, cx + inner, cy + inner)
            val tones = Drawings.tones(hue?.full ?: hue?.ink ?: Color.GRAY)
            Drawings.draw(canvas, drawing, box, tones)
            face.mood?.let { mood -> Drawings.get(context, "${face.drawing}-$mood")?.let { Drawings.draw(canvas, it, box, tones) } }
        } else {
            paint.color = hue?.ink ?: Color.DKGRAY
            paint.textSize = size * 0.42f
            paint.typeface = Typeface.DEFAULT_BOLD
            paint.textAlign = Paint.Align.CENTER
            canvas.drawText(face.letter, cx, cy - (paint.descent() + paint.ascent()) / 2, paint)
        }
        ring?.let {
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = Kit.dp(context, 2).toFloat()
            paint.color = it
            canvas.drawCircle(cx, cy, size / 2 - paint.strokeWidth / 2, paint)
        }
    }
}

/**
 * The day outside, behind the title of a place, as the page's Outside. With `lit`, the home of Today: a house on a hill,
 * with one window lit for each chore done today. Without, the hills and the shopping. A picture only; what it shows is
 * said in words below it.
 */
class SceneView(context: Context, private val lit: Int?, private val evening: Boolean, private val night: Boolean, private val page: Int, private val roof: Int) : View(context) {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val box = RectF()
    private val window = RectF()

    init {
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    }

    /** What is written on the sky. */
    val ink get() = if (night) 0xFFF3F6FF.toInt() else 0xFF12202B.toInt()

    /** By day, from late afternoon, and always at night in the dark; by day the roof is the home's colour. */
    private val sky = when {
        night -> SKY_NIGHT
        evening -> SKY_EVENING
        else -> SKY_DAY + ("roof" to roof)
    } + ("page" to page)

    override fun onDraw(canvas: Canvas) {
        canvas.drawColor(sky.getValue("sky"))
        if (lit == null) hills(canvas) else house(canvas, lit)
    }

    /** The page's 390 by 100 hills, at the right, with the shopping on them. */
    private fun hills(canvas: Canvas) {
        val dp = resources.displayMetrics.density
        canvas.save()
        canvas.translate(width - 390 * dp, height - 100 * dp)
        canvas.scale(dp, dp)
        box.set(0f, 0f, 390f, 100f)
        Drawings.get(context, "hills")?.let { Drawings.draw(canvas, it, box, sky) }
        box.set(254f, 30f, 314f, 90f)
        Drawings.get(context, "chore-shopping-cart")?.let { Drawings.draw(canvas, it, box, sky) }
        canvas.restore()
    }

    /** The page's 390 by 250 house, 58% of its size, at the right, so that the title has the sky to itself. */
    private fun house(canvas: Canvas, lit: Int) {
        val s = resources.displayMetrics.density * 0.58f
        canvas.save()
        canvas.translate(width + 56 * resources.displayMetrics.density - 195 * resources.displayMetrics.density - 195 * s, height - 250 * s)
        canvas.scale(s, s)
        box.set(0f, 0f, 390f, 250f)
        Drawings.get(context, "house")?.let { Drawings.draw(canvas, it, box, sky) }
        paint.style = Paint.Style.FILL
        paint.color = sky.getValue("star")
        canvas.drawCircle(352f, 84f, 20f, paint)
        for (i in 0 until 8) {
            val x = 146f + (i % 4) * 41
            val y = 132f + (i shr 2) * 44
            paint.color = if (ORDER.indexOf(i) < lit) 0xFFFFC93C.toInt() else sky.getValue("unlit")
            window.set(x, y, x + 28, y + 32)
            canvas.drawRoundRect(window, 6f, 6f, paint)
            paint.color = sky.getValue("frame")
            canvas.drawRect(x + 12.5f, y, x + 15.5f, y + 32, paint)
            canvas.drawRect(x, y + 14.5f, x + 28, y + 17.5f, paint)
            window.set(x - 3, y + 31, x + 31, y + 36)
            canvas.drawRoundRect(window, 2.5f, 2.5f, paint)
        }
        Drawings.get(context, "ground")?.let { Drawings.draw(canvas, it, box, sky) }
        canvas.restore()
    }

    companion object {
        /** The order in which the windows light up: here and there, as in a real house. */
        val ORDER = listOf(5, 2, 0, 7, 3, 4, 1, 6)
        private fun of(vararg pairs: Pair<String, Long>) = pairs.associate { it.first to it.second.toInt() }
        val SKY_DAY = of("sky" to 0xFFBFE6FF, "star" to 0xFFFFD23F, "hill" to 0xFFA5DDB6, "tree" to 0xFF3FAE74, "trunk" to 0xFF8A5A3B,
            "chimney" to 0xFFD9777F, "wall" to 0xFFFFFFFF, "frame" to 0xFFDCE8F0, "unlit" to 0xFFA9C6DC)
        val SKY_EVENING = of("sky" to 0xFFFFB48F, "star" to 0xFFFFE27A, "hill" to 0xFFD77FA0, "tree" to 0xFF8E4A8C, "trunk" to 0xFF5A2C52,
            "chimney" to 0xFFB5476B, "wall" to 0xFFFFF3EC, "roof" to 0xFF5B2A6E, "frame" to 0xFFF3D3CF, "unlit" to 0xFFB98FB4)
        val SKY_NIGHT = of("sky" to 0xFF232F66, "star" to 0xFFF6EFC8, "hill" to 0xFF2E3E82, "tree" to 0xFF1F6A66, "trunk" to 0xFF101838,
            "chimney" to 0xFF7A5B9C, "wall" to 0xFF4456A0, "roof" to 0xFF6B7CD0, "frame" to 0xFF2A3670, "unlit" to 0xFF1C2656)
    }
}
