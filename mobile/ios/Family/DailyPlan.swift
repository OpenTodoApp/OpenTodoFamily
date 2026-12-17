import Foundation

/// The daily notification as the web app hands it over (`scheduleDaily`): `{hour, title, open, days, inbox}`. `days` are
/// the dates on which the person has a chore open; each gets one notification at `hour` there, unless it has passed.
/// `inbox` says whether to read the server's inbox in the background. Mirrors Android's DailyPlan.kt.
struct DailyPlan: Equatable {
    static let max = 2
    static let none = DailyPlan(hour: -1, title: "", open: "/", days: [], inbox: false)

    let hour: Int
    let title: String
    let open: String
    /// `yyyy-MM-dd`.
    let days: [String]
    let inbox: Bool

    static func parse(_ json: String?) -> DailyPlan {
        guard let data = json?.data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return .none }
        let days = (o["days"] as? [Any] ?? []).compactMap { $0 as? String }.filter { day(from: $0) != nil }
        return DailyPlan(hour: o["hour"] as? Int ?? -1, title: String((o["title"] as? String ?? "").prefix(200)),
                         open: safePath(o["open"] as? String), days: days, inbox: o["inbox"] as? Bool ?? false)
    }

    /// The moments still to come, at most two, in the phone's time zone.
    func moments(after now: Date, calendar: Calendar = .current) -> [Date] {
        guard (0...23).contains(hour), !title.isEmpty else { return [] }
        let all = days.compactMap { DailyPlan.day(from: $0) }.compactMap { parts -> Date? in
            var c = parts
            c.hour = hour
            c.minute = 0
            return calendar.date(from: c)
        }
        return Array(Set(all.filter { $0 > now })).sorted().prefix(DailyPlan.max).map { $0 }
    }

    static func day(from text: String) -> DateComponents? {
        let parts = text.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3, text.count == 10, (1...12).contains(parts[1]), (1...31).contains(parts[2]) else { return nil }
        return DateComponents(year: parts[0], month: parts[1], day: parts[2])
    }

    /// A path of the home's own app, never another address: `/#/today`.
    static func safePath(_ path: String?) -> String {
        guard let path, path.hasPrefix("/"), !path.hasPrefix("//"), !path.contains("\\"), path.count < 200 else { return "/" }
        return path
    }
}
