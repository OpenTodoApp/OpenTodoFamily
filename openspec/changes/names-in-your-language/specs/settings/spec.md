## ADDED Requirements

### Requirement: The app's own names are in the reader's language

Mealtimes and aisles that still have a name the app gave them SHALL be shown in the language chosen on the device, on the
shared tablet too. A name that someone gave SHALL be shown as it was written. OpenTodo SHALL keep the name it has.

#### Scenario: German in a home set up in English
- **WHEN** Sam chooses Deutsch in a home whose meals are "Breakfast", "Lunch" and "Dinner"
- **THEN** Sam reads Frühstück, Mittagessen and Abendessen, and Ari still reads the English names

#### Scenario: Renamed
- **WHEN** someone calls "Lunch" "Packed lunch", and then takes it back with Undo
- **THEN** everyone reads "Packed lunch", and afterwards lunch in their own language again

### Requirement: A chosen language comes back

The language a person chose on a device of their own SHALL be used where they sign in next, when nothing was chosen there.
A choice made on the device SHALL win. The shared tablet SHALL NOT change a person's language. Without a network the choice
SHALL apply on the device. Choosing it twice SHALL have the same effect as once.

#### Scenario: A browser that forgets
- **WHEN** Sam chose Deutsch, the browser forgets the site, and Sam signs in again
- **THEN** the app is in German

#### Scenario: Signed out
- **WHEN** a request to keep a language arrives without a sign-in
- **THEN** it is refused

#### Scenario: A language the app does not have
- **WHEN** a request names one
- **THEN** it is refused and nothing changes
