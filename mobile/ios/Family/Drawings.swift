import SwiftUI
import UIKit

/// The web app's drawings, the same in the app (OpenSpec change native-lived-in): people, chores and the house, from
/// mobile/shared/drawings/drawings.json, which scripts/drawings.mjs makes from web/src/assets/drawings.svg. Each shape is a
/// path of M, L, C and Z; its colour is a colour, or a name the screen fills in (c, d and l of a person, the sky...).
enum Drawings {
    struct Part {
        var path: Path
        var fill: String?
        var stroke: String?
        var width: CGFloat
        var cap: CGLineCap
        var join: CGLineJoin
        var opacity: Double
    }

    struct Drawing {
        var box: CGRect
        var parts: [Part]
    }

    static let all: [String: Drawing] = {
        guard let url = Bundle.main.url(forResource: "drawings", withExtension: "json"), let data = try? Data(contentsOf: url) else { return [:] }
        return load(data)
    }()

    static func load(_ data: Data) -> [String: Drawing] {
        guard let o = (try? JSONSerialization.jsonObject(with: data)) as? [String: [String: Any]] else { return [:] }
        var out: [String: Drawing] = [:]
        for (name, d) in o {
            let b = (d["box"] as? [Double]) ?? [0, 0, 100, 100]
            guard b.count == 4 else { continue }
            let parts = ((d["parts"] as? [[String: Any]]) ?? []).map { p in
                Part(path: path(p["p"] as? String ?? ""), fill: p["f"] as? String, stroke: p["s"] as? String,
                     width: CGFloat(p["w"] as? Double ?? 1),
                     cap: p["cap"] as? String == "round" ? .round : p["cap"] as? String == "square" ? .square : .butt,
                     join: p["join"] as? String == "round" ? .round : p["join"] as? String == "bevel" ? .bevel : .miter,
                     opacity: p["o"] as? Double ?? 1)
            }
            out[name] = Drawing(box: CGRect(x: b[0], y: b[1], width: b[2], height: b[3]), parts: parts)
        }
        return out
    }

    /// Each letter with its numbers.
    static func commands(_ d: String) -> [(Character, [CGFloat])] {
        var out: [(Character, [CGFloat])] = []
        var letter: Character?
        var numbers = ""
        func flush() {
            if let letter { out.append((letter, numbers.split(separator: " ").compactMap { Double($0) }.map { CGFloat($0) })) }
            numbers = ""
        }
        for ch in d {
            if "MLCZ".contains(ch) {
                flush()
                letter = ch
            } else {
                numbers.append(ch)
            }
        }
        flush()
        return out
    }

    /// `M1 2L3 4C5 6 7 8 9 10Z` as a path.
    static func path(_ d: String) -> Path {
        var path = Path()
        for (letter, n) in commands(d) {
            switch letter {
            case "M" where n.count == 2: path.move(to: CGPoint(x: n[0], y: n[1]))
            case "L" where n.count == 2: path.addLine(to: CGPoint(x: n[0], y: n[1]))
            case "C" where n.count == 6:
                path.addCurve(to: CGPoint(x: n[4], y: n[5]), control1: CGPoint(x: n[0], y: n[1]), control2: CGPoint(x: n[2], y: n[3]))
            case "Z": path.closeSubpath()
            default: break
            }
        }
        return path
    }

    /// The colours a person's drawing takes from their full colour, as the page's `.drawn` makes them.
    static func tones(_ full: UIColor) -> [String: Color] {
        ["c": Color(uiColor: full), "d": Color(uiColor: mix(full, UIColor(red: 16 / 255, green: 24 / 255, blue: 40 / 255, alpha: 1), 0.7)),
         "l": Color(uiColor: mix(full, .white, 0.32))]
    }

    /// `a` with `share` of it, and the rest `b`, mixed as the page's `color-mix(in oklab)`.
    static func mix(_ a: UIColor, _ b: UIColor, _ share: CGFloat) -> UIColor {
        let x = oklab(a), y = oklab(b)
        return fromOklab((0 ..< 3).map { x[$0] * share + y[$0] * (1 - share) })
    }

    private static func oklab(_ c: UIColor) -> [CGFloat] {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        c.getRed(&r, green: &g, blue: &b, alpha: &a)
        func linear(_ v: CGFloat) -> CGFloat { v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4) }
        let (lr, lg, lb) = (linear(r), linear(g), linear(b))
        let l = cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
        let m = cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
        let s = cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
        return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s]
    }

    private static func fromOklab(_ lab: [CGFloat]) -> UIColor {
        let l = pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3)
        let m = pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3)
        let s = pow(lab[0] - 0.0894841775 * lab[1] - 1.2914855480 * lab[2], 3)
        func gamma(_ v: CGFloat) -> CGFloat { min(1, max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * pow(v, 1 / 2.4) - 0.055)) }
        return UIColor(red: gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
                       green: gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
                       blue: gamma(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s), alpha: 1)
    }

    static func colour(_ value: String?, _ colours: [String: Color]) -> Color? {
        guard let value else { return nil }
        if value.hasPrefix("#") {
            let hex = value.count == 4 ? "#" + value.dropFirst().map { "\($0)\($0)" }.joined() : value
            return Places.colour(hex).map { Color(uiColor: $0) }
        }
        return colours[value]
    }

    /// One drawing, fitted into `rect` and centred, in the colours given for its names.
    static func draw(_ context: GraphicsContext, _ drawing: Drawing, in rect: CGRect, colours: [String: Color]) {
        let scale = min(rect.width / drawing.box.width, rect.height / drawing.box.height)
        var ctx = context
        ctx.translateBy(x: rect.midX - drawing.box.midX * scale, y: rect.midY - drawing.box.midY * scale)
        ctx.scaleBy(x: scale, y: scale)
        for part in drawing.parts {
            var one = ctx
            one.opacity = part.opacity
            if let fill = colour(part.fill, colours) { one.fill(part.path, with: .color(fill)) }
            if let stroke = colour(part.stroke, colours) {
                one.stroke(part.path, with: .color(stroke), style: StrokeStyle(lineWidth: part.width, lineCap: part.cap, lineJoin: part.join))
            }
        }
    }
}

