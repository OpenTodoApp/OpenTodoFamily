import XCTest
@testable import Family

final class ServerAddressTests: XCTestCase {
    /// The rules both apps share: mobile/shared/server-address/cases.json, which the Android app's tests read too.
    private func fixture() throws -> [String: Any] {
        let url = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("shared/server-address/cases.json")
        return try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: Any])
    }

    func testSharedCases() throws {
        let cases = try XCTUnwrap(try fixture()["parse"] as? [[String: Any]])
        XCTAssertFalse(cases.isEmpty)
        for (i, c) in cases.enumerated() {
            let input = try XCTUnwrap(c["input"] as? String, "case \(i + 1)")
            let expected: ServerAddress
            if let origin = c["ok"] as? String {
                expected = .ok(origin: origin, insecure: try XCTUnwrap(c["insecure"] as? Bool, input))
            } else if let suggestion = c["needsHttps"] as? String {
                expected = .needsHttps(suggestion: suggestion)
            } else {
                expected = .invalid
            }
            XCTAssertEqual(ServerAddress.parse(input), expected, "\"\(input)\"")
        }
    }

    func testAWholeLinkGivesItsOrigin() {
        XCTAssertEqual(ServerAddress.originOf("https://family.example/#/today"), "https://family.example")
        XCTAssertEqual(ServerAddress.originOf(" http://192.168.1.4:8080/ "), "http://192.168.1.4:8080")
        XCTAssertEqual(ServerAddress.originOf("family.example"), "family.example")
        XCTAssertEqual(ServerAddress.originOf("https://family.example"), "https://family.example")
    }

    func testLocalHosts() throws {
        let doc = try fixture()
        for host in try XCTUnwrap(doc["local"] as? [String]) { XCTAssertTrue(ServerAddress.isLocal(host), host) }
        for host in try XCTUnwrap(doc["notLocal"] as? [String]) { XCTAssertFalse(ServerAddress.isLocal(host), host) }
    }
}

