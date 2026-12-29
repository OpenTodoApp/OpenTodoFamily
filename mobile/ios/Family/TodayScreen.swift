import SwiftUI
import UIKit

/// Today, drawn by the app on an iPhone (OpenSpec changes native-today and native-house-of-rooms): the chores of the day in the
/// web app's look, with its house, faces and drawings. The page is the engine: it sends what to show, in words, and this sends back what the person did.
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
        /// Mine: large tiles in my full colour.
        var mine = false
        /// A card for each person, which opens their rows.
        var people = false
    }

    /// The house behind the title: the windows lit, and whether it is evening.
    struct Scene: Equatable {
        var lit: Int
        var evening: Bool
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
        /// Whose it is.
        var face: ShoppingShown.Face? = nil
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

    var me: ShoppingShown.Face? = nil
    var scene: Scene? = nil
    /// Instead of my tiles, once all mine are done.
    var calm: String? = nil

    /// The page's view, checked and cut to size; `nil` when it is not one.
    static func parse(_ json: String) -> TodayShown? {
        guard let data = json.data(using: .utf8), let o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let title = o["title"] as? String
        else { return nil }
        func cut(_ v: Any?, _ n: Int) -> String { String(((v as? String) ?? "").prefix(n)) }
        func list(_ v: Any?, _ most: Int) -> [[String: Any]] { Array(((v as? [[String: Any]]) ?? []).prefix(most)) }
        func face(_ v: Any?) -> ShoppingShown.Face? { ShoppingShown.Face.parse(v) }
        let groups = list(o["groups"], 10).enumerated().map { n, g -> Group in
            let rows = list(g["rows"], 300).compactMap { r -> Row? in
                let id = cut(r["id"], 200), name = cut(r["name"], 200)
                if id.isEmpty || name.trimmingCharacters(in: .whitespaces).isEmpty { return nil }
                let p = r["picture"] as? [String: Any]
                let picture = ShoppingShown.Picture(key: cut(p?["key"], 20), hue: cut(p?["hue"], 20))
                let known = Drawings.all["chore-\(picture.key)"] != nil && Places.isId(picture.hue)
                let below = cut(r["below"], 120)
                return Row(id: id, name: name, below: below.isEmpty ? nil : below, picture: known ? picture : nil, face: face(r["face"]),
                           tick: r["tick"] as? Bool == true)
            }
            return Group(id: n, name: cut(g["name"], 60), take: g["take"] as? Bool == true, rows: rows, mine: g["mine"] as? Bool == true, people: g["people"] as? Bool == true)
        }.filter { !$0.rows.isEmpty }
        let done = list(o["done"], 100).enumerated().compactMap { n, d -> Done? in
            let name = cut(d["name"], 200)
            return name.trimmingCharacters(in: .whitespaces).isEmpty ? nil : Done(id: n, name: name, face: face(d["face"]))
        }
        let day = list(o["day"], 4).enumerated().compactMap { n, b -> Brief? in
            let text = cut(b["text"], 120)
            let above = ((b["above"] as? [Any]) ?? []).prefix(4).compactMap { $0 as? String }.filter { !$0.isEmpty }.joined(separator: " · ")
            return text.trimmingCharacters(in: .whitespaces).isEmpty ? nil : Brief(id: n, above: String(above.prefix(80)), text: text, face: face(b["face"]))
        }
        let notice = (o["notice"] as? [String: Any]).map {
            ShoppingShown.Notice(text: cut($0["text"], 200), undo: $0["undo"] as? Bool == true, n: $0["n"] as? Int ?? 0)
        }
        var words: [String: String] = [:]
        for key in ["take", "done", "empty", "undo", "day"] { words[key] = cut((o["words"] as? [String: Any])?[key], 60) }
        let scene = (o["scene"] as? [String: Any]).map { Scene(lit: min(8, max(0, $0["lit"] as? Int ?? 0)), evening: $0["evening"] as? Bool == true) }
        let calm = cut(o["calm"], 80)
        return TodayShown(title: String(title.prefix(60)), lead: cut(o["lead"], 80), home: cut(o["home"], 60),
                          faces: list(o["faces"], 6).compactMap { face($0) }, day: day, groups: groups, done: done, notice: notice, words: words,
                          me: face(o["me"]), scene: scene, calm: calm.isEmpty ? nil : calm)
    }
}

