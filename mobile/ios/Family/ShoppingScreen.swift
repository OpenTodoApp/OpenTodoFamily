import SwiftUI
import UIKit

/// Shopping, drawn by the app on an iPhone (OpenSpec changes native-shopping and native-house-of-rooms): a tile for each
/// thing in the colour of its aisle, the cart and the field at the thumb. The page is the engine: it sends what to show, in words, and this sends back what the person did, as an intent.
/// No list semantics here.
struct ShoppingShown: Equatable {
    struct Item: Equatable, Identifiable {
        var id: String
        var name: String
        var detail: String?
        /// One of the drawings the app carries; its first letter when nobody drew it.
        var drawing: String? = nil
        /// Who gets it, and the same in words; what holding it does, nothing without (OpenSpec change i-get-it).
        var face: Face? = nil
        var whose: String? = nil
        var claim: String? = nil
    }

    struct Section: Equatable, Identifiable {
        var id: Int
        var name: String?
        var items: [Item]
        /// The name of the colour of its tiles.
        var hue = "slate"
    }

    struct Picture: Equatable {
        var key: String
        var hue: String
    }

    /// Who lives in the home: a letter on their colour, or their drawing and its mood (native-lived-in).
    struct Face: Equatable {
        var name: String
        var letter: String
        var hue: String
        var drawing: String? = nil
        var mood: String? = nil

        /// A face as the page sends it, checked; `nil` when it is not one.
        static func parse(_ v: Any?) -> Face? {
            guard let f = v as? [String: Any] else { return nil }
            let letter = String(((f["letter"] as? String) ?? "").prefix(2))
            if letter.trimmingCharacters(in: .whitespaces).isEmpty { return nil }
            let drawing = (f["drawing"] as? String).flatMap { Drawings.all[$0] != nil ? $0 : nil }
            let mood = (f["mood"] as? String).flatMap { drawing != nil && ["awake", "happy", "asleep"].contains($0) ? $0 : nil }
            return Face(name: String(((f["name"] as? String) ?? "").prefix(60)), letter: letter, hue: String(((f["hue"] as? String) ?? "").prefix(20)),
                        drawing: drawing, mood: mood)
        }
    }

    /// The colour of each ready-made aisle, for a home whose server does not say it yet.
    static let aisleHues = ["produce": "green", "bakery": "orange", "dairy": "blue", "meat": "red", "pantry": "yellow", "frozen": "cyan",
                            "drinks": "teal", "household": "violet", "personal": "pink"]

    struct Other: Equatable, Identifiable {
        var id: String
        var name: String
    }

    struct Notice: Equatable {
        var text: String
        var undo: Bool
        var n: Int
    }

    var title: String
    var left: String
    var home = ""
    var faces: [Face] = []
    var sections: [Section]
    var ticked: [Item]
    var lists: [Other]
    var notice: Notice?
    var words: [String: String]
    var me: Face? = nil
    /// Whether the sky is the evening's; `nil` when the home has a picture of its own.
    var evening: Bool? = nil

