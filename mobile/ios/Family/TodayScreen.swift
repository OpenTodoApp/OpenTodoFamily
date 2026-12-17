import SwiftUI
import UIKit

/// Today, drawn by the app on an iPhone (OpenSpec change native-today): the chores of the day in OpenTodo's shape and
/// Family's character. The page is the engine: it sends what to show, in words, and this sends back what the person did.
/// No chore semantics here.
struct TodayShown: Equatable {
    struct Row: Equatable, Identifiable {
        var id: String
        var name: String
        var below: String?
        var picture: ShoppingShown.Picture?
        var face: ShoppingShown.Face?
        var tick: Bool
    }

    struct Group: Equatable, Identifiable {
        var id: Int
        var name: String
        var take: Bool
        var rows: [Row]
    }

    struct Done: Equatable, Identifiable {
        var id: Int
        var name: String
        var face: ShoppingShown.Face?
    }

    struct Brief: Equatable, Identifiable {
        var id: Int
        var above: String
        var text: String
    }

    var title: String
    var lead: String
    var home: String
    var faces: [ShoppingShown.Face]
    var day: [Brief]
    var groups: [Group]
    var done: [Done]
    var notice: ShoppingShown.Notice?
    var words: [String: String]

    /// The SF Symbols that draw the chore pictures, by the names the page gives them.
    static let pictures = ["utensils": "fork.knife", "utensils-crossed": "dishwasher", "washing-machine": "washer", "shirt": "tshirt",
                           "trash-2": "trash", "sprout": "leaf", "flower-2": "camera.macro", "paw-print": "pawprint",
                           "bed-double": "bed.double", "toy-brick": "puzzlepiece", "backpack": "backpack", "book-open": "book",
                           "bath": "bathtub", "brush-cleaning": "bubbles.and.sparkles", "chef-hat": "frying.pan",
                           "refrigerator": "refrigerator", "shopping-cart": "cart", "car": "car", "package": "shippingbox"]

    /// The page's view, checked and cut to size; `nil` when it is not one.
    static func parse(_ json: String) -> TodayShown? {
        guard let data = json.data(using: .utf8), let o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let title = o["title"] as? String
        else { return nil }
        func cut(_ v: Any?, _ n: Int) -> String { String(((v as? String) ?? "").prefix(n)) }
        func list(_ v: Any?, _ most: Int) -> [[String: Any]] { Array(((v as? [[String: Any]]) ?? []).prefix(most)) }
        func face(_ v: Any?) -> ShoppingShown.Face? {
            guard let f = v as? [String: Any] else { return nil }
            let letter = cut(f["letter"], 2)
            return letter.trimmingCharacters(in: .whitespaces).isEmpty ? nil : ShoppingShown.Face(name: cut(f["name"], 60), letter: letter, hue: cut(f["hue"], 20))
        }
        let groups = list(o["groups"], 10).enumerated().map { n, g -> Group in
            let rows = list(g["rows"], 300).compactMap { r -> Row? in
                let id = cut(r["id"], 200), name = cut(r["name"], 200)
                if id.isEmpty || name.trimmingCharacters(in: .whitespaces).isEmpty { return nil }
                let p = r["picture"] as? [String: Any]
                let picture = ShoppingShown.Picture(key: cut(p?["key"], 20), hue: cut(p?["hue"], 20))
                let known = pictures[picture.key] != nil && Places.isId(picture.hue)
                let below = cut(r["below"], 120)
                return Row(id: id, name: name, below: below.isEmpty ? nil : below, picture: known ? picture : nil, face: face(r["face"]),
                           tick: r["tick"] as? Bool == true)
            }
            return Group(id: n, name: cut(g["name"], 60), take: g["take"] as? Bool == true, rows: rows)
        }.filter { !$0.rows.isEmpty }
        let done = list(o["done"], 100).enumerated().compactMap { n, d -> Done? in
            let name = cut(d["name"], 200)
            return name.trimmingCharacters(in: .whitespaces).isEmpty ? nil : Done(id: n, name: name, face: face(d["face"]))
        }
        let day = list(o["day"], 3).enumerated().compactMap { n, b -> Brief? in
            let text = cut(b["text"], 120)
            let above = ((b["above"] as? [Any]) ?? []).prefix(4).compactMap { $0 as? String }.filter { !$0.isEmpty }.joined(separator: " · ")
            return text.trimmingCharacters(in: .whitespaces).isEmpty ? nil : Brief(id: n, above: String(above.prefix(80)), text: text)
        }
        let notice = (o["notice"] as? [String: Any]).map {
            ShoppingShown.Notice(text: cut($0["text"], 200), undo: $0["undo"] as? Bool == true, n: $0["n"] as? Int ?? 0)
        }
        var words: [String: String] = [:]
        for key in ["take", "done", "empty", "undo", "day"] { words[key] = cut((o["words"] as? [String: Any])?[key], 60) }
        return TodayShown(title: String(title.prefix(60)), lead: cut(o["lead"], 80), home: cut(o["home"], 60),
                          faces: list(o["faces"], 6).compactMap { face($0) }, day: day, groups: groups, done: done, notice: notice, words: words)
    }
}

