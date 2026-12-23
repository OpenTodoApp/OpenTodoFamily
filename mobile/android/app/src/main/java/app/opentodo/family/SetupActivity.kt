package app.opentodo.family

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.util.concurrent.Executors

/** The first start: the address of the home's OpenTodo Family, checked before it is kept (app-shells). */
class SetupActivity : AppCompatActivity() {
    private val worker = Executors.newSingleThreadExecutor()
    private lateinit var address: EditText
    private lateinit var status: TextView
    private lateinit var open: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.setup)
        Insets.pad(findViewById(R.id.root), window)
        address = findViewById(R.id.address)
        status = findViewById(R.id.status)
        open = findViewById(R.id.open)
        open.setOnClickListener { connect() }
        address.setOnEditorActionListener { _, action, _ ->
            if (action == EditorInfo.IME_ACTION_GO) connect()
            action == EditorInfo.IME_ACTION_GO
        }
        // The public demo, as a home of one's own would open (native-lived-in): for a look first, and for the stores' review.
        findViewById<Button>(R.id.demo).setOnClickListener {
            address.setText(DEMO)
            connect()
        }
        findViewById<Button>(R.id.install).setOnClickListener {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(INSTALL_GUIDE)))
        }
    }

    private fun say(text: String?) {
        status.text = text ?: ""
        status.visibility = if (text == null) View.GONE else View.VISIBLE
    }

    private fun connect() {
        when (val parsed = ServerAddress.parse(ServerAddress.originOf(address.text.toString()))) {
            ServerAddress.Result.Invalid -> say(getString(R.string.setup_invalid))
            is ServerAddress.Result.NeedsHttps -> say(getString(R.string.setup_needs_https, parsed.suggestion))
            is ServerAddress.Result.Ok -> {
                say(getString(R.string.setup_checking))
                open.isEnabled = false
                worker.execute {
                    val result = FamilyCheck.check(parsed.origin)
                    runOnUiThread {
                        open.isEnabled = true
                        when (result) {
                            FamilyCheck.Result.OK -> {
                                Prefs.setOrigin(this, parsed.origin)
                                startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NEW_TASK))
                                finish()
                            }
                            FamilyCheck.Result.NO_ANSWER -> say(getString(R.string.setup_no_answer))
                            FamilyCheck.Result.NOT_FAMILY -> say(getString(R.string.setup_not_family))
                            FamilyCheck.Result.UNTRUSTED -> say(getString(R.string.setup_untrusted))
                        }
                    }
                }
            }
        }
    }

    override fun onDestroy() {
        worker.shutdownNow()
        super.onDestroy()
    }

    companion object {
        const val DEMO = "https://demo-family.open-todo.app"
        const val INSTALL_GUIDE = "https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/install.md"
    }
}
