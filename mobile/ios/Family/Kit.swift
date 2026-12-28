import SwiftUI
import UIKit

/// What the app's own screens share (OpenSpec change native-house-of-rooms).
enum Kit {
    /// The page's display letters, for titles and tiles: Familjen Grotesk, bold.
    static func display(_ size: CGFloat) -> Font { .custom("FamiljenGrotesk-Bold", size: size, relativeTo: .title) }

    /// What is written on the home's colour: white, or nearly black on a light one.
    static func on(_ brand: UIColor?) -> Color {
        guard let brand else { return .white }
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        brand.getRed(&r, green: &g, blue: &b, alpha: &a)
        func linear(_ v: CGFloat) -> CGFloat { v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4) }
        let light = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
        return light > 0.18 ? Color(red: 0.06, green: 0.07, blue: 0.12) : .white
    }
}

/// The top of a place, as the page's: its title and who is using the app, over the sky, which goes on behind the clock.
struct TitleView: View {
    let title: String
    let lead: String
    let me: ShoppingShown.Face?
    let hues: [String: Places.Hue]
    let ink: Color
    let scene: SceneView?
    /// The sky's height below the clock.
    let tall: CGFloat

    var body: some View {
        let over = scene?.ink ?? ink
        ZStack(alignment: .topLeading) {
            if let scene {
                scene.frame(height: tall)
                    .background(alignment: .top) { scene.sky.frame(height: 1000).offset(y: -999) }
            }
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(title).font(Kit.display(36)).tracking(-1.1).foregroundColor(over).lineLimit(1).minimumScaleFactor(0.7)
                        .accessibilityAddTraits(.isHeader)
                    if !lead.isEmpty { Text(lead).font(.system(size: 15, weight: .medium)).foregroundColor(over) }
                }
                Spacer(minLength: 0)
                if let me { FaceDot(face: me, hues: hues, size: 44) }
            }
            .padding(.horizontal, 20).padding(.top, 10)
        }
        .frame(minHeight: scene == nil ? 0 : tall, alignment: .top)
        .background(GeometryReader { g in
            Color.clear.preference(key: SkyBottom.self, value: scene == nil ? -1 : g.frame(in: .named(SkyBottom.scroll)).maxY)
        })
    }
}

/// Where the sky ends on the screen; above the top once it is scrolled away, or when there is none.
struct SkyBottom: PreferenceKey {
    static let scroll = "scroll"
    static let defaultValue: CGFloat = -1
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

extension View {
    /// Behind the clock, the page's colour once the sky is scrolled away, so that nothing is read through it.
    func clockStrip(_ page: Color, sky: Binding<Bool>) -> some View {
        coordinateSpace(name: SkyBottom.scroll)
            .onPreferenceChange(SkyBottom.self) { bottom in
                let seen = bottom > 0
                if sky.wrappedValue != seen { sky.wrappedValue = seen }
            }
            .overlay(alignment: .top) {
                // A background reaches behind the clock by itself.
                if !sky.wrappedValue { Color.clear.frame(height: 0).background(page) }
            }
    }

    /// The last thing done, with its Undo, for seven seconds over the bottom of this.
    func snack(_ next: ShoppingShown.Notice?, undo: String, card: Color, edge: Color, ink: Color, link: Color, take: @escaping () -> Void) -> some View {
        modifier(Snack(next: next, undo: undo, card: card, edge: edge, ink: ink, link: link, take: take))
    }
}

private struct Snack: ViewModifier {
    let next: ShoppingShown.Notice?
    let undo: String
    let card: Color
    let edge: Color
    let ink: Color
    let link: Color
    let take: () -> Void
    @State private var notice: ShoppingShown.Notice?

    func body(content: Content) -> some View {
        content
            .overlay(alignment: .bottom) {
                if let notice {
                    HStack {
                        Text(notice.text).font(.system(size: 15)).foregroundColor(ink).frame(maxWidth: .infinity, alignment: .leading)
                        if notice.undo {
                            Button(undo) {
                                take()
                                self.notice = nil
                            }
                            .font(.system(size: 15, weight: .semibold)).foregroundColor(link).padding(.horizontal, 12).frame(minHeight: 48)
                        }
                    }
                    .padding(.leading, 20).padding(.trailing, 8).padding(.vertical, 2).frame(minHeight: 52)
                    .background(RoundedRectangle(cornerRadius: 26).fill(card).shadow(color: .black.opacity(0.12), radius: 6, y: 2))
                    .overlay(RoundedRectangle(cornerRadius: 26).strokeBorder(edge))
                    .padding(.horizontal, 16).padding(.bottom, 12)
                    .accessibilityElement(children: .contain)
                }
            }
            .onChange(of: next) { next in
                guard let next, next.n != notice?.n else { return }
                notice = next
                UIAccessibility.post(notification: .announcement, argument: next.text)
                DispatchQueue.main.asyncAfter(deadline: .now() + 7) { if notice?.n == next.n { notice = nil } }
            }
    }
}

/// Smaller while it is pressed, as the page's tiles.
struct Press: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.scaleEffect(configuration.isPressed ? 0.96 : 1).animation(.easeOut(duration: 0.1), value: configuration.isPressed)
    }
}
