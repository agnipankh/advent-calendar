## ADDED Requirements

### Requirement: Season year follows the visitor's date
The system SHALL derive the season year from the visitor's local date. From 1 November to 31 December the season year SHALL be the current year. From 1 January to 31 October it SHALL be the previous year.

#### Scenario: November before the season
- **WHEN** the local date is 10 November 2026
- **THEN** the season year is 2026

#### Scenario: January after the season
- **WHEN** the local date is 3 January 2027
- **THEN** the season year is 2026

### Requirement: Days unlock on their date
Day N (1–25) SHALL be unlocked when the visitor's local date is on or after N December of the season year. Unlocked days SHALL be openable in any order. The date SHALL be re-read at the moment a day is activated, so a page left open across midnight or a season change applies the current date.

#### Scenario: Before December
- **WHEN** the local date is 30 November 2026
- **THEN** no day is unlocked

#### Scenario: Mid season
- **WHEN** the local date is 12 December 2026
- **THEN** days 1–12 are unlocked and days 13–25 are locked

#### Scenario: Page left open across midnight
- **WHEN** the page was loaded on 4 December and a visitor activates day 5 just after midnight
- **THEN** day 5 opens

#### Scenario: After the season
- **WHEN** the local date is 3 January 2027
- **THEN** all 25 days are unlocked

### Requirement: Countdown figures
The system SHALL report the season phase (`before`, `during`, `christmas`, `after`), the number of days until 1 December, the number of days until 25 December, and for a locked day the number of days until it opens. Day differences SHALL be calendar-day differences, unaffected by daylight-saving changes.

#### Scenario: Sleeps until a locked day
- **WHEN** the local date is 9 December 2026 and the day is 12
- **THEN** the day opens in 3 days

#### Scenario: Christmas Day
- **WHEN** the local date is 25 December 2026
- **THEN** the phase is `christmas` and days until Christmas is 0

### Requirement: Preview override
The system SHALL accept `?date=YYYY-MM-DD` to substitute the visitor's date and `?preview=all` to unlock every day. An invalid `date` value SHALL be ignored and the real date used. The page SHALL show a visible notice whenever an override is active.

#### Scenario: Date override
- **WHEN** the page URL has `?date=2026-12-05` on 10 November 2026
- **THEN** days 1–5 are unlocked and the page shows a preview notice

#### Scenario: Invalid date override
- **WHEN** the page URL has `?date=2026-13-45`
- **THEN** the real date is used and no preview notice is shown

#### Scenario: Preview all
- **WHEN** the page URL has `?preview=all` on 10 November 2026
- **THEN** all 25 days are unlocked
