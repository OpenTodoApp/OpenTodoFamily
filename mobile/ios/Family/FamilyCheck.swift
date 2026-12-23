import Foundation

/// Whether an address is an OpenTodo Family server: its web app's manifest says so. Asks nothing else.
enum FamilyCheck {
    enum Result: Equatable { case ok, noAnswer, notFamily, untrusted }

    /// The name, and the one that servers up to 0.8 give.
    private static let names = ["OpenTodo Family", "OpenTodoFamily"]

    static func isFamily(_ data: Data) -> Bool {
        guard let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return false }
        return names.contains(object["name"] as? String ?? "")
    }

    static func check(_ origin: String) async -> Result {
        guard let url = URL(string: origin + "/manifest.json") else { return .noAnswer }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else { return .notFamily }
            return isFamily(data) ? .ok : .notFamily
        } catch let error as URLError {
            switch error.code {
            case .serverCertificateUntrusted, .serverCertificateHasBadDate, .serverCertificateNotYetValid,
                 .serverCertificateHasUnknownRoot, .secureConnectionFailed, .clientCertificateRejected:
                return .untrusted
            default:
                return .noAnswer
            }
        } catch {
            return .noAnswer
        }
    }
}
