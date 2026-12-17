package app.opentodo.family

import android.annotation.SuppressLint
import android.content.Context
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull

/**
 * Reads the inbox in the background (app-shells D2): the web app, hidden, at `/?shell-run=1`. It reads the inbox, hands
 * over what to show and the daily notification, and says `backgroundDone()`; 25 seconds at most. The app itself never
 * calls the server and never holds the sign-in.
 */
class HiddenRun(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    @SuppressLint("SetJavaScriptEnabled")
    override suspend fun doWork(): Result {
        val context = applicationContext
        val origin = Prefs.origin(context) ?: return Result.success()
        val done = CompletableDeferred<Unit>()
        withContext(Dispatchers.Main) {
            val web = WebView(context)
            web.settings.javaScriptEnabled = true
            web.settings.domStorageEnabled = true
            web.settings.allowFileAccess = false
            web.settings.allowContentAccess = false
            web.webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: android.webkit.WebResourceRequest) = true
            }
            Bridge.attach(web, origin, Bridge.HIDDEN, object : Bridge.Host {
                override fun scheduleDaily(json: String) = Notices.schedule(context, json)
                override fun notify(json: String) = Notices.showAll(context, json)
                override fun backgroundDone() {
                    done.complete(Unit)
                }
            })
            web.loadUrl("$origin/?shell-run=1#/today")
            withTimeoutOrNull(25_000) { done.await() }
            web.stopLoading()
            web.destroy()
        }
        return Result.success()
    }
}
