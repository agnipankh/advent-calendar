## ADDED Requirements

### Requirement: Opened days are remembered per season
The system SHALL store the set of opened days on the device under a key that includes the season year, and SHALL restore it on load. Progress from one season SHALL NOT appear in another.

#### Scenario: Reload keeps progress
- **WHEN** a visitor opens days 1 and 3 and reloads the page
- **THEN** days 1 and 3 are shown as opened

#### Scenario: New season starts empty
- **WHEN** progress exists for season 2026 and the season year is 2027
- **THEN** no day is shown as opened

### Requirement: Stored progress is validated
The system SHALL treat stored progress as untrusted. Values that are not integers from 1 to 25 SHALL be dropped, duplicates removed, and unreadable data treated as empty.

#### Scenario: Corrupt data
- **WHEN** the stored value is not valid JSON
- **THEN** no day is shown as opened and the page works normally

#### Scenario: Out-of-range values
- **WHEN** the stored value is `[3, 3, 99, "x", 1]`
- **THEN** the opened days are 1 and 3

### Requirement: Storage failure is not fatal
The system SHALL keep working for the current visit when device storage is unavailable.

#### Scenario: Storage blocked
- **WHEN** reading or writing storage throws
- **THEN** days can still be opened and are shown as opened until the page is closed

### Requirement: Preview does not change real progress
While a preview override is active, the system SHALL NOT write progress to device storage.

#### Scenario: Previewing all days
- **WHEN** a visitor opens day 20 with `?preview=all` and later loads the page without an override on 2 December
- **THEN** day 20 is not shown as opened
