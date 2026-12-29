import SwiftUI
import WebKit

/// The home's own OpenTodo Family in a web view (app-shells D1). The page is the app: this only frames it, keeps it on its
/// origin, holds the launch screen until it has drawn, and answers the bridge.
struct ShellView: View {
    let origin: String
    @EnvironmentObject private var model: AppModel
    @StateObject private var shell: Shell

    init(origin: String) {
        self.origin = origin
        _shell = StateObject(wrappedValue: Shell(origin: origin))
    }

    var body: some View {
        ZStack {
            Color("LaunchBackground").ignoresSafeArea()
            VStack(spacing: 0) {
                // Behind the clock, the sky that the page has at its top.
                Color.clear.frame(height: 0)
                    .background((shell.places?.colours["sky"] ?? shell.places?.colours["page"]).map { Color(uiColor: $0) } ?? Color("LaunchBackground"))
                ZStack {
                    WebViewBox(web: shell.web).ignoresSafeArea(.keyboard, edges: .bottom).accessibilityHidden(shell.shopping != nil || shell.today != nil)
                    if let shown = shell.today {
                        TodayScreen(shown: shown, colours: shell.places?.colours ?? [:], hues: shell.places?.hues ?? [:]) { shell.tell($0) }
                    }
                    if let shown = shell.shopping {
                        ShoppingScreen(shown: shown, colours: shell.places?.colours ?? [:], hues: shell.places?.hues ?? [:]) { shell.tell($0) }
                    }
                }
                if let places = shell.places, !places.places.isEmpty, !shell.keyboard {
                    TabBar(places: places, open: { shell.open(place: $0) }, add: { shell.tell(["kind": "newChore"]) })
                        .background((places.colours["page"].map { Color(uiColor: $0) } ?? Color("LaunchBackground")).ignoresSafeArea(edges: .bottom))
                }
            }
            .opacity(shell.trouble == nil ? 1 : 0)
            if !shell.painted {
                Color("LaunchBackground").ignoresSafeArea()
                    .overlay(Image("Logo").resizable().scaledToFit().frame(width: 96, height: 96))
                    .accessibilityHidden(true)
            }
            if let trouble = shell.trouble {
                VStack(spacing: 16) {
                    Text(trouble).font(.title3).multilineTextAlignment(.center).accessibilityAddTraits(.isHeader)
                    Button { shell.load(nil) } label: {
                        Text("try_again").font(.headline).frame(maxWidth: .infinity, minHeight: 50)
                    }
                    .buttonStyle(.borderedProminent)
                    Button("other_home") { model.forget() }
                }
                .padding(24)
                .frame(maxWidth: 420)
            }
        }
        .preferredColorScheme(shell.places?.dark.map { $0 ? ColorScheme.dark : ColorScheme.light })
        .onAppear { shell.start(model: model) }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillShowNotification)) { _ in shell.keyboard = true }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillHideNotification)) { _ in shell.keyboard = false }
        .onChange(of: model.opening) { path in
            guard let path else { return }
            model.opening = nil
            shell.load(origin + path)
        }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in
            if shell.trouble != nil { shell.load(nil) }
        }
    }

    static func sameOrigin(_ url: URL, _ origin: String) -> Bool {
        guard let scheme = url.scheme?.lowercased(), let host = url.host?.lowercased() else { return false }
        let defaultPort = scheme == "https" ? 443 : 80
        let port = url.port.map { $0 == defaultPort ? "" : ":\($0)" } ?? ""
        let hostPart = host.contains(":") ? "[\(host)]" : host
        return "\(scheme)://\(hostPart)\(port)" == origin.lowercased()
    }
}

private struct WebViewBox: UIViewRepresentable {
    let web: WKWebView
    func makeUIView(context: Context) -> WKWebView { web }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

final class Shell: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate {
    @Published var painted = false
    @Published var trouble: LocalizedStringKey?
    /// What the page last said about its places; none until it has drawn the home.
    @Published var places: Places?
    @Published var keyboard = false
    /// Shopping as the app draws it; none for the page's own screen.
    @Published var shopping: ShoppingShown?
    /// Today as the app draws it; none for the page's own screen.
    @Published var today: TodayShown?
    let web: WKWebView
    private let origin: String
    private let bridge: Bridge
    private var started = false

