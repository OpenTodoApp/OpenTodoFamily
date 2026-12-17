import Foundation
import WebKit

/// `window.familyShell`, bridge version 1 (app-shells; the web side is web/src/live/shell.ts). It exists only on pages of
/// the home's origin, in the main frame; the handler checks both again and ignores anything else.
final class Bridge: NSObject, WKScriptMessageHandlerWithReply {
    /// What a page may ask; called on the main thread.
    struct Host {
        var painted: () -> Void = {}
        var keepScreenOn: (Bool) -> Void = { _ in }
        var allowNotifications: (@escaping (Bool) -> Void) -> Void = { $0(false) }
        var scheduleDaily: (String) -> Void = { _ in }
        var notify: (String) -> Void = { _ in }
        var clearNotifications: () -> Void = {}
        var backgroundDone: () -> Void = {}
        var changeServer: () -> Void = {}
        var places: (String) -> Void = { _ in }
        var shopping: (String) -> Void = { _ in }
        var today: (String) -> Void = { _ in }
    }

    /// On an iPhone the app draws the bar of places; an iPad keeps the page's rail.
    static func visible(phone: Bool) -> [String] { ["screen", "notify", "server"] + (phone ? ["bar", "shopping", "today"] : []) }
    static let hidden = ["notify", "background"]
    static let name = "familyShell"

    private let origin: String
    private let capabilities: [String]
    private let host: Host

    init(origin: String, capabilities: [String], host: Host) {
        self.origin = origin
        self.capabilities = capabilities
        self.host = host
    }

    /// Adds the script and the handler to a web view's configuration.
    func attach(to configuration: WKWebViewConfiguration) {
        let controller = configuration.userContentController
        controller.addUserScript(WKUserScript(source: Bridge.script(origin: origin, version: Bridge.version, capabilities: capabilities),
                                              injectionTime: .atDocumentStart, forMainFrameOnly: true))
        controller.addScriptMessageHandler(self, contentWorld: .page, name: Bridge.name)
    }

    static var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0.0.0" }

    static func script(origin: String, version: String, capabilities: [String]) -> String {
        let json = { (value: Any) -> String in
            String(data: (try? JSONSerialization.data(withJSONObject: value, options: [.fragmentsAllowed])) ?? Data("null".utf8), encoding: .utf8) ?? "null"
        }
        return """
        (() => {
          if (location.origin !== \(json(origin)) || window.top !== window || window.familyShell) return
          const handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.\(name)
          if (!handler) return
          const send = (method, arg) => { handler.postMessage({ method, arg }).catch(() => {}) }
          window.familyShell = Object.freeze({
            bridge: 1,
            platform: 'ios',
            app: \(json(version)),
            capabilities: Object.freeze(\(json(capabilities))),
            painted: () => send('painted'),
            keepScreenOn: (on) => send('keepScreenOn', !!on),
            allowNotifications: () => handler.postMessage({ method: 'allowNotifications' }).catch(() => 'denied'),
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
        """
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let o = message.frameInfo.securityOrigin
        let port = o.port == 0 || (o.protocol == "https" && o.port == 443) || (o.protocol == "http" && o.port == 80) ? "" : ":\(o.port)"
        let host = o.host.contains(":") ? "[\(o.host)]" : o.host
        guard message.frameInfo.isMainFrame, "\(o.protocol)://\(host)\(port)".lowercased() == origin.lowercased(),
              let body = message.body as? [String: Any], let method = body["method"] as? String
        else { return replyHandler(nil, nil) }
        let arg = body["arg"]
        let can = { (c: String) in self.capabilities.contains(c) }
        switch method {
        case "painted": self.host.painted()
        case "keepScreenOn" where can("screen"): self.host.keepScreenOn(arg as? Bool == true)
        case "allowNotifications":
            guard can("notify") else { return replyHandler("denied", nil) }
            return self.host.allowNotifications { replyHandler($0 ? "granted" : "denied", nil) }
        case "scheduleDaily" where can("notify"):
            if let text = arg as? String, text.count < 10_000 { self.host.scheduleDaily(text) }
        case "notify" where can("notify"):
            if let text = arg as? String, text.count < 50_000 { self.host.notify(text) }
        case "clearNotifications" where can("notify"): self.host.clearNotifications()
        case "backgroundDone" where can("background"): self.host.backgroundDone()
        case "changeServer" where can("server"): self.host.changeServer()
        case "places" where can("bar"):
            if let text = arg as? String, text.count < 5_000 { self.host.places(text) }
        case "shopping" where can("shopping"):
            if let text = arg as? String, text.count < 200_000 { self.host.shopping(text) }
        case "today" where can("today"):
            if let text = arg as? String, text.count < 200_000 { self.host.today(text) }
        default: break
        }
        replyHandler(nil, nil)
    }
}
