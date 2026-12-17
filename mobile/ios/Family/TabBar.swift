import SwiftUI
import UIKit

/// The home's places along the bottom of an iPhone (app-shells D7), as iOS draws its own tab bars: the page says which
/// places there are, in its language and colours, and which is open; a tap opens one in the page.
struct Places: Equatable {
    struct Place: Equatable {
        var id: String
        var label: String
    }

    var places: [Place]
    var current: String?
    var colours: [String: UIColor]
    var dark: Bool?

    static let symbols = ["today": "sun.max", "lists": "checklist", "cleaning": "bubbles.and.sparkles", "meals": "frying.pan",
                          "home": "house"]

    /// The page's word, checked: places it names with a short id and label, colours as `#rrggbb`.
    static func parse(_ json: String) -> Places? {
        guard let data = json.data(using: .utf8), let o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let list = o["places"] as? [[String: Any]]
        else { return nil }
        let places = list.prefix(7).compactMap { p -> Place? in
            guard let id = p["id"] as? String, isId(id), let label = p["label"] as? String,
                  !label.trimmingCharacters(in: .whitespaces).isEmpty
            else { return nil }
            return Place(id: id, label: String(label.prefix(40)))
        }
        let current = (o["current"] as? String).flatMap { isId($0) ? $0 : nil }
        var colours: [String: UIColor] = [:]
        for (name, value) in (o["colours"] as? [String: Any]) ?? [:] {
            if let hex = value as? String, let colour = colour(hex) { colours[name] = colour }
        }
        return Places(places: places, current: current, colours: colours, dark: o["dark"] as? Bool)
    }

    static func isId(_ s: String) -> Bool { s.range(of: "^[a-z]{1,20}$", options: .regularExpression) != nil }

    static func colour(_ hex: String) -> UIColor? {
        guard hex.range(of: "^#[0-9a-fA-F]{6}$", options: .regularExpression) != nil, let v = UInt32(hex.dropFirst(), radix: 16)
        else { return nil }
        return UIColor(red: CGFloat(v >> 16 & 0xff) / 255, green: CGFloat(v >> 8 & 0xff) / 255, blue: CGFloat(v & 0xff) / 255, alpha: 1)
    }

    /// The one that opens a place: only one of the bar's, as the page named it.
    static func script(_ id: String) -> String {
        let quoted = String(data: try! JSONSerialization.data(withJSONObject: "#/\(id)", options: [.fragmentsAllowed, .withoutEscapingSlashes]), encoding: .utf8)!
        return "location.hash = \(quoted)"
    }
}

struct TabBar: UIViewRepresentable {
    let places: Places
    let open: (String) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(open: open) }

    func makeUIView(context: Context) -> UITabBar {
        let bar = UITabBar()
        bar.delegate = context.coordinator
        bar.setContentHuggingPriority(.required, for: .vertical)
        return bar
    }

    func updateUIView(_ bar: UITabBar, context: Context) {
        context.coordinator.open = open
        let ids = places.places.map(\.id)
        if (bar.items ?? []).map({ $0.accessibilityIdentifier ?? "" }) != ids || (bar.items ?? []).map({ $0.title ?? "" }) != places.places.map(\.label) {
            bar.items = places.places.enumerated().map { i, p in
                let item = UITabBarItem(title: p.label, image: UIImage(systemName: Places.symbols[p.id] ?? "circle"), tag: i)
                item.accessibilityIdentifier = p.id
                return item
            }
        }
        bar.selectedItem = bar.items?.first { $0.accessibilityIdentifier == places.current }
        let look = UITabBarAppearance()
        look.configureWithOpaqueBackground()
        if let background = places.colours["bar"] { look.backgroundColor = background }
        if let line = places.colours["line"] { look.shadowColor = line }
        for layout in [look.stackedLayoutAppearance, look.inlineLayoutAppearance, look.compactInlineLayoutAppearance] {
            if let soft = places.colours["soft"] {
                layout.normal.iconColor = soft
                layout.normal.titleTextAttributes = [.foregroundColor: soft]
            }
            if let ink = places.colours["ink"] {
                layout.selected.iconColor = ink
                layout.selected.titleTextAttributes = [.foregroundColor: ink]
            }
        }
        bar.standardAppearance = look
        bar.scrollEdgeAppearance = look
        if let dark = places.dark { bar.overrideUserInterfaceStyle = dark ? .dark : .light }
    }

    final class Coordinator: NSObject, UITabBarDelegate {
        var open: (String) -> Void
        init(open: @escaping (String) -> Void) { self.open = open }
        func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
            if let id = item.accessibilityIdentifier { open(id) }
        }
    }
}
