import SwiftUI

/// The first start: the address of the home's OpenTodo Family, checked before it is kept (app-shells).
struct SetupView: View {
    @EnvironmentObject private var model: AppModel
    @State private var address = ""
    @State private var status: String?
    @State private var suggestion: String?
    @State private var checking = false
    @State private var scanning = false
    @FocusState private var focused: Bool

    static let demo = "https://demo-family.open-todo.app"
    static let installGuide = URL(string: "https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/install.md")!

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                Image("Logo").resizable().scaledToFit().frame(width: 72, height: 72).accessibilityHidden(true)
                    .padding(.top, 48)
                Text("OpenTodo Family").font(.largeTitle.bold()).accessibilityAddTraits(.isHeader)
                VStack(alignment: .leading, spacing: 8) {
                    Text("setup_address").font(.body)
                    TextField("family.example.com", text: $address)
                        .textContentType(.URL)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .submitLabel(.go)
                        .focused($focused)
                        .onSubmit(connect)
                        .padding(.horizontal, 16)
                        .frame(minHeight: 54)
                        .background(RoundedRectangle(cornerRadius: 14).fill(Color("Field")))
                        .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color("Line")))
                        .accessibilityLabel(Text("setup_address"))
                }
                .padding(.top, 24)
                if let status {
                    Group {
                        if let suggestion {
                            Text(LocalizedStringKey(status)) + Text(verbatim: " \(suggestion)")
                        } else {
                            Text(LocalizedStringKey(status))
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityAddTraits(.updatesFrequently)
                }
                Button(action: connect) {
                    Text(checking ? "setup_checking" : "setup_open").font(.headline).frame(maxWidth: .infinity, minHeight: 50)
                }
                .buttonStyle(.borderedProminent)
                .tint(Color("Brand"))
                .disabled(checking)
                if Scanner.available {
                    Button { scanning = true } label: {
                        Label("setup_scan", systemImage: "qrcode.viewfinder").frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .buttonStyle(.bordered)
                    .tint(Color("Brand"))
                }
                // The public demo, as a home of one's own would open (native-lived-in): for a look first, and for the review.
                Button("setup_demo") {
                    address = SetupView.demo
                    connect()
                }
                .frame(minHeight: 44).tint(Color("Brand")).padding(.top, 4)
                Link("setup_install", destination: SetupView.installGuide)
            }
            .padding(24)
            .frame(maxWidth: 480)
            .frame(maxWidth: .infinity)
        }
        .background(Color("LaunchBackground").ignoresSafeArea())
        .onAppear { focused = !Scanner.available }
        .sheet(isPresented: $scanning) {
            NavigationStack {
                Scanner { text in
                    scanning = false
                    address = ServerAddress.originOf(text)
                    connect()
                }
                .ignoresSafeArea()
                .navigationTitle(Text("setup_scan"))
                .navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .cancellationAction) { Button("cancel") { scanning = false } } }
            }
        }
    }

    private func say(_ key: String?, _ extra: String? = nil) {
        status = key
        suggestion = extra
        if let key { UIAccessibility.post(notification: .announcement, argument: NSLocalizedString(key, comment: "")) }
    }

    private func connect() {
        switch ServerAddress.parse(ServerAddress.originOf(address)) {
        case .invalid:
            say("setup_invalid")
        case let .needsHttps(suggestion):
            say("setup_needs_https", suggestion)
        case let .ok(origin, _):
            checking = true
            say("setup_checking")
            Task { @MainActor in
                let result = await FamilyCheck.check(origin)
                checking = false
                switch result {
                case .ok:
                    say(nil)
                    model.choose(origin)
                case .noAnswer: say("setup_no_answer")
                case .notFamily: say("setup_not_family")
                case .untrusted: say("setup_untrusted")
                }
            }
        }
    }
}