    init(origin: String) {
        self.origin = origin
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.allowsInlineMediaPlayback = true
        var host = Bridge.Host(
            keepScreenOn: { UIApplication.shared.isIdleTimerDisabled = $0 },
            allowNotifications: { answer in Notices.allow(answer) },
            scheduleDaily: { Notices.schedule($0) },
            notify: { Notices.showAll($0) },
            clearNotifications: { Notices.clear() },
            changeServer: { AppModel.shared.forget() }
        )
        weak var me: Shell?
        host.painted = { me?.painted = true }
        host.places = { json in if let places = Places.parse(json) { me?.places = places } }
        host.shopping = { json in me?.shopping = json.isEmpty ? nil : ShoppingShown.parse(json) }
        host.today = { json in me?.today = json.isEmpty ? nil : TodayShown.parse(json) }
        bridge = Bridge(origin: origin, capabilities: Bridge.visible(phone: UIDevice.current.userInterfaceIdiom == .phone), host: host)
        bridge.attach(to: configuration)
        web = WKWebView(frame: .zero, configuration: configuration)
        super.init()
        me = self
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "LaunchBackground")
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
    }

    func start(model: AppModel) {
        guard !started else { return }
        started = true
        let path = model.opening.map { DailyPlan.safePath($0) } ?? "/"
        model.opening = nil
        load(origin + path)
        // The launch screen waits for the page's first screen, five seconds at most.
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.painted = true }
    }

    func load(_ address: String?) {
        trouble = nil
        places = nil // the page says its places again once it has drawn
        shopping = nil
        today = nil
        let url = address.flatMap(URL.init(string:)) ?? web.url ?? URL(string: origin)!
        web.load(URLRequest(url: url))
    }

    /// A tap on the bar: the page opens the place, if it is still the home's page.
    func open(place id: String) {
        guard let url = web.url, ShellView.sameOrigin(url, origin), places?.places.contains(where: { $0.id == id }) == true else { return }
        web.evaluateJavaScript(Places.script(id), completionHandler: nil)
    }

    /// What the person did on the app's screen, told to the page if it is still the home's.
    func tell(_ intent: [String: Any]) {
        guard let url = web.url, ShellView.sameOrigin(url, origin), let script = ShoppingShown.script(intent) else { return }
        web.evaluateJavaScript(script, completionHandler: nil)
    }

    deinit {
        web.configuration.userContentController.removeAllScriptMessageHandlers()
        DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = false }
    }

    // Navigation: the home's pages stay here; anything else opens in the system.

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if ShellView.sameOrigin(url, origin) || url.scheme == "about" || url.scheme == "blob" { return decisionHandler(.allow) }
        if ["https", "http", "mailto", "tel"].contains(url.scheme?.lowercased() ?? "") {
            UIApplication.shared.open(url)
        }
        decisionHandler(.cancel)
    }

    /// A link that asks for a new window opens in the system, as any other address.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, ["https", "http", "mailto", "tel"].contains(url.scheme?.lowercased() ?? "") {
            UIApplication.shared.open(url)
        }
        return nil
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        fail(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        fail(error)
    }

    private func fail(_ error: Error) {
        let code = (error as? URLError)?.code
        if (error as NSError).code == NSURLErrorCancelled { return } // a new load replaced it
        let untrusted: [URLError.Code] = [.serverCertificateUntrusted, .serverCertificateHasBadDate, .serverCertificateNotYetValid,
                                          .serverCertificateHasUnknownRoot, .secureConnectionFailed]
        trouble = code.map { untrusted.contains($0) } == true ? "setup_untrusted" : "trouble_no_answer"
        places = nil
        shopping = nil
        today = nil
        painted = true
    }

    /// The web content process ended (memory): load again rather than show a blank page.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        load(nil)
    }
}
