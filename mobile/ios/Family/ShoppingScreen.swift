import SwiftUI
import UIKit

/// Shopping, drawn by the app on an iPhone (OpenSpec change native-shopping): big rows for one hand, the field at the
/// thumb. The page is the engine: it sends what to show, in words, and this sends back what the person did, as an intent.
/// No list semantics here.
struct ShoppingShown: Equatable {
    struct Item: Equatable, Identifiable {
        var id: String
        var name: String
        var detail: String?
    }

    struct Section: Equatable, Identifiable {
        var id: Int
        var name: String?
        var items: [Item]
        /// A ready-made aisle's key, such as "produce", and the name of its hue.
        var picture: Picture?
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

    /// The colour of each ready-made aisle.
    static let aisleHues = ["produce": "green", "bakery": "yellow", "dairy": "blue", "meat": "red", "pantry": "orange", "frozen": "cyan",
                            "drinks": "teal", "household": "violet", "personal": "pink"]

    /// The SF Symbols that draw the ready-made aisles.
    static let aisles = ["produce": "carrot", "bakery": "birthday.cake", "dairy": "drop", "meat": "fork.knife", "pantry": "shippingbox",
                         "frozen": "snowflake", "drinks": "cup.and.saucer", "household": "sparkles", "personal": "shower"]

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
                let detail = cut(i["detail"], 60)
                return Item(id: id, name: name, detail: detail.isEmpty ? nil : detail)
            }
        }
        let sections = ((o["sections"] as? [[String: Any]]) ?? []).prefix(50).enumerated().map { n, s -> Section in
            let key = cut(s["aisle"], 20)
            return Section(id: n, name: cut(s["name"], 60).isEmpty ? nil : cut(s["name"], 60), items: items(s["items"]),
                           picture: aisleHues[key].map { Picture(key: key, hue: $0) })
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
                             sections: Array(sections), ticked: items(o["ticked"]), lists: Array(lists), notice: notice, words: words)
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
    @State private var notice: ShoppingShown.Notice?
    @FocusState private var typing: Bool

    private func colour(_ name: String, _ fallback: String) -> Color { colours[name].map { Color(uiColor: $0) } ?? Color(fallback) }

    var body: some View {
        let page = colour("page", "LaunchBackground"), card = colour("bar", "Field"), ink = colour("ink", "Brand"),
            soft = colour("soft", "Line"), brand = colour("brand", "Brand"), link = colour("link", "Brand"), well = colour("well", "Field"),
            edge = colour("line", "Line")
        let warm = hues["orange"].map { Color(uiColor: $0.ink) } ?? brand
        VStack(spacing: 0) {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    // The home: its mark and name, and the faces of who lives there.
                    HStack(spacing: 8) {
                        Image("Logo").resizable().frame(width: 22, height: 22).accessibilityHidden(true)
                        Text(shown.home).font(.system(size: 14, weight: .semibold)).foregroundColor(ink).lineLimit(1)
                        Spacer(minLength: 8)
                        faces(page: page, well: well, ink: ink)
                    }
                    .padding(.horizontal, 20).padding(.top, 12).padding(.bottom, 8)
                    Text(shown.title).font(.system(size: 28, weight: .bold)).tracking(-0.7).foregroundColor(ink)
                        .padding(.horizontal, 20).accessibilityAddTraits(.isHeader)
                    if !shown.left.isEmpty {
                        Text(shown.left).font(.system(size: 15)).foregroundColor(soft).padding(.horizontal, 20).padding(.top, 2)
                    }
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 6) {
                            chip(shown.words["shopping"] ?? shown.title, on: true, ink: ink, soft: soft, well: well, line: edge) {}
                            ForEach(shown.lists) { l in
                                chip(l.name, on: false, ink: ink, soft: soft, well: well, line: edge) { send(["kind": "open", "list": l.id]) }
                            }
                            chip(shown.words["edit"] ?? "", on: false, ink: ink, soft: soft, well: well, line: edge) { send(["kind": "page"]) }
                        }
                        .padding(.horizontal, 20).padding(.top, 12).padding(.bottom, 4)
                    }
                    if shown.sections.allSatisfy({ $0.items.isEmpty }) {
                        Text(shown.words["empty"] ?? "").foregroundColor(soft).frame(maxWidth: .infinity).padding(.vertical, 48)
                    }
                    // As OpenTodo's lists: each aisle a card of rows, its name and count above it.
                    ForEach(shown.sections) { section in
                        if !section.items.isEmpty {
                            if let name = section.name {
                                header(name, section.items.count, section.picture, ink: ink, soft: soft, well: well)
                            } else {
                                Spacer().frame(height: 12)
                            }
                            group(section.items, ticked: false, ink: ink, soft: soft, card: card, well: well, edge: edge)
                        }
                    }
                    if !shown.ticked.isEmpty {
                        header(shown.words["ticked"] ?? "", shown.ticked.count, nil, ink: ink, soft: soft, well: well)
                        group(shown.ticked, ticked: true, ink: ink, soft: soft, card: card, well: well, edge: edge)
                    }
                }
                .padding(.bottom, 24)
            }
            TextField(shown.words["add"] ?? "", text: $line)
                .focused($typing)
                .submitLabel(.send)
                .font(.system(size: 17))
                .padding(.horizontal, 16)
                .frame(height: 52)
                .background(RoundedRectangle(cornerRadius: 16).fill(card))
                .overlay(RoundedRectangle(cornerRadius: 16).stroke(edge))
                .foregroundColor(ink)
                .padding(.horizontal, 16).padding(.vertical, 10)
                .onSubmit {
                    let text = line.trimmingCharacters(in: .whitespacesAndNewlines)
                    if !text.isEmpty { send(["kind": "add", "line": text]) }
                    line = ""
                    typing = true
                }
        }
        // OpenTodo's glow at the top, in the home's colour and a warm one of Family's.
        .background(
            ZStack(alignment: .top) {
                page
                GeometryReader { g in
                    ZStack {
                        RadialGradient(colors: [brand.opacity(0.22), .clear], center: UnitPoint(x: 0.12, y: 0), startRadius: 0,
                                       endRadius: g.size.width * 0.75)
                        RadialGradient(colors: [warm.opacity(0.13), .clear], center: UnitPoint(x: 0.95, y: 0.08), startRadius: 0,
                                       endRadius: g.size.width * 0.75)
                    }
                }
                .frame(height: 352)
            }
            .ignoresSafeArea()
        )
        .overlay(alignment: .bottom) {
            if let notice {
                // OpenTodo's undo toast.
                HStack {
                    Text(notice.text).font(.system(size: 14)).foregroundColor(ink).frame(maxWidth: .infinity, alignment: .leading)
                    if notice.undo {
                        Button(shown.words["undo"] ?? "") {
                            send(["kind": "undo"])
                            self.notice = nil
                        }
                        .font(.system(size: 14, weight: .semibold)).foregroundColor(link).padding(.horizontal, 12).frame(minHeight: 44)
                    }
                }
                .padding(.leading, 14).padding(.trailing, 4).padding(.vertical, 2)
                .background(RoundedRectangle(cornerRadius: 8).fill(card).shadow(color: .black.opacity(0.12), radius: 6, y: 2))
                .overlay(RoundedRectangle(cornerRadius: 8).stroke(edge))
                .padding(.horizontal, 16).padding(.bottom, 84)
                .accessibilityElement(children: .contain)
            }
        }
        .onChange(of: shown.notice) { next in
            guard let next, next.n != notice?.n else { return }
            notice = next
            UIAccessibility.post(notification: .announcement, argument: next.text)
            DispatchQueue.main.asyncAfter(deadline: .now() + 7) { if notice?.n == next.n { notice = nil } }
        }
    }

    /// Family's faces, overlapping a little.
    private func faces(page: Color, well: Color, ink: Color) -> some View {
        FaceStack(faces: shown.faces, hues: hues, ring: page, well: well, ink: ink)
    }

    /// An aisle's name, with its picture in its hue when it is a ready-made one, and how many are in it.
    private func header(_ name: String, _ count: Int, _ picture: ShoppingShown.Picture?, ink: Color, soft: Color, well: Color) -> some View {
        HStack(spacing: 8) {
            if let picture, let symbol = ShoppingShown.aisles[picture.key], let hue = hues[picture.hue] {
                Image(systemName: symbol).font(.system(size: 12, weight: .semibold)).foregroundColor(Color(uiColor: hue.ink))
                    .frame(width: 24, height: 24).background(RoundedRectangle(cornerRadius: 8).fill(Color(uiColor: hue.ground)))
                    .accessibilityHidden(true)
            }
            Text(name).font(.system(size: 14, weight: .semibold)).foregroundColor(ink).accessibilityAddTraits(.isHeader)
            Text("\(count)").font(.system(size: 12, weight: .medium)).foregroundColor(soft).padding(.horizontal, 7)
                .frame(minWidth: 20, minHeight: 20).background(Capsule().fill(well)).accessibilityHidden(true)
        }
        .frame(minHeight: 44)
        .padding(.leading, 24).padding(.trailing, 20).padding(.top, 6)
    }

    private func group(_ items: [ShoppingShown.Item], ticked: Bool, ink: Color, soft: Color, card: Color, well: Color, edge: Color) -> some View {
        VStack(spacing: 0) {
            ForEach(Array(items.enumerated()), id: \.element.id) { n, item in
                if n > 0 { edge.frame(height: 1).padding(.leading, 60) }
                row(item, ticked: ticked, ink: ink, soft: soft, card: card, well: well)
            }
        }
        .background(RoundedRectangle(cornerRadius: 16).fill(card))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.06), radius: 10, y: 3)
        .padding(.horizontal, 16).padding(.top, 2).padding(.bottom, 8)
    }

    private func chip(_ label: String, on: Bool, ink: Color, soft: Color, well: Color, line: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(label).font(.system(size: 14, weight: on ? .semibold : .medium)).foregroundColor(on ? ink : soft)
                .padding(.horizontal, 12).frame(minHeight: 40)
                .background(RoundedRectangle(cornerRadius: 6).fill(on ? well : Color.clear))
                .overlay(RoundedRectangle(cornerRadius: 6).stroke(on ? Color.clear : line))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func row(_ item: ShoppingShown.Item, ticked: Bool, ink: Color, soft: Color, card: Color, well: Color) -> some View {
        Button {
            send(["kind": "tick", "id": item.id, "on": !ticked])
        } label: {
            HStack(spacing: 24) {
                // OpenTodo's check: a 24 pt ring, filled with the mark when done.
                ZStack {
                    Circle().fill(ticked ? soft : Color.clear)
                    Circle().strokeBorder(soft, lineWidth: 2)
                    if ticked { Image(systemName: "checkmark").font(.system(size: 11, weight: .bold)).foregroundColor(card) }
                }
                .frame(width: 24, height: 24)
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.name).font(.system(size: 16)).foregroundColor(ticked ? soft : ink).strikethrough(ticked)
                    if let detail = item.detail { Text(detail).font(.system(size: 13)).foregroundColor(soft) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(.leading, 12).padding(.trailing, 16).padding(.vertical, 8)
            .frame(minHeight: 56)
            .contentShape(Rectangle())
        }
        .buttonStyle(Press(color: well))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel([item.name, item.detail].compactMap { $0 }.joined(separator: ", "))
        .accessibilityAddTraits(ticked ? [.isButton, .isSelected] : .isButton)
    }
}

/// The `selected` fill while pressed, as OpenTodo's rows.
private struct Press: ButtonStyle {
    let color: Color
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.background(configuration.isPressed ? color : Color.clear)
    }
}