struct TodayScreen: View {
    let shown: TodayShown
    let colours: [String: UIColor]
    var hues: [String: Places.Hue] = [:]
    let send: ([String: Any]) -> Void
    @State private var notice: ShoppingShown.Notice?

    private func colour(_ name: String, _ fallback: String) -> Color { colours[name].map { Color(uiColor: $0) } ?? Color(fallback) }

    var body: some View {
        let page = colour("page", "LaunchBackground"), card = colour("bar", "Field"), ink = colour("ink", "Brand"),
            soft = colour("soft", "Line"), brand = colour("brand", "Brand"), link = colour("link", "Brand"), well = colour("well", "Field"),
            edge = colour("line", "Line")
        let warm = hues["orange"].map { Color(uiColor: $0.ink) } ?? brand
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 8) {
                    Image("Logo").resizable().frame(width: 22, height: 22).accessibilityHidden(true)
                    Text(shown.home).font(.system(size: 14, weight: .semibold)).foregroundColor(ink).lineLimit(1)
                    Spacer(minLength: 8)
                    FaceStack(faces: shown.faces, hues: hues, ring: page, well: well, ink: ink)
                }
                .padding(.horizontal, 20).padding(.top, 12).padding(.bottom, 8)
                Text(shown.title).font(.system(size: 28, weight: .bold)).tracking(-0.7).foregroundColor(ink)
                    .padding(.horizontal, 20).accessibilityAddTraits(.isHeader)
                Text(shown.lead).font(.system(size: 15)).foregroundColor(soft).padding(.horizontal, 20).padding(.top, 2).padding(.bottom, 12)
                // What else the day has, in one card; tapped, the page's Today with all of it.
                Button { send(["kind": "page"]) } label: {
                    HStack(spacing: 12) {
                        if shown.day.isEmpty {
                            Text(shown.words["day"] ?? "").font(.system(size: 16)).foregroundColor(ink).frame(maxWidth: .infinity, alignment: .leading)
                        }
                        ForEach(shown.day) { b in
                            if b.id > 0 { edge.frame(width: 1) }
                            VStack(alignment: .leading, spacing: 2) {
                                Text(b.above).font(.system(size: 12.5, weight: .semibold)).foregroundColor(link).lineLimit(1)
                                Text(b.text).font(.system(size: 16, weight: .semibold)).foregroundColor(ink).lineLimit(2)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        Image(systemName: "chevron.right").font(.system(size: 14, weight: .semibold)).foregroundColor(soft)
                    }
                    .padding(.leading, 20).padding(.trailing, 14).padding(.vertical, 14)
                    .frame(minHeight: 56)
                    .background(RoundedRectangle(cornerRadius: 16).fill(card).shadow(color: .black.opacity(0.06), radius: 10, y: 3))
                }
                .buttonStyle(.plain)
                .padding(.horizontal, 16).padding(.bottom, 8)
                if shown.groups.isEmpty {
                    Text(shown.words["empty"] ?? "").foregroundColor(soft).frame(maxWidth: .infinity).padding(.vertical, 40)
                }
                ForEach(shown.groups) { group in
                    header(group.name, group.rows.count, ink: ink, soft: soft, well: well)
                    box(edge: edge, card: card, ids: group.rows.map(\.id)) { n in
                        row(group.rows[n], takes: group.take, ink: ink, soft: soft, card: card, well: well, link: link)
                    }
                }
                if !shown.done.isEmpty {
                    header(shown.words["done"] ?? "", shown.done.count, ink: ink, soft: soft, well: well)
                    box(edge: edge, card: card, ids: shown.done.map { "\($0.id)" }) { n in
                        let d = shown.done[n]
                        HStack(spacing: 24) {
                            Ring(done: true, soft: soft, card: card)
                            Text(d.name).font(.system(size: 15)).foregroundColor(soft).strikethrough().frame(maxWidth: .infinity, alignment: .leading)
                            if let face = d.face { FaceDot(face: face, hues: hues, ring: card, well: well, ink: ink, size: 26) }
                        }
                        .padding(.leading, 12).padding(.trailing, 14).frame(minHeight: 48)
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel([d.name, d.face?.name].compactMap { $0 }.joined(separator: ", "))
                    }
                }
            }
            .padding(.bottom, 32)
        }
        .background(Glow(page: page, one: brand, two: warm))
        .overlay(alignment: .bottom) {
            if let notice {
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
                .padding(.horizontal, 16).padding(.bottom, 16)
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

    private func header(_ name: String, _ count: Int, ink: Color, soft: Color, well: Color) -> some View {
        HStack(spacing: 8) {
            Text(name).font(.system(size: 14, weight: .semibold)).foregroundColor(ink).accessibilityAddTraits(.isHeader)
            Text("\(count)").font(.system(size: 12, weight: .medium)).foregroundColor(soft).padding(.horizontal, 7)
                .frame(minWidth: 20, minHeight: 20).background(Capsule().fill(well)).accessibilityHidden(true)
        }
        .frame(minHeight: 44)
        .padding(.leading, 24).padding(.trailing, 20).padding(.top, 6)
    }

    private func box<Content: View>(edge: Color, card: Color, ids: [String], @ViewBuilder content: @escaping (Int) -> Content) -> some View {
        VStack(spacing: 0) {
            ForEach(Array(ids.enumerated()), id: \.offset) { n, _ in
                if n > 0 { edge.frame(height: 1).padding(.leading, 60) }
                content(n)
            }
        }
        .background(RoundedRectangle(cornerRadius: 16).fill(card))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.06), radius: 10, y: 3)
        .padding(.horizontal, 16).padding(.top, 2).padding(.bottom, 8)
    }

