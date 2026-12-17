import BackgroundTasks
import WebKit

/// Reads the inbox in the background (app-shells D2): the web app, hidden, at `/?shell-run=1`, when iOS allows. It reads
/// the inbox, hands over what to show and the daily notification, and says `backgroundDone()`; 25 seconds at most. The
/// app itself never calls the server and never holds the sign-in.
enum BackgroundInbox {
    static let id = "app.open-todo.family.inbox"
    private static var running: HiddenRun?

    static func register() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: id, using: .main) { task in
            guard let task = task as? BGAppRefreshTask else { return task.setTaskCompleted(success: false) }
            run(task)
        }
    }

    static func schedule(_ on: Bool) {
        guard on else { return BGTaskScheduler.shared.cancel(taskRequestWithIdentifier: id) }
        let request = BGAppRefreshTaskRequest(identifier: id)
        request.earliestBeginDate = Date(timeIntervalSinceNow: 30 * 60)
        try? BGTaskScheduler.shared.submit(request)
    }

    private static func run(_ task: BGAppRefreshTask) {
        schedule(true) // the next one; scheduleDaily cancels it when the inbox is turned off
        guard let origin = Prefs.origin else { return task.setTaskCompleted(success: true) }
        let run = HiddenRun(origin: origin) { ok in
            running = nil
            task.setTaskCompleted(success: ok)
        }
        task.expirationHandler = { run.finish(false) }
        running = run
        run.start()
    }
}

final class HiddenRun: NSObject, WKNavigationDelegate {
    private let origin: String
    private var web: WKWebView?
    private var done: ((Bool) -> Void)?
    private var bridge: Bridge?

    init(origin: String, done: @escaping (Bool) -> Void) {
        self.origin = origin
        self.done = done
    }

    func start() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        let bridge = Bridge(origin: origin, capabilities: Bridge.hidden, host: Bridge.Host(
            scheduleDaily: { Notices.schedule($0) },
            notify: { Notices.showAll($0) },
            backgroundDone: { [weak self] in self?.finish(true) }
        ))
        bridge.attach(to: configuration)
        self.bridge = bridge
        let web = WKWebView(frame: CGRect(x: 0, y: 0, width: 390, height: 844), configuration: configuration)
        web.navigationDelegate = self
        self.web = web
        web.load(URLRequest(url: URL(string: origin + "/?shell-run=1#/today")!))
        DispatchQueue.main.asyncAfter(deadline: .now() + 25) { [weak self] in self?.finish(false) }
    }

    func finish(_ ok: Bool) {
        guard let done else { return }
        self.done = nil
        web?.stopLoading()
        web?.configuration.userContentController.removeAllScriptMessageHandlers()
        web = nil
        done(ok)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url.map { ShellView.sameOrigin($0, origin) } == true ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finish(false) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { finish(false) }
}
