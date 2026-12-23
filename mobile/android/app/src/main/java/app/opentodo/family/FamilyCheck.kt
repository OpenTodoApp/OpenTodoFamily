package app.opentodo.family

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL
import java.net.UnknownHostException
import javax.net.ssl.SSLException

/** Whether an address is an OpenTodo Family server: its web app's manifest says so. Asks nothing else. */
object FamilyCheck {
    enum class Result { OK, NO_ANSWER, NOT_FAMILY, UNTRUSTED }

    /** The name, and the one that servers up to 0.8 give. */
    private val NAMES = setOf("OpenTodo Family", "OpenTodoFamily")

    /** Reads the manifest's name; pure, so it is unit-tested. */
    fun isFamily(manifest: String): Boolean =
        try { JSONObject(manifest).optString("name") in NAMES } catch (e: Exception) { false }

    /** Blocks: call it off the main thread. */
    fun check(origin: String): Result {
        val connection = try {
            URL("$origin/manifest.json").openConnection() as HttpURLConnection
        } catch (e: IOException) {
            return Result.NO_ANSWER
        }
        return try {
            connection.connectTimeout = 10_000
            connection.readTimeout = 10_000
            connection.instanceFollowRedirects = false
            connection.setRequestProperty("Accept", "application/json")
            if (connection.responseCode != 200) return Result.NOT_FAMILY
            val text = connection.inputStream.bufferedReader().use { it.readText().take(64_000) }
            if (isFamily(text)) Result.OK else Result.NOT_FAMILY
        } catch (e: SSLException) {
            Result.UNTRUSTED
        } catch (e: UnknownHostException) {
            Result.NO_ANSWER
        } catch (e: SocketTimeoutException) {
            Result.NO_ANSWER
        } catch (e: IOException) {
            Result.NO_ANSWER
        } finally {
            connection.disconnect()
        }
    }
}