    private func row(_ r: TodayShown.Row, takes: Bool, ink: Color, soft: Color, card: Color, well: Color, link: Color) -> some View {
        HStack(spacing: 0) {
            // OpenTodo's check, ticked by the page; a chore of the next days has none.
            if r.tick {
                Button { send(["kind": "tick", "id": r.id, "on": true]) } label: {
                    Ring(done: false, soft: soft, card: card).frame(width: 48, height: 60).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(r.name)
                .accessibilityAddTraits(.isButton)
            } else {
                Spacer().frame(width: 20)
            }
            Button { send(["kind": "chore", "id": r.id]) } label: {
                VStack(alignment: .leading, spacing: 2) {
                    Text(r.name).font(.system(size: 16)).foregroundColor(ink)
                    if let below = r.below { Text(below).font(.system(size: 13)).foregroundColor(soft) }
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 8).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel([r.name, r.below, r.face?.name].compactMap { $0 }.joined(separator: ", "))
            .accessibilityAddTraits(.isButton)
            if takes {
                Button(shown.words["take"] ?? "") { send(["kind": "take", "id": r.id]) }
                    .font(.system(size: 13.5, weight: .semibold)).foregroundColor(link)
                    .padding(.horizontal, 12).frame(minHeight: 36)
                    .background(Capsule().fill(hues["green"].map { Color(uiColor: $0.ground) } ?? well))
                    .padding(.trailing, 8)
                    .accessibilityLabel("\(shown.words["take"] ?? ""): \(r.name)")
            }
            if let face = r.face { FaceDot(face: face, hues: hues, ring: card, well: well, ink: ink, size: 26).padding(.trailing, 8) }
            // Family's chore picture, in the colour of whose it is.
            if let picture = r.picture, let symbol = TodayShown.pictures[picture.key], let hue = hues[picture.hue] {
                Image(systemName: symbol).font(.system(size: 16, weight: .medium)).foregroundColor(Color(uiColor: hue.ink))
                    .frame(width: 36, height: 36).background(RoundedRectangle(cornerRadius: 11).fill(Color(uiColor: hue.ground)))
                    .accessibilityHidden(true)
            }
        }
        .padding(.trailing, 12)
        .frame(minHeight: 60)
    }
}

/// OpenTodo's check: a 24 pt ring, filled with the mark when done.
struct Ring: View {
    let done: Bool
    let soft: Color
    let card: Color

    var body: some View {
        ZStack {
            Circle().fill(done ? soft : Color.clear)
            Circle().strokeBorder(soft, lineWidth: 2)
            if done { Image(systemName: "checkmark").font(.system(size: 11, weight: .bold)).foregroundColor(card) }
        }
        .frame(width: 24, height: 24)
        .accessibilityHidden(true)
    }
}

/// A face: the first letter of a name on that person's colour.
struct FaceDot: View {
    let face: ShoppingShown.Face
    let hues: [String: Places.Hue]
    let ring: Color
    let well: Color
    let ink: Color
    var size: CGFloat = 28

    var body: some View {
        let hue = hues[face.hue]
        Text(face.letter).font(.system(size: size * 0.4, weight: .semibold))
            .foregroundColor(hue.map { Color(uiColor: $0.ink) } ?? ink)
            .frame(width: size, height: size)
            .background(Circle().fill(hue.map { Color(uiColor: $0.ground) } ?? well))
            .overlay(Circle().stroke(ring, lineWidth: 2))
            .accessibilityHidden(true)
    }
}

/// Family's faces, overlapping a little, read out as their names.
struct FaceStack: View {
    let faces: [ShoppingShown.Face]
    let hues: [String: Places.Hue]
    let ring: Color
    let well: Color
    let ink: Color

    var body: some View {
        HStack(spacing: -7) {
            ForEach(Array(faces.enumerated()), id: \.offset) { _, face in FaceDot(face: face, hues: hues, ring: ring, well: well, ink: ink) }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(faces.map(\.name).joined(separator: ", "))
    }
}

/// OpenTodo's glow at the top of a page, in the home's colour and a warm one of Family's.
struct Glow: View {
    let page: Color
    let one: Color
    let two: Color

    var body: some View {
        ZStack(alignment: .top) {
            page
            GeometryReader { g in
                ZStack {
                    RadialGradient(colors: [one.opacity(0.22), .clear], center: UnitPoint(x: 0.12, y: 0), startRadius: 0, endRadius: g.size.width * 0.75)
                    RadialGradient(colors: [two.opacity(0.13), .clear], center: UnitPoint(x: 0.95, y: 0.08), startRadius: 0, endRadius: g.size.width * 0.75)
                }
            }
            .frame(height: 352)
        }
        .ignoresSafeArea()
    }
}
