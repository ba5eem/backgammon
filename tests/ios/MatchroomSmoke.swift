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

    func testTrainingUsesBundledEngine() {
        XCTAssertTrue(button("open-settings").waitForExistence(timeout: 25))
        button("open-settings").tap()
        let training = button("Training")
        reveal(training)
        training.tap()
        let checker = button("Practice checker play")
        XCTAssertTrue(checker.waitForExistence(timeout: 10))
        checker.tap()
        let hint = button("Hint")
        reveal(hint)
        hint.tap()
        let recommendation = app.staticTexts.matching(
            NSPredicate(format: "label BEGINSWITH %@", "Suggested turn:")
        ).firstMatch
        reveal(recommendation)
        XCTAssertTrue(recommendation.exists)
        capture("offline-engine-training")
    }
}

// This case is selected explicitly after the isolated simulator app is seeded.
final class MatchroomSeededSmoke: XCTestCase {
    func testCompletesRatedMatchAndOpensReview() {
        continueAfterFailure = false
        let app = XCUIApplication(bundleIdentifier: "com.cyclebyte.backgammon.final-qa")
        app.launch()

        let resume = app.buttons["resume-career"]
        XCTAssertTrue(resume.waitForExistence(timeout: 25))
        resume.tap()
        let lastChecker = app.buttons["point-1"]
        XCTAssertTrue(lastChecker.waitForExistence(timeout: 10))
        lastChecker.tap()
        app.buttons["off-player"].tap()
        app.buttons["confirm"].tap()
        XCTAssertTrue(app.staticTexts["You win the match"].waitForExistence(timeout: 10))
        app.buttons["review-match"].tap()
        XCTAssertTrue(app.staticTexts["Match review"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.staticTexts["Won 5–0"].exists)
        let screenshot = XCTAttachment(screenshot: app.screenshot())
        screenshot.name = "rated-match-review"
        screenshot.lifetime = .keepAlways
        add(screenshot)
    }
}
