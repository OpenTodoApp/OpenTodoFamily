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
    /// The + beside the bar, by its name; on Today only.
    var add: String?
    var colours: [String: UIColor]
    var dark: Bool?
    /// Each of the page's hues: its ground and the ink on it, for faces and pictures; its full colour and the ink on that,
    /// for drawings and tiles (native-lived-in).
    var hues: [String: Hue] = [:]

    struct Hue: Equatable {
        var ground: UIColor
        var ink: UIColor
        var full: UIColor?
        var onFull: UIColor?
    }

    static let symbols = ["today": "sun.max", "calendar": "calendar", "lists": "checklist", "cleaning": "bubbles.and.sparkles", "meals": "frying.pan",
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
        let add = (o["add"] as? String).map { String($0.prefix(40)) }.flatMap { $0.isEmpty ? nil : $0 }
        var hues: [String: Hue] = [:]
        for (name, value) in ((o["hues"] as? [String: Any]) ?? [:]).prefix(30) {
            guard isId(name), let pair = value as? [String], pair.count >= 2, let ground = colour(pair[0]), let ink = colour(pair[1])
            else { continue }
            hues[name] = Hue(ground: ground, ink: ink, full: pair.count >= 4 ? colour(pair[2]) : nil, onFull: pair.count >= 4 ? colour(pair[3]) : nil)
        }
        return Places(places: places, current: current, add: add, colours: colours, dark: o["dark"] as? Bool, hues: hues)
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

/// The bar as OpenTodo's app draws it (`OpenTodo/Frame/TabBar.swift`): a capsule 12 pt in from the sides and 8 pt above
/// the home indicator, the open place on the pale brand, and on Today the round + beside it.
struct TabBar: View {
    let places: Places
    let open: (String) -> Void
    let add: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private func colour(_ name: String, _ fallback: String) -> Color { places.colours[name].map { Color(uiColor: $0) } ?? Color(fallback) }

    var body: some View {
        let dark = places.dark == true
        HStack(alignment: .bottom, spacing: 8) {
            HStack(spacing: 0) {
                ForEach(places.places, id: \.id) { place in tab(place) }
            }
            .padding(4)
            .background(Capsule().fill(colour("bar", "Field").opacity(0.94)))
            .overlay(Capsule().strokeBorder(colour("line", "Line"), lineWidth: 1))
            .clipShape(Capsule())
            .shadow(color: .black.opacity(dark ? 0.4 : 0.12), radius: 8, y: 2)
            .accessibilityElement(children: .contain)
            if let name = places.add {
                Button(action: add) {
                    Image(systemName: "plus")
                        .font(.system(size: 22, weight: .semibold))
                        .foregroundColor(Kit.on(places.colours["brand"]))
                        .frame(width: 64, height: 64)
                        .background(Circle().fill(colour("brand", "Brand")))
                        .shadow(color: .black.opacity(0.18), radius: 8, y: 2)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(name)
                .transition(reduceMotion ? .identity : .scale.combined(with: .opacity))
            }
        }
        .padding(.horizontal, 12)
        .padding(.bottom, 8)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: places.add)
    }

    private func tab(_ place: Places.Place) -> some View {
        let on = place.id == places.current
        let ink = on ? colour("link", "Brand") : colour("soft", "Line")
        // As the page's bar: each place's picture over its name, the open one on the pale brand.
        return VStack(spacing: 3) {
            Image(systemName: Places.symbols[place.id] ?? "circle").font(.system(size: 18, weight: .regular)).frame(height: 22)
            Text(place.label).font(.system(size: 11, weight: .medium)).lineLimit(1).fixedSize()
        }
        .foregroundColor(ink)
        .padding(.horizontal, 4)
        .frame(maxWidth: .infinity, minHeight: 56, maxHeight: 56)
        .background(on ? Capsule().fill(colour("tint", "Tint")) : nil)
        .contentShape(Capsule())
        .onTapGesture { open(place.id) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(place.label)
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
        .accessibilityAction { open(place.id) }
    }
}
