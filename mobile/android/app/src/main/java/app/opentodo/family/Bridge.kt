package app.opentodo.family

import android.annotation.SuppressLint
import android.net.Uri
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject

/**
 * `window.familyShell`, bridge version 1 (app-shells; the web side is web/src/live/shell.ts). It exists only on pages of
 * the home's origin, in the main frame; a call from anywhere else is ignored.
 */
object Bridge {
    /** What a page may ask; each is answered on the main thread. */
    interface Host {
        fun painted() {}
        fun keepScreenOn(on: Boolean) {}
        fun allowNotifications(answer: (Boolean) -> Unit) = answer(false)
        fun scheduleDaily(json: String) {}
        fun notify(json: String) {}
        fun clearNotifications() {}
        fun backgroundDone() {}
        fun changeServer() {}
        fun places(json: String) {}
        fun shopping(json: String) {}
        fun today(json: String) {}
    }

    /** The capabilities of the visible app and of a hidden run. On a phone the app draws the bar of places. */
    fun visible(phone: Boolean) = listOf("screen", "notify", "server") + if (phone) listOf("bar", "shopping", "today") else emptyList()
    val HIDDEN = listOf("notify", "background")

    fun supported() = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) &&
        WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)

    /** The script that defines `window.familyShell` before the page's own. */
    fun script(version: String, capabilities: List<String>): String = """
        (() => {
          const port = window.familyShellPort
          if (!port || window.familyShell) return
          let next = 0
          const waiting = new Map()
          port.onmessage = (e) => {
            const m = JSON.parse(e.data)
            const done = waiting.get(m.id)
            if (done) { waiting.delete(m.id); done(m.result) }
          }
          const send = (method, arg) => port.postMessage(JSON.stringify({ method, arg }))
          const ask = (method) => new Promise((done) => {
            const id = ++next
            waiting.set(id, done)
            port.postMessage(JSON.stringify({ id, method }))
          })
          window.familyShell = Object.freeze({
            bridge: 1,
            platform: 'android',
            app: ${JSONObject.quote(version)},
            capabilities: Object.freeze(${JSONArray(capabilities)}),
            painted: () => send('painted'),
            keepScreenOn: (on) => send('keepScreenOn', !!on),
            allowNotifications: () => ask('allowNotifications'),
            scheduleDaily: (json) => send('scheduleDaily', String(json)),
            notify: (json) => send('notify', String(json)),
            clearNotifications: () => send('clearNotifications'),
            backgroundDone: () => send('backgroundDone'),
            changeServer: () => send('changeServer'),
            places: (json) => send('places', String(json)),
            shopping: (json) => send('shopping', String(json)),
            today: (json) => send('today', String(json)),
          })
        })()
    """.trimIndent()

    @SuppressLint("RequiresFeature")
    fun attach(web: WebView, origin: String, capabilities: List<String>, host: Host) {
        if (!supported()) return // an old system web view: the page works as in a browser
        val allowed = setOf(origin)
        WebViewCompat.addWebMessageListener(web, "familyShellPort", allowed) { _, message: WebMessageCompat, source: Uri, isMainFrame, reply: JavaScriptReplyProxy ->
            if (!isMainFrame || origin(source) != origin) return@addWebMessageListener
            handle(message.data ?: return@addWebMessageListener, capabilities, host, reply)
        }
        WebViewCompat.addDocumentStartJavaScript(web, script(BuildConfig.VERSION_NAME, capabilities), allowed)
    }

    private fun origin(uri: Uri): String {
        val port = if (uri.port == -1) "" else ":${uri.port}"
        return "${uri.scheme}://${uri.host}$port"
    }

    private fun handle(data: String, capabilities: List<String>, host: Host, reply: JavaScriptReplyProxy) {
        val m = try { JSONObject(data) } catch (e: Exception) { return }
        val arg = m.opt("arg")
        val can = { c: String -> c in capabilities }
        when (m.optString("method")) {
            "painted" -> host.painted()
            "keepScreenOn" -> if (can("screen")) host.keepScreenOn(arg == true)
            "allowNotifications" -> {
                val id = m.optInt("id")
                val answer = { granted: Boolean ->
                    reply.postMessage(JSONObject().put("id", id).put("result", if (granted) "granted" else "denied").toString())
                }
                if (can("notify")) host.allowNotifications(answer) else answer(false)
            }
            "scheduleDaily" -> if (can("notify") && arg is String && arg.length < 10_000) host.scheduleDaily(arg)
            "notify" -> if (can("notify") && arg is String && arg.length < 50_000) host.notify(arg)
            "clearNotifications" -> if (can("notify")) host.clearNotifications()
            "backgroundDone" -> if (can("background")) host.backgroundDone()
            "changeServer" -> if (can("server")) host.changeServer()
            "places" -> if (can("bar") && arg is String && arg.length < 5_000) host.places(arg)
            "shopping" -> if (can("shopping") && arg is String && arg.length < 200_000) host.shopping(arg)
            "today" -> if (can("today") && arg is String && arg.length < 200_000) host.today(arg)
        }
    }
}
