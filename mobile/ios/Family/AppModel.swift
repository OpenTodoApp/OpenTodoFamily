import Foundation
import WebKit

/// What the app keeps: the home's address and the daily notification the web app handed over. Nothing else.
final class AppModel: ObservableObject {
    static let shared = AppModel()

    @Published private(set) var origin: String? = Prefs.origin
    /// A page to open, from a notification.
    @Published var opening: String?

    func choose(_ origin: String) {
        Prefs.origin = origin
        self.origin = origin
    }

    func open(_ path: String) {
        opening = path
    }

    /// Another home, or none: everything of this one leaves the device.
    func forget() {
        Notices.forget()
        Prefs.origin = nil
        WKWebsiteDataStore.default().removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast) {}
        origin = nil
    }
}

enum Prefs {
    private static let defaults = UserDefaults.standard

    static var origin: String? {
        get { defaults.string(forKey: "origin") }
        set { defaults.set(newValue, forKey: "origin") }
    }

    static var daily: String? {
        get { defaults.string(forKey: "daily") }
        set { defaults.set(newValue, forKey: "daily") }
    }
}
