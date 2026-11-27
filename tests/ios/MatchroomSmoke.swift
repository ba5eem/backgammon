import XCTest

final class MatchroomSmoke: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.cyclebyte.backgammon.test")

    override func setUp() {
        continueAfterFailure = false
        app.launch()
    }

    private func button(_ label: String) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "identifier == %@ OR label == %@", label, label)).firstMatch
    }

    private func reveal(_ element: XCUIElement) {
        for _ in 0..<6 where !element.isHittable {
            app.swipeUp()
        }
        XCTAssertTrue(element.isHittable, element.debugDescription)
    }

    private func capture(_ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    func testAppearanceAndCareerRestore() {
        XCTAssertTrue(button("open-settings").waitForExistence(timeout: 25))
        capture("career-initial")
        button("open-settings").tap()
        XCTAssertTrue(button("Dark").waitForExistence(timeout: 5))
        button("Dark").tap()
        reveal(button("Chrome"))
        button("Chrome").tap()
        capture("settings-dark")
        button("Back").tap()

        if button("resume-career").exists {
            button("resume-career").tap()
        } else {
            reveal(button("quick-match"))
            button("quick-match").tap()
            let start = button("start-selected-match")
            reveal(start)
            start.tap()
        }
        let board = app.descendants(matching: .any)["backgammon-board"].firstMatch
        XCTAssertTrue(board.waitForExistence(timeout: 8))
        XCTAssertTrue(app.windows.firstMatch.frame.contains(board.frame))
        capture("career-board-chrome")

        app.terminate()
        app.launch()
        XCTAssertTrue(button("resume-career").waitForExistence(timeout: 15))
        button("resume-career").tap()
        XCTAssertTrue(board.waitForExistence(timeout: 8))
        capture("restored-board")
    }
}