/// Some drawings, one over the other, fitted into the view. A picture only.
struct DrawingView: View {
    let names: [String]
    var colours: [String: Color] = [:]

    var body: some View {
        Canvas { ctx, size in
            for name in names { if let d = Drawings.all[name] { Drawings.draw(ctx, d, in: CGRect(origin: .zero, size: size), colours: colours) } }
        }
        .accessibilityHidden(true)
    }
}

/// The day outside, behind the title of a place, as the page's Outside. With `lit`, the home of Today: a house on a hill,
/// with one window lit for each chore done today. Without, the hills and the shopping. A picture only; what it shows is
/// said in words below it.
struct SceneView: View {
    let lit: Int?
    let evening: Bool
    let night: Bool
    let page: Color
    let roof: Color

    /// The order in which the windows light up: here and there, as in a real house.
    static let order = [5, 2, 0, 7, 3, 4, 1, 6]

    private static func of(_ pairs: [String: String]) -> [String: Color] { pairs.compactMapValues { Places.colour($0).map { Color(uiColor: $0) } } }
    static let day = of(["sky": "#bfe6ff", "star": "#ffd23f", "hill": "#a5ddb6", "tree": "#3fae74", "trunk": "#8a5a3b", "chimney": "#d9777f",
                         "wall": "#ffffff", "frame": "#dce8f0", "unlit": "#a9c6dc"])
    static let late = of(["sky": "#ffb48f", "star": "#ffe27a", "hill": "#d77fa0", "tree": "#8e4a8c", "trunk": "#5a2c52", "chimney": "#b5476b",
                          "wall": "#fff3ec", "roof": "#5b2a6e", "frame": "#f3d3cf", "unlit": "#b98fb4"])
    static let dark = of(["sky": "#232f66", "star": "#f6efc8", "hill": "#2e3e82", "tree": "#1f6a66", "trunk": "#101838", "chimney": "#7a5b9c",
                          "wall": "#4456a0", "roof": "#6b7cd0", "frame": "#2a3670", "unlit": "#1c2656"])

    /// By day, from late afternoon, and always at night in the dark; by day the roof is the home's colour.
    private var colours: [String: Color] {
        (night ? Self.dark : evening ? Self.late : Self.day.merging(["roof": roof]) { $1 }).merging(["page": page]) { $1 }
    }

    var sky: Color { colours["sky"] ?? .blue }
    /// What is written on the sky.
    var ink: Color { night ? Color(red: 0.95, green: 0.96, blue: 1) : Color(red: 0.07, green: 0.13, blue: 0.17) }

    var body: some View {
        let colours = colours
        Canvas { ctx, size in
            ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(sky))
            if let lit { house(ctx, size, lit, colours) } else { hills(ctx, size, colours) }
        }
        .accessibilityHidden(true)
    }

    /// The page's 390 by 100 hills, at the right, with the shopping on them.
    private func hills(_ ctx: GraphicsContext, _ size: CGSize, _ colours: [String: Color]) {
        var c = ctx
        c.translateBy(x: size.width - 390, y: size.height - 100)
        if let hills = Drawings.all["hills"] { Drawings.draw(c, hills, in: CGRect(x: 0, y: 0, width: 390, height: 100), colours: colours) }
        if let bag = Drawings.all["chore-shopping-cart"] { Drawings.draw(c, bag, in: CGRect(x: 254, y: 30, width: 60, height: 60), colours: colours) }
    }

    /// The page's 390 by 250 house, 58% of its size, at the right, so that the title has the sky to itself.
    private func house(_ ctx: GraphicsContext, _ size: CGSize, _ lit: Int, _ colours: [String: Color]) {
        let all = CGRect(x: 0, y: 0, width: 390, height: 250)
        var c = ctx
        c.translateBy(x: size.width + 56 - 195 - 195 * 0.58, y: size.height - 250 * 0.58)
        c.scaleBy(x: 0.58, y: 0.58)
        if let house = Drawings.all["house"] { Drawings.draw(c, house, in: all, colours: colours) }
        c.fill(Path(ellipseIn: CGRect(x: 332, y: 64, width: 40, height: 40)), with: .color(colours["star"] ?? .yellow))
        for i in 0 ..< 8 {
            let x = CGFloat(146 + (i % 4) * 41), y = CGFloat(132 + (i >> 2) * 44)
            let on = (Self.order.firstIndex(of: i) ?? 8) < lit
            c.fill(Path(roundedRect: CGRect(x: x, y: y, width: 28, height: 32), cornerRadius: 6),
                   with: .color(on ? Color(red: 1, green: 0.79, blue: 0.24) : colours["unlit"] ?? .gray))
            let frame = colours["frame"] ?? .white
            c.fill(Path(CGRect(x: x + 12.5, y: y, width: 3, height: 32)), with: .color(frame))
            c.fill(Path(CGRect(x: x, y: y + 14.5, width: 28, height: 3)), with: .color(frame))
            c.fill(Path(roundedRect: CGRect(x: x - 3, y: y + 31, width: 34, height: 5), cornerRadius: 2.5), with: .color(frame))
        }
        if let ground = Drawings.all["ground"] { Drawings.draw(c, ground, in: all, colours: colours) }
    }
}
