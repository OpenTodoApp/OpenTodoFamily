package app.opentodo.family

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.updateLayoutParams
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature

/**
 * The home's own OpenTodo Family in a web view (app-shells D1). The page is the app: this only frames it, keeps it on its
 * origin, holds the launch screen until it has drawn, and answers the bridge.
 */
class MainActivity : AppCompatActivity(), Bridge.Host {
    private lateinit var origin: String
    private lateinit var web: WebView
    private lateinit var cover: View
    private lateinit var trouble: View
    private lateinit var root: View
    private lateinit var bar: TabBar
    private lateinit var shop: ShoppingScreen
    private lateinit var day: TodayScreen
    private val main = Handler(Looper.getMainLooper())
    private var files: ValueCallback<Array<Uri>>? = null
    private var permissionAnswer: ((Boolean) -> Unit)? = null

    private val pickFiles = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        files?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data))
        files = null
    }

    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        permissionAnswer?.invoke(granted && Notices.allowed(this))
        permissionAnswer = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        origin = Prefs.origin(this) ?: run {
            startActivity(Intent(this, SetupActivity::class.java))
            finish()
            return
        }
        setContentView(R.layout.main)
        root = findViewById(R.id.root)
        bar = TabBar(findViewById(R.id.bar), { id -> openPlace(id) }) { tell(org.json.JSONObject().put("kind", "newChore")) }
        shop = ShoppingScreen(findViewById(R.id.shopping)) { intent -> tell(intent) }
        day = TodayScreen(findViewById(R.id.today)) { intent -> tell(intent) }
        web = findViewById(R.id.web)
        Insets.pad(root, window, findViewById(R.id.bar), { bar.wanted }) { top ->
            // The app's own screens draw the sky up to the edge; the page begins below the clock.
            web.updateLayoutParams<android.view.ViewGroup.MarginLayoutParams> { topMargin = top }
            shop.top = top
            day.top = top
        }
        cover = findViewById(R.id.cover)
        trouble = findViewById(R.id.trouble)
        findViewById<Button>(R.id.again).setOnClickListener { load(web.url ?: origin) }
        findViewById<Button>(R.id.other).setOnClickListener { changeServer() }

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            setSupportMultipleWindows(false)
            mediaPlaybackRequiresUserGesture = true
        }
        // The page has its own dark colours; the web view must not darken it again.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(web.settings, false)
        }
        web.webViewClient = Client()
        web.webChromeClient = Chrome()
        Bridge.attach(web, origin, Bridge.visible(resources.configuration.smallestScreenWidthDp < 600), this)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (web.canGoBack()) web.goBack() else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                    isEnabled = true
                }
            }
        })

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            load(origin + DailyPlan.safePath(intent.getStringExtra(OPEN)))
        }
        // The launch screen waits for the page's first screen, five seconds at most.
        main.postDelayed({ painted() }, 5_000)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.getStringExtra(OPEN)?.let { load(origin + DailyPlan.safePath(it)) }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::web.isInitialized) web.saveState(outState)
    }

    override fun onDestroy() {
        main.removeCallbacksAndMessages(null)
        if (::web.isInitialized) web.destroy()
        super.onDestroy()
    }

    private fun load(url: String) {
        places("""{"places":[]}""") // the page says its places again once it has drawn
        shopping("")
        today("")
        trouble.visibility = View.GONE
        web.visibility = View.VISIBLE
        web.loadUrl(url)
    }

    private fun showTrouble(text: Int) {
        findViewById<TextView>(R.id.trouble_text).setText(text)
        trouble.visibility = View.VISIBLE
        web.visibility = View.INVISIBLE
        places("""{"places":[]}""")
        shopping("")
        today("")
        painted()
    }

    private fun sameOrigin(uri: Uri): Boolean {
        val port = if (uri.port == -1) "" else ":${uri.port}"
        return "${uri.scheme}://${uri.host}$port".equals(origin, ignoreCase = true)
    }

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val uri = request.url
            if (sameOrigin(uri)) return false
            // Anything else opens in the system: a website in the browser, a mail or a call in its app.
            if (uri.scheme in setOf("https", "http", "mailto", "tel")) {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                } catch (e: ActivityNotFoundException) {
                    // nothing on this phone opens it
                }
            }
            return true
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) showTrouble(R.string.trouble_no_answer)
        }

        @SuppressLint("WebViewClientOnReceivedSslError")
        override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
            handler.cancel() // never bypassed
            showTrouble(R.string.setup_untrusted)
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            files?.onReceiveValue(null)
            files = callback
            return try {
                pickFiles.launch(params.createIntent())
                true
            } catch (e: ActivityNotFoundException) {
                files = null
                false
            }
        }
    }

    // The bridge, on the main thread.

    override fun painted() {
        main.post { cover.visibility = View.GONE }
    }

    override fun keepScreenOn(on: Boolean) {
        main.post {
            if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    override fun allowNotifications(answer: (Boolean) -> Unit) {
        main.post {
            if (Notices.allowed(this)) return@post answer(true)
            if (Build.VERSION.SDK_INT < 33) return@post answer(false) // turned off in the system's settings
            permissionAnswer?.invoke(false)
            permissionAnswer = answer
            askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    override fun scheduleDaily(json: String) = Notices.schedule(this, json)

    override fun notify(json: String) = Notices.showAll(this, json)

    override fun clearNotifications() = Notices.clear(this)

    override fun places(json: String) {
        main.post {
            bar.show(json)
            bar.state?.dark?.let { Insets.look(root, window, it) }
            // Behind the clock, the sky that the page has at its top.
            val colours = bar.state?.colours ?: emptyMap()
            findViewById<View>(R.id.screen).setBackgroundColor(colours["sky"] ?: colours["page"] ?: getColor(R.color.page))
            root.requestApplyInsets()
            // New colours: the app's own screen takes them too.
            shop.recolour(bar.state?.colours ?: emptyMap(), bar.state?.hues ?: emptyMap())
            day.recolour(bar.state?.colours ?: emptyMap(), bar.state?.hues ?: emptyMap())
        }
    }

    override fun shopping(json: String) {
        main.post {
            shop.show(json, bar.state?.colours ?: emptyMap(), bar.state?.hues ?: emptyMap())
            hidePage()
        }
    }

    override fun today(json: String) {
        main.post {
            day.show(json, bar.state?.colours ?: emptyMap(), bar.state?.hues ?: emptyMap())
            hidePage()
        }
    }

    /** The page under the app's own screen is not read out while that is on top. */
    private fun hidePage() {
        web.importantForAccessibility =
            if (shop.showing || day.showing) View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS else View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
    }

    /** What the person did on the app's screen, told to the page if it is still the home's. */
    private fun tell(intent: org.json.JSONObject) {
        val here = web.url?.let(Uri::parse) ?: return
        if (sameOrigin(here)) web.evaluateJavascript(ShoppingScreen.script(intent), null)
    }

    /** A tap on the bar: the page opens the place, if it is still the home's page. */
    private fun openPlace(id: String) {
        val here = web.url?.let(Uri::parse) ?: return
        if (sameOrigin(here) && bar.state?.places?.any { it.first == id } == true) {
            web.evaluateJavascript(TabBar.script(id), null)
        }
    }

    override fun changeServer() {
        main.post {
            Notices.forget(this)
            Prefs.setOrigin(this, null)
            CookieManager.getInstance().removeAllCookies(null)
            WebStorage.getInstance().deleteAllData()
            web.clearCache(true)
            startActivity(Intent(this, SetupActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NEW_TASK))
            finish()
        }
    }

    companion object {
        /** A path of the home's app to open, from a notification. */
        const val OPEN = "open"
    }
}