struct TodayScreen: View {
    let shown: TodayShown
    let colours: [String: UIColor]
    var hues: [String: Places.Hue] = [:]
    let send: ([String: Any]) -> Void
    /// Whose rows are open among everyone else's; none chosen yet when `nil`, and closed by hand when empty.
    @State private var opened: String?
    /// The sky is in sight behind the clock.
    @State private var sky = true
    /// Mine ticked a moment ago, until the page sends the day again.
    @State private var ticked: Set<String> = []
    @Environment(\.colorScheme) private var scheme

    private func colour(_ name: String, _ fallback: String) -> Color { colours[name].map { Color(uiColor: $0) } ?? Color(fallback) }

    var body: some View {
        let page = colour("page", "LaunchBackground"), card = colour("bar", "Field"), ink = colour("ink", "Brand"),
            soft = colour("soft", "Line"), brand = colour("brand", "Brand"), link = colour("link", "Brand"), well = colour("well", "Field"),
            edge = colour("line", "Line")
        let night = scheme == .dark
        let me = shown.me.flatMap { hues[$0.hue] }
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0) {
                // The home behind the title, its windows lit as chores get done; over it, the day and who is using the app.
                TitleView(title: shown.title, lead: shown.lead, me: shown.me, hues: hues, ink: ink,
                          scene: shown.scene.map { SceneView(lit: $0.lit, evening: $0.evening, night: night, page: page, roof: brand) }, tall: 172)
                // What else the day has, a card each in the colour of whose it is; tapped, the page's Today with all of it.
                pairs(shown.day.isEmpty ? [TodayShown.Brief(id: 0, above: "", text: shown.words["day"] ?? "")] : shown.day) { b in
                    brief(b, ink: ink, soft: soft, card: card)
                }
                .padding(.top, 12)
                if shown.groups.isEmpty && shown.calm == nil {
                    Text(shown.words["empty"] ?? "").foregroundColor(soft).frame(maxWidth: .infinity).padding(.vertical, 40)
                }
                // Once all mine are done: a calm place to arrive at, in my colour.
                if let calm = shown.calm, let face = shown.me, let me {
                    HStack(spacing: 20) {
                        FaceDot(face: happy(face), hues: hues, size: 112, onFull: true)
                        Text(calm).font(Kit.display(28)).foregroundColor(Color(uiColor: me.onFull ?? me.ground)).accessibilityAddTraits(.isHeader)
                        Spacer(minLength: 0)
                    }
                    .padding(20)
                    .background(RoundedRectangle(cornerRadius: 32).fill(Color(uiColor: me.full ?? me.ink)))
                    .padding(.horizontal, 16).padding(.top, 16).padding(.bottom, 4)
                }
                ForEach(shown.groups) { group in
                    if group.mine, let me {
                        header(group.name, ink: ink, size: 24)
                        pairs(group.rows) { r in tile(r, me: me, brand: brand) }
                    } else if group.people {
                        header(group.name, ink: ink, size: 20)
                        // Everyone else at a glance: a card for each, and the rows of the one that is open. With only one of
                        // them there is nothing to choose, so theirs are open until they are closed.
                        let people = Self.byPerson(group.rows)
                        let open = opened ?? (people.count == 1 ? people[0].name : nil)
                        pairs(people) { p in person(p, open: p.name == open, ink: ink, card: card) }
                        if let theirs = people.first(where: { $0.name == open })?.rows {
                            box(card: card, edge: edge, ids: theirs.map(\.id)) { n in
                                row(theirs[n], takes: false, ink: ink, soft: soft, card: card, well: well)
                            }
                        }
                    } else {
                        header(group.name, ink: ink, size: 20)
                        box(card: card, edge: edge, ids: group.rows.map(\.id)) { n in
                            row(group.rows[n], takes: group.take, ink: ink, soft: soft, card: card, well: well)
                        }
                    }
                }
                if !shown.done.isEmpty {
                    header(shown.words["done"] ?? "", ink: ink, size: 20)
                    box(card: card, edge: edge, ids: shown.done.map { "\($0.id)" }) { n in
                        let d = shown.done[n]
                        HStack(spacing: 24) {
                            Ring(done: true, soft: soft, card: card).padding(.leading, 12)
                            Text(d.name).font(.system(size: 15)).foregroundColor(soft).strikethrough().frame(maxWidth: .infinity, alignment: .leading)
                            if let face = d.face { FaceDot(face: face, hues: hues, well: well, ink: ink, size: 32) }
                        }
                        .padding(.leading, 16).padding(.trailing, 16).frame(minHeight: 52)
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel([d.name, d.face?.name].compactMap { $0 }.joined(separator: ", "))
                    }
                }
            }
            .padding(.bottom, 32)
        }
        .background(page.ignoresSafeArea())
        .onChange(of: shown) { _ in ticked = [] }
        .clockStrip(page, sky: $sky)
        .snack(shown.notice, undo: shown.words["undo"] ?? "", card: card, edge: edge, ink: ink, link: link) { send(["kind": "undo"]) }
    }

    /// The people of some rows, in their order, each with theirs.
    struct Theirs: Equatable, Identifiable {
        var id: Int
        var name: String
        var face: ShoppingShown.Face?
        var rows: [TodayShown.Row]
    }

    static func byPerson(_ rows: [TodayShown.Row]) -> [Theirs] {
        var out: [Theirs] = []
        for r in rows {
            if let n = out.firstIndex(where: { $0.face == r.face }) { out[n].rows.append(r) }
            else { out.append(Theirs(id: out.count, name: r.face?.name ?? "", face: r.face, rows: [r])) }
        }
        return out
    }

    /// Two in a row, of the same height; one left over has the row to itself.
    private func pairs<T: Identifiable, Content: View>(_ all: [T], @ViewBuilder content: @escaping (T) -> Content) -> some View {
        VStack(spacing: 10) {
            ForEach(Array(stride(from: 0, to: all.count, by: 2)), id: \.self) { n in
                HStack(spacing: 10) {
                    content(all[n])
                    if n + 1 < all.count { content(all[n + 1]) }
                }
                .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(.horizontal, 16).padding(.bottom, 10)
    }

    private func brief(_ b: TodayShown.Brief, ink: Color, soft: Color, card: Color) -> some View {
        let hue = b.face.flatMap { hues[$0.hue] }
        return Button { send(["kind": "page"]) } label: {
            HStack(spacing: 8) {
                if let face = b.face, hue != nil { FaceDot(face: face, hues: hues, size: 44) }
                VStack(alignment: .leading, spacing: 1) {
                    if !b.above.isEmpty { Text(b.above).font(.system(size: 14)).foregroundColor(hue.map { Color(uiColor: $0.ink) } ?? soft).lineLimit(1) }
                    Text(b.text).font(.system(size: 16, weight: .semibold)).foregroundColor(hue.map { Color(uiColor: $0.ink) } ?? ink).lineLimit(2)
                }
                .multilineTextAlignment(.leading)
                Spacer(minLength: 0)
            }
            .padding(.leading, hue == nil ? 18 : 10).padding(.trailing, 12).padding(.vertical, 10)
            .frame(maxWidth: .infinity, minHeight: 68, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 24).fill(hue.map { Color(uiColor: $0.ground) } ?? card))
        }
        .buttonStyle(Press())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel([b.above, b.text].filter { !$0.isEmpty }.joined(separator: ", "))
        .accessibilityAddTraits(.isButton)
    }

    /// A person with something to do: up to three drawings of it, and no number.
    private func person(_ p: Theirs, open: Bool, ink: Color, card: Color) -> some View {
        let hue = p.face.flatMap { hues[$0.hue] }
        let on = hue.map { Color(uiColor: $0.ink) } ?? ink
        return Button { opened = open ? "" : p.name } label: {
            HStack(spacing: 10) {
                if let face = p.face { FaceDot(face: face, hues: hues, size: 52) }
                VStack(alignment: .leading, spacing: 2) {
                    Text(p.name).font(.system(size: 16, weight: .semibold)).foregroundColor(on).lineLimit(1)
                    HStack(spacing: 2) { ForEach(p.rows.prefix(3)) { r in DrawingView(names: [picture(r)]).frame(width: 28, height: 28) } }
                }
                Spacer(minLength: 0)
            }
            .padding(.leading, 10).padding(.trailing, 12).padding(.vertical, 10)
            .frame(maxWidth: .infinity, minHeight: 76, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 24).fill(hue.map { Color(uiColor: $0.ground) } ?? card))
            .overlay(RoundedRectangle(cornerRadius: 24).strokeBorder(open ? on : .clear, lineWidth: 2))
        }
        .buttonStyle(Press())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(([p.name] + p.rows.map(\.name)).joined(separator: ", "))
        .accessibilityAddTraits(open ? [.isButton, .isSelected] : .isButton)
    }

    private func header(_ name: String, ink: Color, size: CGFloat) -> some View {
        Text(name).font(Kit.display(size)).tracking(-0.4).foregroundColor(ink).accessibilityAddTraits(.isHeader)
            .frame(minHeight: 44, alignment: .bottomLeading)
            .padding(.horizontal, 20).padding(.top, 14).padding(.bottom, 6)
    }

    private func box<Content: View>(card: Color, edge: Color, ids: [String], @ViewBuilder content: @escaping (Int) -> Content) -> some View {
        VStack(spacing: 0) {
            ForEach(Array(ids.enumerated()), id: \.offset) { n, _ in
                if n > 0 { edge.frame(height: 1).padding(.leading, 76) }
                content(n)
            }
        }
        .background(RoundedRectangle(cornerRadius: 24).fill(card))
        .clipShape(RoundedRectangle(cornerRadius: 24))
        .shadow(color: .black.opacity(0.05), radius: 8, y: 2)
        .padding(.horizontal, 16).padding(.top, 2).padding(.bottom, 8)
    }

    /// A creature with all of theirs done looks happy.
    private func happy(_ face: ShoppingShown.Face) -> ShoppingShown.Face {
        var face = face
        if face.mood != nil { face.mood = "happy" }
        return face
    }

    /// The drawing of a chore: the one the page named, or a list with two ticks.
    private func picture(_ r: TodayShown.Row) -> String { "chore-\(r.picture?.key ?? "note")" }

    /// One of mine, in my full colour: the upper half, with the drawing, ticks it; the name opens it.
    private func tile(_ r: TodayShown.Row, me: Places.Hue, brand: Color) -> some View {
        let full = Color(uiColor: me.full ?? me.ink), on = Color(uiColor: me.onFull ?? me.ground)
        let done = ticked.contains(r.id)
        return VStack(alignment: .leading, spacing: 0) {
            Button {
                guard !done else { return }
                ticked.insert(r.id)
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                send(["kind": "tick", "id": r.id, "on": true])
            } label: {
                HStack(alignment: .top) {
                    DrawingView(names: [picture(r)]).frame(width: 64, height: 64)
                        .frame(width: 80, height: 80).background(RoundedRectangle(cornerRadius: 24).fill(Color.white.opacity(0.45)))
                    Spacer(minLength: 0)
                    Image(systemName: "checkmark").font(.system(size: 20, weight: .bold)).foregroundColor(done ? Kit.on(colours["brand"]) : .clear)
                        // An empty circle: still to do.
                        .frame(width: 38, height: 38).background(Circle().fill(done ? brand : .white.opacity(0.45)))
                        .overlay(Circle().strokeBorder(done ? .clear : on, lineWidth: 2.5))
                        .scaleEffect(done ? 1.1 : 1).animation(.spring(response: 0.25, dampingFraction: 0.5), value: done)
                }
                .padding(.horizontal, 14).padding(.top, 14).padding(.bottom, 4).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(r.name)
            .accessibilityAddTraits(done ? [.isButton, .isSelected] : .isButton)
            Button { send(["kind": "chore", "id": r.id]) } label: {
                VStack(alignment: .leading, spacing: 2) {
                    Spacer(minLength: 0)
                    Text(r.name).font(Kit.display(18)).foregroundColor(on).multilineTextAlignment(.leading)
                    if let below = r.below { Text(below).font(.system(size: 14, weight: .medium)).foregroundColor(on) }
                }
                .frame(maxWidth: .infinity, minHeight: 72, alignment: .leading)
                .padding(.horizontal, 16).padding(.bottom, 14).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel([r.name, r.below].compactMap { $0 }.joined(separator: ", "))
            .accessibilityAddTraits(.isButton)
        }
        .frame(maxHeight: .infinity, alignment: .top)
        .background(RoundedRectangle(cornerRadius: 28).fill(full))
    }

    private func row(_ r: TodayShown.Row, takes: Bool, ink: Color, soft: Color, card: Color, well: Color) -> some View {
        HStack(spacing: 0) {
            // The chore's drawing on the pale colour of whose it is.
            DrawingView(names: [picture(r)]).frame(width: 38, height: 38)
                .frame(width: 48, height: 48)
                .background(RoundedRectangle(cornerRadius: 16).fill(r.picture.flatMap { hues[$0.hue] }.map { Color(uiColor: $0.ground) } ?? well))
                .padding(.trailing, 14)
            Button { send(["kind": "chore", "id": r.id]) } label: {
                VStack(alignment: .leading, spacing: 2) {
                    Text(r.name).font(.system(size: 16)).foregroundColor(ink)
                    if let below = r.below { Text(below).font(.system(size: 13.5)).foregroundColor(soft) }
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 10).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel([r.name, r.below, r.face?.name].compactMap { $0 }.joined(separator: ", "))
            .accessibilityAddTraits(.isButton)
            if let face = r.face { FaceDot(face: face, hues: hues, well: well, ink: ink, size: 32).padding(.trailing, 4) }
            if takes {
                Button(shown.words["take"] ?? "") { send(["kind": "take", "id": r.id]) }
                    .font(.system(size: 15, weight: .medium)).foregroundColor(ink)
                    .padding(.horizontal, 16).frame(minHeight: 44)
                    .background(Capsule().fill(colour("tint", "Tint")))
                    .buttonStyle(Press())
                    .padding(.leading, 4)
                    .accessibilityLabel("\(shown.words["take"] ?? ""): \(r.name)")
            } else if r.tick {
                // OpenTodo's check, ticked by the page; a chore of the next days has none.
                Button {
                    UINotificationFeedbackGenerator().notificationOccurred(.success)
                    send(["kind": "tick", "id": r.id, "on": true])
                } label: {
                    Ring(done: false, soft: soft, card: card).frame(width: 48, height: 56).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(r.name)
                .accessibilityAddTraits(.isButton)
            }
        }
        .padding(.leading, 12).padding(.trailing, 8)
        .frame(minHeight: 68)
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

/// A person, as the page's Face: their drawing in their full colour on their pale one, with its mood when it is a creature,
/// or the first letter of their name. On a tile in their own full colour, the ground is white.
struct FaceDot: View {
    let face: ShoppingShown.Face
    let hues: [String: Places.Hue]
    var ring: Color = .clear
    var well: Color = .gray
    var ink: Color = .primary
    var size: CGFloat = 28
    var onFull = false

    var body: some View {
        let hue = hues[face.hue]
        ZStack {
            Circle().fill(onFull ? Color.white.opacity(0.99) : hue.map { Color(uiColor: $0.ground) } ?? well)
            if let drawing = face.drawing {
                DrawingView(names: [drawing] + (face.mood.map { ["\(drawing)-\($0)"] } ?? []),
                            colours: Drawings.tones(hue?.full ?? hue?.ink ?? .gray))
                    .frame(width: size * 0.76, height: size * 0.76)
            } else {
                Text(face.letter).font(.system(size: size * 0.42, weight: .semibold)).foregroundColor(hue.map { Color(uiColor: $0.ink) } ?? ink)
            }
        }
        .frame(width: size, height: size)
        .overlay(Circle().stroke(ring, lineWidth: 2))
        .accessibilityHidden(true)
    }
}
