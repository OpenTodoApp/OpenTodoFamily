package app.opentodo.family

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import org.json.JSONArray
import java.time.ZonedDateTime
import java.util.concurrent.TimeUnit

/**
 * The three notifications of OpenTodo Family (app-shells D2): the server's own words, which name nobody, shown as they
 * come out of the inbox; the daily one scheduled on the phone, so that it is on time and needs no network.
 */
object Notices {
    private const val CHANNEL = "family"
    private const val RUN = "inbox"
    private const val DAILY_CODE = 100

    fun allowed(context: Context): Boolean =
        NotificationManagerCompat.from(context).areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < 33 ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)

    private fun channel(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, context.getString(R.string.channel), NotificationManager.IMPORTANCE_DEFAULT),
        )
    }

    /** Shows one notice: `kind` keeps one per kind, as the browser's tag does. */
    fun show(context: Context, kind: String, title: String, open: String) {
        if (!allowed(context) || title.isBlank()) return
        channel(context)
        val tap = PendingIntent.getActivity(
            context,
            kind.hashCode(),
            Intent(context, MainActivity::class.java).putExtra(MainActivity.OPEN, DailyPlan.safePath(open))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(ContextCompat.getColor(context, R.color.brand))
            .setContentTitle(title.take(200))
            .setContentIntent(tap)
            .setAutoCancel(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC) // the words say nothing of the home
            .build()
        try {
            NotificationManagerCompat.from(context).notify(kind, 1, notification)
        } catch (e: SecurityException) {
            // taken away in the system's settings meanwhile
        }
    }

    /** `notify(json)`: a list of `{kind, title, open}`. */
    fun showAll(context: Context, json: String) {
        val list = try { JSONArray(json) } catch (e: Exception) { return }
        for (i in 0 until minOf(list.length(), 20)) {
            val n = list.optJSONObject(i) ?: continue
            show(context, n.optString("kind").take(40), n.optString("title"), n.optString("open"))
        }
    }

    fun clear(context: Context) = NotificationManagerCompat.from(context).cancelAll()

    /** `scheduleDaily(json)`: replaces the daily alarms and starts or stops reading the inbox. */
    fun schedule(context: Context, json: String) {
        Prefs.setDaily(context, json)
        arm(context)
    }

    /** Arms what was handed over last; also after a restart or an update. */
    fun arm(context: Context) {
        val plan = DailyPlan.parse(Prefs.daily(context))
        val alarms = context.getSystemService(AlarmManager::class.java)
        val moments = plan.moments(ZonedDateTime.now())
        for (i in 0 until DailyPlan.MAX) {
            val intent = PendingIntent.getBroadcast(
                context,
                DAILY_CODE + i,
                Intent(context, DailyReceiver::class.java)
                    .putExtra("title", plan.title).putExtra("open", plan.open),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
            val at = moments.getOrNull(i)
            // Not exact: a minute or two late is fine, and it needs no special permission.
            if (at == null) alarms.cancel(intent) else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
        }
        val work = WorkManager.getInstance(context)
        if (plan.inbox && Prefs.origin(context) != null) {
            val request = PeriodicWorkRequestBuilder<HiddenRun>(30, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            work.enqueueUniquePeriodicWork(RUN, ExistingPeriodicWorkPolicy.KEEP, request)
        } else {
            work.cancelUniqueWork(RUN)
        }
    }

    /** Everything goes: another home, or none. */
    fun forget(context: Context) {
        Prefs.setDaily(context, "{}")
        arm(context)
        clear(context)
    }
}

class DailyReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Notices.show(context, "daily", intent.getStringExtra("title") ?: return, intent.getStringExtra("open") ?: "/")
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) Notices.arm(context)
    }
}
