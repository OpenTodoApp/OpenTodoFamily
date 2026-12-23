import Foundation
import UserNotifications

/// The three notifications of OpenTodo Family (app-shells D2): the server's own words, which name nobody, shown as they
/// come out of the inbox; the daily one scheduled on the phone, so that it is on time and needs no network.
enum Notices {
    private static var center: UNUserNotificationCenter { .current() }
    private static let dailyIds = (0..<DailyPlan.max).map { "daily-\($0)" }

    static func allow(_ answer: @escaping (Bool) -> Void) {
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            DispatchQueue.main.async { answer(granted) }
        }
    }

    /// `notify(json)`: a list of `{kind, title, open}`; one shown per kind, as the browser's tag does.
    static func showAll(_ json: String) {
        guard let data = json.data(using: .utf8), let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return }
        for n in list.prefix(20) {
            guard let title = n["title"] as? String, !title.isEmpty else { continue }
            let kind = String((n["kind"] as? String ?? "notice").prefix(40))
            let content = UNMutableNotificationContent()
            content.title = String(title.prefix(200))
            content.sound = .default
            content.userInfo = ["open": DailyPlan.safePath(n["open"] as? String)]
            content.threadIdentifier = "family"
            center.add(UNNotificationRequest(identifier: "notice-\(kind)", content: content, trigger: nil))
        }
    }

    static func clear() {
        center.removeAllDeliveredNotifications()
    }

    /// `scheduleDaily(json)`: replaces the daily notifications and starts or stops reading the inbox.
    static func schedule(_ json: String) {
        Prefs.daily = json
        arm()
    }

    static func arm(now: Date = Date()) {
        let plan = DailyPlan.parse(Prefs.daily)
        center.removePendingNotificationRequests(withIdentifiers: dailyIds)
        for (i, moment) in plan.moments(after: now).enumerated() {
            let content = UNMutableNotificationContent()
            content.title = plan.title
            content.sound = .default
            content.userInfo = ["open": plan.open]
            content.threadIdentifier = "family"
            let parts = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: moment)
            let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)
            center.add(UNNotificationRequest(identifier: dailyIds[i], content: content, trigger: trigger))
        }
        BackgroundInbox.schedule(plan.inbox && Prefs.origin != nil)
    }

    static func forget() {
        Prefs.daily = nil
        arm()
        center.removeAllPendingNotificationRequests()
        clear()
    }
}
