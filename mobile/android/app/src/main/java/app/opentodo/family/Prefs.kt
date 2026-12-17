package app.opentodo.family

import android.content.Context

/** What the app keeps: the home's address and the daily notification handed over by the web app. Nothing else. */
object Prefs {
    private fun prefs(context: Context) = context.getSharedPreferences("family", Context.MODE_PRIVATE)

    fun origin(context: Context): String? = prefs(context).getString("origin", null)

    fun setOrigin(context: Context, origin: String?) = prefs(context).edit().apply {
        if (origin == null) clear() else putString("origin", origin)
    }.apply()

    fun daily(context: Context): String? = prefs(context).getString("daily", null)

    fun setDaily(context: Context, json: String) = prefs(context).edit().putString("daily", json).apply()
}
