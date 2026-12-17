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
    }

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
        let sections = ((o["sections"] as? [[String: Any]]) ?? []).prefix(50).enumerated().map { n, s in
            Section(id: n, name: cut(s["name"], 60).isEmpty ? nil : cut(s["name"], 60), items: items(s["items"]))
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
        return ShoppingShown(title: String(title.prefix(60)), left: cut(o["left"], 60), sections: Array(sections), ticked: items(o["ticked"]),
                             lists: Array(lists), notice: notice, words: words)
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
    let send: ([String: Any]) -> Void
    @State private var line = ""
    @State private var notice: ShoppingShown.Notice?
    @FocusState private var typing: Bool

    private func colour(_ name: String, _ fallback: String) -> Color { colours[name].map { Color(uiColor: $0) } ?? Color(fallback) }

    var body: some View {
        let page = colour("page", "LaunchBackground"), card = colour("bar", "Field"), ink = colour("ink", "Brand"),
            soft = colour("soft", "Line"), brand = colour("brand", "Brand"), well = colour("well", "Field"), edge = colour("line", "Line")
        VStack(spacing: 0) {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 1) {
                    Text(shown.title).font(.system(size: 30, weight: .semibold)).foregroundColor(ink)
                        .padding(.horizontal, 20).padding(.top, 16).accessibilityAddTraits(.isHeader)
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            chip(shown.words["shopping"] ?? shown.title, on: true, ink: ink, card: card, page: page, line: edge) {}
                            ForEach(shown.lists) { l in
                                chip(l.name, on: false, ink: ink, card: card, page: page, line: edge) { send(["kind": "open", "list": l.id]) }
                            }
                            chip(shown.words["edit"] ?? "", on: false, ink: ink, card: card, page: page, line: edge) { send(["kind": "page"]) }
                        }
                        .padding(.horizontal, 20).padding(.vertical, 8)
                    }
                    if !shown.left.isEmpty { Text(shown.left).foregroundColor(soft).padding(.horizontal, 20).padding(.bottom, 4) }
                    if shown.sections.allSatisfy({ $0.items.isEmpty }) {
                        Text(shown.words["empty"] ?? "").foregroundColor(soft).frame(maxWidth: .infinity).padding(.vertical, 48)
                    }
                    ForEach(shown.sections) { section in
                        if !section.items.isEmpty {
                            if let name = section.name { header(name, soft) }
                            ForEach(section.items) { row($0, ticked: false, ink: ink, soft: soft, card: card, brand: brand, well: well) }
                        }
                    }
                    if !shown.ticked.isEmpty {
                        header(shown.words["ticked"] ?? "", soft)
                        ForEach(shown.ticked) { row($0, ticked: true, ink: ink, soft: soft, card: card, brand: brand, well: well) }
                    }
                }
                .padding(.bottom, 24)
            }
            TextField(shown.words["add"] ?? "", text: $line)
                .focused($typing)
                .submitLabel(.send)
                .font(.system(size: 18))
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
        .background(page.ignoresSafeArea())
        .overlay(alignment: .bottom) {
            if let notice {
                HStack {
                    Text(notice.text).foregroundColor(page).frame(maxWidth: .infinity, alignment: .leading)
                    if notice.undo {
                        Button(shown.words["undo"] ?? "") {
                            send(["kind": "undo"])
                            self.notice = nil
                        }
                        .font(.headline).foregroundColor(page).frame(minHeight: 44)
                    }
                }
                .padding(.leading, 16).padding(.trailing, 8).padding(.vertical, 4)
                .background(RoundedRectangle(cornerRadius: 14).fill(ink))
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

    private func header(_ name: String, _ soft: Color) -> some View {
        Text(name).font(.system(size: 14, weight: .semibold)).foregroundColor(soft)
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 6).accessibilityAddTraits(.isHeader)
    }

    private func chip(_ label: String, on: Bool, ink: Color, card: Color, page: Color, line: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(label).font(.system(size: 15)).foregroundColor(on ? page : ink).padding(.horizontal, 14).frame(minHeight: 44)
                .background(RoundedRectangle(cornerRadius: 12).fill(on ? ink : card))
                .overlay(RoundedRectangle(cornerRadius: 12).stroke(line))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func row(_ item: ShoppingShown.Item, ticked: Bool, ink: Color, soft: Color, card: Color, brand: Color, well: Color) -> some View {
        Button {
            send(["kind": "tick", "id": item.id, "on": !ticked])
        } label: {
            HStack(spacing: 16) {
                ZStack {
                    Circle().fill(ticked ? brand : Color.clear)
                    Circle().stroke(ticked ? brand : soft, lineWidth: 2)
                    if ticked { Image(systemName: "checkmark").font(.system(size: 14, weight: .bold)).foregroundColor(.white) }
                }
                .frame(width: 30, height: 30)
                Text(item.name).font(.system(size: 19)).foregroundColor(ticked ? soft : ink).strikethrough(ticked)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if let detail = item.detail { Text(detail).font(.system(size: 16)).foregroundColor(soft) }
            }
            .padding(.horizontal, 20)
            .frame(minHeight: 64)
            .background(ticked ? well : card)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel([item.name, item.detail].compactMap { $0 }.joined(separator: ", "))
        .accessibilityAddTraits(ticked ? [.isButton, .isSelected] : .isButton)
    }
}
