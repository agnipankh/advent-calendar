## ADDED Requirements

### Requirement: Tree of 25 days
The page SHALL show a Christmas tree with one ornament for each of days 1–24 and a star at the top for day 25. Each SHALL display its day number. Ornament placement SHALL be stable across reloads and screen sizes, and no two ornaments SHALL overlap.

#### Scenario: All days present
- **WHEN** the page loads
- **THEN** 24 ornaments and one star are shown, each labelled with a distinct day from 1 to 25

#### Scenario: Stable placement
- **WHEN** the page is reloaded or resized
- **THEN** each day keeps the same place on the tree

### Requirement: Day states are distinguishable
Each day SHALL appear as locked, available, or opened, and the difference SHALL NOT rely on colour alone. The current date's day SHALL be highlighted while it is unopened.

#### Scenario: Today's ornament
- **WHEN** the date is 5 December and day 5 has not been opened
- **THEN** day 5 is visibly highlighted and its accessible name says it is ready to open

### Requirement: Opening a day shows its story card
Activating an unlocked day SHALL mark it opened and show a card with the day's title, place, story, and activity, plus that day's place in the countdown (day 1 reads "24 days to Christmas", day 24 "Christmas Eve", day 25 "Christmas Day"). The label belongs to the day and SHALL NOT change with the date on which the card is viewed. The card SHALL close by its close button, the Escape key, or a click outside it, and focus SHALL return to the day that opened it.

#### Scenario: Open and close
- **WHEN** a visitor activates unlocked day 3 and then presses Escape
- **THEN** the card for day 3 is shown, then closed, day 3 appears opened, and focus is on day 3

#### Scenario: Countdown label belongs to the day
- **WHEN** a visitor opens day 1 on 12 December
- **THEN** the card reads "24 days to Christmas"

#### Scenario: Reopen
- **WHEN** a visitor activates a day that is already opened
- **THEN** its card is shown again

### Requirement: Locked days explain themselves
Activating a locked day SHALL NOT open it and SHALL show a message stating the date it opens and how many days remain. The message SHALL be announced to assistive technology.

#### Scenario: Locked tap
- **WHEN** the date is 9 December and a visitor activates day 12
- **THEN** day 12 stays locked and a message says it opens on 12 December in 3 sleeps

### Requirement: Countdown plaque
The page SHALL show a plaque with the countdown: days until the first ornament before December, days until Christmas during the season, and a Christmas greeting on and after 25 December.

#### Scenario: Before the season
- **WHEN** the date is 10 November 2026
- **THEN** the plaque says the first ornament opens in 21 sleeps

### Requirement: Keyboard and assistive access
Every day and control SHALL be reachable and operable by keyboard, have an accessible name, and show a visible focus indicator. Touch targets SHALL be at least 44 CSS pixels on any viewport at least 320 CSS pixels wide; short viewports SHALL scroll rather than shrink the scene below that width.

#### Scenario: Keyboard open
- **WHEN** a visitor tabs to an unlocked day and presses Enter
- **THEN** its card opens

### Requirement: Scene responds to progress
The scene SHALL light more of the tree as more days are opened, and SHALL show the moon in its real phase for the effective date.

#### Scenario: Progress lights the tree
- **WHEN** a visitor opens another day
- **THEN** more tree lights are lit than before

### Requirement: Reduced motion and offline resilience
When the visitor prefers reduced motion, the page SHALL NOT run continuous animation. The page SHALL work when opened directly from disk and when fonts fail to load.

#### Scenario: Reduced motion
- **WHEN** the visitor's system requests reduced motion
- **THEN** snowfall and twinkling are static and cards appear without movement