    /// The page's view, checked and cut to size; `nil` when it is not one.
    static func parse(_ json: String) -> ShoppingShown? {
        guard let data = json.data(using: .utf8), let o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let title = o["title"] as? String
        else { return nil }
        func cut(_ v: Any?, _ n: Int) -> String { String(((v as? String) ?? "").prefix(n)) }
        func items(_ v: Any?) -> [Item] {
            ((v as? [[String: Any]]) ?? []).prefix(500).compactMap { i in
                let id = cut(i["id"], 200), name = cut(i["name"], 200)
                if id.isEmpty || name.trimmingCharacters(in: .whitespaces).isEmpty { return nil }
                let detail = cut(i["detail"], 60), whose = cut(i["whose"], 120), claim = cut(i["claim"], 60)
                return Item(id: id, name: name, detail: detail.isEmpty ? nil : detail,
                            drawing: (i["drawing"] as? String).flatMap { $0.hasPrefix("food-") && Drawings.all[$0] != nil ? $0 : nil },
                            face: Face.parse(i["face"]), whose: whose.isEmpty ? nil : whose, claim: claim.isEmpty ? nil : claim)
            }
        }
        let sections = ((o["sections"] as? [[String: Any]]) ?? []).prefix(50).enumerated().map { n, s -> Section in
            let hue = (s["hue"] as? String).flatMap { Places.isId($0) ? $0 : nil } ?? aisleHues[cut(s["aisle"], 20)] ?? "slate"
            return Section(id: n, name: cut(s["name"], 60).isEmpty ? nil : cut(s["name"], 60), items: items(s["items"]), hue: hue)
        }
        let lists = ((o["lists"] as? [[String: Any]]) ?? []).prefix(50).compactMap { l -> Other? in
            let id = cut(l["id"], 200)
            return id.isEmpty ? nil : Other(id: id, name: cut(l["name"], 60))
        }
        let notice = (o["notice"] as? [String: Any]).map {
            Notice(text: cut($0["text"], 200), undo: $0["undo"] as? Bool == true, n: $0["n"] as? Int ?? 0)
        }
        var words: [String: String] = [:]
        for key in ["add", "ticked", "empty", "undo", "edit", "shopping"] { words[key] = cut((o["words"] as? [String: Any])?[key], 60) }
        let faces = ((o["faces"] as? [Any]) ?? []).prefix(6).compactMap { Face.parse($0) }
        return ShoppingShown(title: String(title.prefix(60)), left: cut(o["left"], 60), home: cut(o["home"], 60), faces: Array(faces),
                             sections: Array(sections), ticked: items(o["ticked"]), lists: Array(lists), notice: notice, words: words,
                             me: Face.parse(o["me"]), evening: (o["scene"] as? [String: Any]).map { $0["evening"] as? Bool == true })
    }

    /// The script that tells the page what the person did.
    static func script(_ intent: [String: Any]) -> String? {
        guard let data = try? JSONSerialization.data(withJSONObject: intent), let json = String(data: data, encoding: .utf8) else { return nil }
        return "dispatchEvent(new CustomEvent('family-intent', { detail: \(json) }))"
    }
}

struct ShoppingScreen: View {
    let shown: ShoppingShown
    let colours: [String: UIColor]
    var hues: [String: Places.Hue] = [:]
    let send: ([String: Any]) -> Void
    @State private var line = ""
    /// All that is in the cart is shown, not only the last few.
    @State private var wide = false
    /// The thing under the finger.
    @State private var pressed: String?
    /// The sky is in sight behind the clock.
    @State private var sky = true
    @FocusState private var typing: Bool
    @Environment(\.colorScheme) private var scheme

    /// So many things of the cart are in sight before it is opened.
    private static let few = 3

    private func colour(_ name: String, _ fallback: String) -> Color { colours[name].map { Color(uiColor: $0) } ?? Color(fallback) }

    /// A thing with the colour of its aisle, and the aisle's name where it begins.
    private struct Tile {
        var item: ShoppingShown.Item
        var hue: String
        var aisle: String?
    }