final class DailyPlanTests: XCTestCase {
    private var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "Europe/Rome")!
        return c
    }

    private func at(_ day: Int, _ hour: Int, _ minute: Int = 0) -> Date {
        calendar.date(from: DateComponents(year: 2026, month: 12, day: day, hour: hour, minute: minute))!
    }

    func testTodayAndTomorrowAtTheHour() {
        let plan = DailyPlan.parse(#"{"hour":8,"title":"Oggi c’è qualcosa per te.","open":"/#/today","days":["2026-12-17","2026-12-18"],"inbox":true}"#)
        XCTAssertTrue(plan.inbox)
        XCTAssertEqual(plan.moments(after: at(17, 7), calendar: calendar), [at(17, 8), at(18, 8)])
    }

    func testNotWhenTheHourHasPassed() {
        let plan = DailyPlan.parse(#"{"hour":8,"title":"t","days":["2026-12-17","2026-12-18"]}"#)
        XCTAssertEqual(plan.moments(after: at(17, 8, 1), calendar: calendar), [at(18, 8)])
        XCTAssertFalse(plan.inbox)
    }

    func testNothingWithoutAnHourOrDays() {
        for json in [#"{"hour":-1,"title":"t","days":["2026-12-17"]}"#, #"{"hour":8,"title":"t","days":[]}"#, "{}", "nope"] {
            XCTAssertTrue(DailyPlan.parse(json).moments(after: at(17, 1), calendar: calendar).isEmpty, json)
        }
        XCTAssertEqual(DailyPlan.parse(nil), .none)
    }

    func testAtMostTwoAndBadDaysSkipped() {
        let plan = DailyPlan.parse(#"{"hour":9,"title":"t","days":["2026-12-19","nope","2026-12-17","2026-12-18","2026-12-17"]}"#)
        XCTAssertEqual(plan.moments(after: at(17, 1), calendar: calendar), [at(17, 9), at(18, 9)])
    }

    func testOnlyPathsOfTheHome() {
        XCTAssertEqual(DailyPlan.safePath("/#/today"), "/#/today")
        XCTAssertEqual(DailyPlan.safePath("//evil.example"), "/")
        XCTAssertEqual(DailyPlan.safePath("https://evil.example"), "/")
        XCTAssertEqual(DailyPlan.safePath(nil), "/")
    }
}

final class BridgeTests: XCTestCase {
    func testTheScriptIsForTheHomeOnly() {
        let script = Bridge.script(origin: "https://family.example", version: "0.6.0", capabilities: Bridge.visible(phone: true))
        XCTAssertTrue(script.contains(#"location.origin !== "https:\/\/family.example""#) || script.contains(#"location.origin !== "https://family.example""#))
        XCTAssertTrue(script.contains(#"app: "0.6.0""#))
        XCTAssertTrue(script.contains("bridge: 1"))
    }

    func testAHiddenRunCannotLeaveTheHome() {
        XCTAssertTrue(Bridge.hidden.contains("background"))
        XCTAssertFalse(Bridge.hidden.contains("server"))
        XCTAssertFalse(Bridge.visible(phone: true).contains("background"))
    }

    func testOrigins() {
        XCTAssertTrue(ShellView.sameOrigin(URL(string: "https://family.example/#/today")!, "https://family.example"))
        XCTAssertTrue(ShellView.sameOrigin(URL(string: "https://FAMILY.example:443/x")!, "https://family.example"))
        XCTAssertFalse(ShellView.sameOrigin(URL(string: "https://family.example.evil/x")!, "https://family.example"))
        XCTAssertFalse(ShellView.sameOrigin(URL(string: "http://family.example/x")!, "https://family.example"))
        XCTAssertTrue(ShellView.sameOrigin(URL(string: "http://192.168.1.4:8080/")!, "http://192.168.1.4:8080"))
    }

    func testFamilyIsKnownByItsManifest() {
        XCTAssertTrue(FamilyCheck.isFamily(Data(#"{"name":"OpenTodo Family"}"#.utf8)))
        XCTAssertTrue(FamilyCheck.isFamily(Data(#"{"name":"OpenTodoFamily"}"#.utf8)))
        XCTAssertFalse(FamilyCheck.isFamily(Data(#"{"name":"OpenTodo"}"#.utf8)))
        XCTAssertFalse(FamilyCheck.isFamily(Data("<html>".utf8)))
    }
}

final class PlacesTests: XCTestCase {
    func testTheHuesAreGroundAndInk() {
        let places = Places.parse(##"{"places":[],"hues":{"orange":["#ffe9e1","#8b3104"],"x');":["#000000","#ffffff"],"blue":["red","#ffffff"]}}"##)!
        XCTAssertEqual(Array(places.hues.keys), ["orange"])
        XCTAssertEqual(places.hues["orange"]?.ground, Places.colour("#ffe9e1"))
        XCTAssertNil(places.hues["orange"]?.full)
    }

    func testTheHuesHaveTheirFullColourToo() {
        let places = Places.parse(##"{"places":[],"hues":{"orange":["#ffe9e1","#8b3104","#ff8a3d","#4a1c00"]}}"##)!
        XCTAssertEqual(places.hues["orange"]?.full, Places.colour("#ff8a3d"))
        XCTAssertEqual(places.hues["orange"]?.onFull, Places.colour("#4a1c00"))
    }

    func testThePageSaysItsPlacesInItsLanguage() {
        let places = Places.parse(##"{"places":[{"id":"today","label":"Oggi"},{"id":"lists","label":"Liste"}],"current":"lists","add":"Nuova faccenda","colours":{"bar":"#ffffff","ink":"#17191c"},"dark":true}"##)!
        XCTAssertEqual(places.places.map(\.id), ["today", "lists"])
        XCTAssertEqual(places.places.map(\.label), ["Oggi", "Liste"])
        XCTAssertEqual(places.current, "lists")
        XCTAssertNotNil(places.colours["bar"])
        XCTAssertEqual(places.dark, true)
        XCTAssertEqual(places.add, "Nuova faccenda")
    }

    func testWhatIsNotAPlaceIsLeftOut() {
        let places = Places.parse(#"{"places":[{"id":"x');alert(1)//","label":"Bad"},{"id":"meals","label":" "},{"id":"home","label":"Home"}],"current":"../x","colours":{"bar":"red"}}"#)!
        XCTAssertEqual(places.places.map(\.id), ["home"])
        XCTAssertNil(places.current)
        XCTAssertTrue(places.colours.isEmpty)
        XCTAssertNil(places.dark)
        XCTAssertNil(places.add)
        XCTAssertNil(Places.parse("<html>"))
    }

    func testEveryPlaceHasASymbol() {
        for id in ["today", "lists", "cleaning", "meals", "home"] {
            XCTAssertNotNil(UIImage(systemName: Places.symbols[id]!), id)
        }
        XCTAssertEqual(Places.script("lists"), ##"location.hash = "#/lists""##)
    }
}

final class ShoppingTests: XCTestCase {
    func testTheHomeItsFacesAndTheColourOfEachAisle() {
        let shown = ShoppingShown.parse(##"{"title":"Spesa","home":"Casa Rossi","faces":[{"name":"Ari","letter":"A","hue":"orange"},{"name":"x","letter":""}],"sections":[{"name":"Frutta","aisle":"produce","items":[]},{"name":"Mio","aisle":"../x","items":[]},{"name":"Feste","hue":"pink","items":[]},{"name":"Brutto","hue":"<b>","items":[]}]}"##)!
        XCTAssertEqual(shown.home, "Casa Rossi")
        XCTAssertEqual(shown.faces, [ShoppingShown.Face(name: "Ari", letter: "A", hue: "orange")])
        // An older server does not say the colour: a ready-made aisle has its own.
        XCTAssertEqual(shown.sections.map(\.hue), ["green", "slate", "pink", "slate"])
        XCTAssertNil(shown.me)
        XCTAssertNil(shown.evening)
    }

    func testThingsAreDrawnUnderTheSky() {
        let shown = ShoppingShown.parse(##"{"title":"Spesa","me":{"name":"Ari","letter":"A","hue":"orange"},"scene":{"evening":true},"sections":[{"hue":"blue","items":[{"id":"a","name":"latte","drawing":"food-milk"},{"id":"b","name":"x","drawing":"../x"}]}],"ticked":[{"id":"c","name":"mele","drawing":"food-apple"}]}"##)!
        XCTAssertEqual(shown.me?.name, "Ari")
        XCTAssertEqual(shown.evening, true)
        XCTAssertEqual(shown.sections[0].items.map(\.drawing), ["food-milk", nil])
        XCTAssertEqual(shown.ticked[0].drawing, "food-apple")
    }

    func testAThingIsSomebodys() {
        let items = ShoppingShown.parse(##"{"title":"Spesa","sections":[{"items":[{"id":"a","name":"latte","face":{"name":"Ari","letter":"A","hue":"orange","drawing":"cat"},"whose":"ci pensa Ari","claim":"Non ci penso io"},{"id":"b","name":"pane","face":{"letter":""}}]}]}"##)!.sections[0].items
        XCTAssertEqual(items[0].face, ShoppingShown.Face(name: "Ari", letter: "A", hue: "orange", drawing: "cat"))
        XCTAssertEqual(items[0].whose, "ci pensa Ari")
        XCTAssertEqual(items[0].claim, "Non ci penso io")
        // An older page, or a helper's, says none of it.
        XCTAssertEqual(items[1], ShoppingShown.Item(id: "b", name: "pane"))
    }

    func testThePageSaysWhatToShowInItsWords() {
        let shown = ShoppingShown.parse(##"{"title":"Spesa","left":"3 cose","sections":[{"name":"Frigo","items":[{"id":"a","name":"latte","detail":"2"}]},{"items":[{"id":"b","name":"pane"}]}],"ticked":[{"id":"c","name":"uova"}],"lists":[{"id":"l1","name":"Farmacia"}],"notice":{"text":"latte: nel carrello","undo":true,"n":4},"words":{"undo":"Annulla"}}"##)!
        XCTAssertEqual(shown.title, "Spesa")
        XCTAssertEqual(shown.sections.map(\.name), ["Frigo", nil])
        XCTAssertEqual(shown.sections[0].items[0], ShoppingShown.Item(id: "a", name: "latte", detail: "2"))
        XCTAssertNil(shown.sections[1].items[0].detail)
        XCTAssertEqual(shown.ticked.map(\.name), ["uova"])
        XCTAssertEqual(shown.lists.map(\.id), ["l1"])
        XCTAssertEqual(shown.notice, ShoppingShown.Notice(text: "latte: nel carrello", undo: true, n: 4))
        XCTAssertEqual(shown.words["undo"], "Annulla")
    }

    func testWhatIsNotAViewIsNothing() {
        XCTAssertNil(ShoppingShown.parse("<html>"))
        XCTAssertNil(ShoppingShown.parse(#"{"sections":[]}"#))
        XCTAssertEqual(ShoppingShown.parse(#"{"title":"S","sections":[{"items":[{"id":"","name":"x"},{"id":"a","name":" "}]}]}"#)!.sections[0].items, [])
    }

    func testAnIntentIsDataInTheScript() {
        let script = ShoppingShown.script(["kind": "add", "line": "'); alert(1); ('"])!
        XCTAssertTrue(script.hasPrefix("dispatchEvent(new CustomEvent('family-intent', { detail: {"))
        XCTAssertTrue(script.contains(#""line":"'); alert(1); ('""#))
    }
}

final class TodayTests: XCTestCase {
    func testThePageSaysTheDayInItsWords() {
        let shown = TodayShown.parse(##"{"title":"Oggi","lead":"giovedì","home":"Casa Rossi","faces":[{"name":"Ari","letter":"A","hue":"orange"}],"day":[{"above":["Cena",null,"Sam"],"text":"Pasta al forno","face":{"name":"Sam","letter":"S","hue":"blue"}},{"above":["x"],"text":" "}],"groups":[{"name":"Tue","take":false,"rows":[{"id":"c1","name":"Lavastoviglie","below":"Cucina","picture":{"key":"utensils-crossed","hue":"orange"},"tick":true}]},{"name":"Chi può?","take":true,"rows":[{"id":"c2","name":"Vetro","picture":{"key":"../x","hue":"teal"},"face":{"name":"Sam","letter":"S","hue":"blue"},"tick":true}]},{"name":"Vuoto","rows":[]}],"done":[{"name":"Letto","face":{"name":"Lia","letter":"L","hue":"pink"}}],"words":{"take":"Prendo io"}}"##)!
        XCTAssertEqual(shown.home, "Casa Rossi")
        XCTAssertEqual(shown.day.map(\.text), ["Pasta al forno"])
        XCTAssertEqual(shown.day.map(\.above), ["Cena · Sam"])
        XCTAssertEqual(shown.day.map(\.face?.name), ["Sam"])
        XCTAssertEqual(shown.groups.map(\.name), ["Tue", "Chi può?"])
        XCTAssertEqual(shown.groups[0].rows[0].picture, ShoppingShown.Picture(key: "utensils-crossed", hue: "orange"))
        XCTAssertNil(shown.groups[1].rows[0].picture)
        XCTAssertEqual(shown.groups[1].rows[0].face?.name, "Sam")
        XCTAssertTrue(shown.groups[1].take)
        XCTAssertEqual(shown.done.map(\.name), ["Letto"])
        XCTAssertEqual(shown.words["take"], "Prendo io")
        XCTAssertNil(TodayShown.parse("<html>"))
    }

    func testEachChorePictureOfThePageHasADrawing() {
        for key in ["utensils", "utensils-crossed", "washing-machine", "shirt", "trash-2", "sprout", "flower-2", "paw-print", "bed-double", "toy-brick",
                    "backpack", "book-open", "bath", "brush-cleaning", "chef-hat", "refrigerator", "shopping-cart", "car", "package", "note"] {
            XCTAssertNotNil(Drawings.all["chore-\(key)"], key)
        }
        XCTAssertNotNil(Drawings.all["house"])
        // Every shape is only M, L, C and Z, with the numbers each one takes.
        let url = Bundle.main.url(forResource: "drawings", withExtension: "json")!
        let o = try! JSONSerialization.jsonObject(with: Data(contentsOf: url)) as! [String: [String: Any]]
        for (name, d) in o {
            for part in d["parts"] as! [[String: Any]] {
                for (letter, numbers) in Drawings.commands(part["p"] as! String) {
                    XCTAssertEqual(["M": 2, "L": 2, "C": 6, "Z": 0][letter], numbers.count, "\(name) \(letter)")
                }
            }
        }
    }

    func testTheHouseMyTilesAndTheFacesDrawn() {
        let shown = TodayShown.parse(##"{"title":"Mercoledì","lead":"23 dicembre","home":"Casa","faces":[],"me":{"name":"Ari","letter":"A","hue":"orange","drawing":"cat","mood":"happy"},"scene":{"lit":12,"evening":true},"calm":"La tua parte è fatta","groups":[{"name":"Ari, 2 cose","take":false,"mine":true,"rows":[{"id":"c1","name":"Pacco","picture":{"key":"package","hue":"orange"},"tick":true}]},{"name":"Altri","take":false,"people":true,"rows":[{"id":"c2","name":"Letto","picture":{"key":"note","hue":"blue"},"face":{"name":"Bo","letter":"B","hue":"teal","drawing":"../x","mood":"sad"},"tick":true}]}],"done":[],"words":{}}"##)!
        XCTAssertEqual(shown.me, ShoppingShown.Face(name: "Ari", letter: "A", hue: "orange", drawing: "cat", mood: "happy"))
        XCTAssertEqual(shown.scene, TodayShown.Scene(lit: 8, evening: true))
        XCTAssertEqual(shown.calm, "La tua parte è fatta")
        XCTAssertEqual(shown.groups.map(\.mine), [true, false])
        XCTAssertEqual(shown.groups.map(\.people), [false, true])
        XCTAssertEqual(TodayScreen.byPerson(shown.groups[1].rows).map(\.name), ["Bo"])
        XCTAssertEqual(shown.groups[1].rows[0].face, ShoppingShown.Face(name: "Bo", letter: "B", hue: "teal"))
        XCTAssertEqual(shown.groups[1].rows[0].picture?.key, "note")
    }

    func testALaunchCanOpenAPageOfTheHomeOnly() {
        XCTAssertEqual(AppModel.launchPath(["Family", "-open", "/#/lists"]), "/#/lists")
        XCTAssertEqual(AppModel.launchPath(["Family", "-open", "https://elsewhere.example"]), "/")
        XCTAssertNil(AppModel.launchPath(["Family"]))
    }

    func testTheDisplayLettersAreThere() {
        XCTAssertNotNil(UIFont(name: "FamiljenGrotesk-Bold", size: 20))
    }

    func testAPhoneDrawsToday() {
        XCTAssertTrue(Bridge.visible(phone: true).contains("today"))
        XCTAssertFalse(Bridge.visible(phone: false).contains("today"))
    }
}