    var body: some View {
        let page = colour("page", "LaunchBackground"), card = colour("bar", "Field"), ink = colour("ink", "Brand"),
            soft = colour("soft", "Line"), brand = colour("brand", "Brand"), link = colour("link", "Brand"), well = colour("well", "Field"),
            edge = colour("line", "Line")
        // One tile after the other, in the order of the store.
        let tiles = shown.sections.flatMap { s in s.items.enumerated().map { n, item in Tile(item: item, hue: s.hue, aisle: n == 0 ? s.name : nil) } }
        let columns = 3
        VStack(spacing: 0) {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    // The hills of the page's lists behind the title; over them, how much is left and who is using the app.
                    TitleView(title: shown.title, lead: shown.left, me: shown.me, hues: hues, ink: ink,
                              scene: shown.evening.map { SceneView(lit: nil, evening: $0, night: scheme == .dark, page: page, roof: brand) }, tall: 112)
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            chip(shown.words["shopping"] ?? shown.title, on: true, ink: ink, link: link, card: card, edge: edge) {}
                            ForEach(shown.lists) { l in
                                chip(l.name, on: false, ink: ink, link: link, card: card, edge: edge) { send(["kind": "open", "list": l.id]) }
                            }
                            chip(shown.words["edit"] ?? "", on: false, ink: ink, link: link, card: card, edge: edge) { send(["kind": "page"]) }
                        }
                        .padding(.horizontal, 16).padding(.top, 12).padding(.bottom, 8)
                    }
                    if tiles.isEmpty {
                        Text(shown.words["empty"] ?? "").foregroundColor(soft).frame(maxWidth: .infinity).padding(.vertical, 48)
                    }
                    ForEach(Array(stride(from: 0, to: tiles.count, by: columns)), id: \.self) { n in
                        row(Array(tiles[n ..< min(n + columns, tiles.count)]), columns: columns, ink: ink, card: card, well: well)
                    }
                }
                .padding(.bottom, 16)
            }
            .clockStrip(page, sky: $sky)
            .snack(shown.notice, undo: shown.words["undo"] ?? "", card: card, edge: edge, ink: ink, link: link) { send(["kind": "undo"]) }
            if !shown.ticked.isEmpty { cart(ink: ink, card: card, well: well, brand: brand) }
            TextField(shown.words["add"] ?? "", text: $line)
                .focused($typing)
                .submitLabel(.send)
                .font(.system(size: 17))
                .padding(.horizontal, 22)
                .frame(height: 52)
                .background(Capsule().fill(card))
                .overlay(Capsule().strokeBorder(edge))
                .foregroundColor(ink)
                .padding(.horizontal, 16).padding(.vertical, 10)
                .onSubmit {
                    let text = line.trimmingCharacters(in: .whitespacesAndNewlines)
                    if !text.isEmpty { send(["kind": "add", "line": text]) }
                    line = ""
                    typing = true
                }
        }
        .background(page.ignoresSafeArea())
    }

    private func chip(_ label: String, on: Bool, ink: Color, link: Color, card: Color, edge: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(label).font(.system(size: 16)).foregroundColor(on ? link : ink)
                .padding(.horizontal, 18).frame(minHeight: 44)
                .background(Capsule().fill(on ? colour("tint", "Tint") : card))
                .overlay(Capsule().strokeBorder(on ? link : edge))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    /// The tiles of a row, of the same height, and over them the names of the aisles that begin there.
    private func row(_ some: [Tile], columns: Int, ink: Color, card: Color, well: Color) -> some View {
        VStack(spacing: 6) {
            if some.contains(where: { $0.aisle != nil }) {
                HStack(alignment: .bottom, spacing: 8) {
                    ForEach(0 ..< columns, id: \.self) { n in
                        let name = n < some.count ? some[n].aisle : nil
                        Text(name ?? "").font(.system(size: 14, weight: .semibold)).foregroundColor(ink)
                            .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 4)
                            .accessibilityAddTraits(.isHeader).accessibilityHidden(name == nil)
                            // Each name is read before its own tiles.
                            .accessibilitySortPriority(Double(2 * (columns - n) + 1))
                    }
                }
                .padding(.top, 10)
            }
            HStack(spacing: 8) {
                ForEach(0 ..< columns, id: \.self) { n in
                    if n < some.count {
                        tile(some[n], ink: ink, card: card, well: well).accessibilitySortPriority(Double(2 * (columns - n)))
                    } else {
                        Color.clear.frame(maxWidth: .infinity, maxHeight: 1)
                    }
                }
            }
            .fixedSize(horizontal: false, vertical: true)
        }
        .padding(.horizontal, 16).padding(.bottom, 8)
        .accessibilityElement(children: .contain)
    }

    /// The drawing of a thing, or its first letter when nobody drew it.
    @ViewBuilder private func thing(_ item: ShoppingShown.Item, size: CGFloat, ink: Color, ground: Color) -> some View {
        if let drawing = item.drawing {
            DrawingView(names: [drawing]).frame(width: size, height: size)
        } else {
            Text(item.name.prefix(1).uppercased()).font(Kit.display(size * 0.42)).foregroundColor(ink)
                .frame(width: size, height: size).background(Circle().fill(ground)).accessibilityHidden(true)
        }
    }

    private func capital(_ name: String) -> String { name.prefix(1).uppercased() + name.dropFirst() }

    private func tick(_ item: ShoppingShown.Item, _ on: Bool) {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        send(["kind": "tick", "id": item.id, "on": on])
    }

    /// A thing to take, on the colour of its aisle: a tap puts it in the cart, holding it says who gets it.
    @ViewBuilder private func tile(_ t: Tile, ink: Color, card: Color, well: Color) -> some View {
        let words = [t.item.name, t.item.detail, t.item.whose].compactMap { $0 }.joined(separator: ", ")
        if let claim = t.item.claim {
            // Not a button: it would also take the thing when the finger that held it lets go.
            picture(t, ink: ink, card: card, well: well)
                .contentShape(Rectangle())
                .scaleEffect(pressed == t.item.id ? 0.96 : 1)
                .onTapGesture { tick(t.item, true) }
                .onLongPressGesture(minimumDuration: 0.5, maximumDistance: 10, perform: { hold(t.item) },
                                    onPressingChanged: { pressed = $0 ? t.item.id : nil })
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(words)
                .accessibilityAddTraits(.isButton)
                .accessibilityAction { tick(t.item, true) }
                .accessibilityAction(named: Text(claim)) { hold(t.item) }
        } else {
            Button { tick(t.item, true) } label: { picture(t, ink: ink, card: card, well: well) }
                .buttonStyle(Press())
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(words)
                .accessibilityAddTraits(.isButton)
        }
    }

    private func hold(_ item: ShoppingShown.Item) {
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        send(["kind": "claim", "id": item.id])
    }

    private func picture(_ t: Tile, ink: Color, card: Color, well: Color) -> some View {
        VStack(spacing: 6) {
            thing(t.item, size: 54, ink: ink, ground: card)
            VStack(spacing: 1) {
                Text(capital(t.item.name)).font(.system(size: 16, weight: .medium))
                if let detail = t.item.detail { Text(detail).font(.system(size: 14)) }
            }
            .foregroundColor(ink).multilineTextAlignment(.center).frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .padding(.horizontal, 8).padding(.top, 12).padding(.bottom, 10)
        .frame(maxWidth: .infinity, minHeight: 124, maxHeight: .infinity)
        .background(RoundedRectangle(cornerRadius: 24).fill(hues[t.hue].map { Color(uiColor: $0.ground) } ?? well))
        .overlay(alignment: .topTrailing) {
            if let face = t.item.face { FaceDot(face: face, hues: hues, ring: card, well: well, ink: ink, size: 32).padding(5) }
        }
    }

    /// What is in the cart stays in sight while the list scrolls; a tap puts a thing back.
    private func cart(ink: Color, card: Color, well: Color, brand: Color) -> some View {
        let more = shown.ticked.count > Self.few
        let open = wide && more
        return VStack(spacing: 8) {
            HStack(spacing: 4) {
                Button { if more { wide.toggle() } } label: {
                    HStack(spacing: 8) {
                        Text("\(shown.ticked.count)").font(Kit.display(28))
                        Text(shown.words["ticked"] ?? "").font(.system(size: 14)).multilineTextAlignment(.leading).lineLimit(2)
                        Spacer(minLength: 0)
                    }
                    .foregroundColor(Kit.on(colours["brand"])).padding(.horizontal, 8).frame(minHeight: 48).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("\(shown.ticked.count) \(shown.words["ticked"] ?? "")")
                .accessibilityAddTraits(more ? .isButton : .isStaticText)
                if !open { ForEach(shown.ticked.suffix(Self.few)) { item in back(item, named: false, ink: ink, card: card, well: well).frame(width: 48) } }
            }
            if open {
                ScrollView {
                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)], spacing: 8) {
                        ForEach(shown.ticked) { item in back(item, named: true, ink: ink, card: card, well: well) }
                    }
                }
                .frame(height: min(224, CGFloat((shown.ticked.count + 1) / 2) * 56 - 8))
            }
        }
        .padding(.horizontal, 12).padding(.vertical, 8)
        .background(RoundedRectangle(cornerRadius: 24).fill(brand))
        .padding(.horizontal, 16).padding(.top, 8)
    }

    private func back(_ item: ShoppingShown.Item, named: Bool, ink: Color, card: Color, well: Color) -> some View {
        Button { tick(item, false) } label: {
            HStack(spacing: 8) {
                thing(item, size: 36, ink: ink, ground: well)
                if named {
                    Text(capital(item.name)).font(.system(size: 15)).foregroundColor(ink).lineLimit(1)
                    Spacer(minLength: 0)
                }
            }
            .padding(.leading, 6).padding(.trailing, named ? 10 : 6)
            .frame(maxWidth: .infinity, minHeight: 48)
            .background(RoundedRectangle(cornerRadius: 16).fill(card))
        }
        .buttonStyle(Press())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(item.name)
        .accessibilityAddTraits([.isButton, .isSelected])
    }
}
