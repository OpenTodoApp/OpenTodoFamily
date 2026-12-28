package household

import (
	"strings"
	"testing"
)

// Every language writes every name a person reads, so that a home in it is never made with an empty list or a blank
// field. A language added later must pass this too.
func TestEveryLanguageHasAllWords(t *testing.T) {
	for lang, w := range languages {
		for name, word := range map[string]string{
			"chores": w.chores, "people": w.people, "shopping": w.shopping, "holders": w.holders,
			"roles": w.roles, "role": w.role, "may": w.may, "mayPeople": w.mayPeople, "mayChores": w.mayChores,
			"who": w.who, "asked": w.asked, "drawing": w.drawing, "colour": w.colour, "quantity": w.quantity,
			"choresNote": w.choresNote, "peopleNote": w.peopleNote, "mealsNote": w.mealsNote,
			"meals": w.meals, "ingredients": w.ingredients, "method": w.method,
			"turns": w.turns, "away": w.away, "dates": w.dates, "since": w.since,
			"birthdayOf": w.birthdayOf, "birthday": w.birthday,
			"appointments": w.appointments, "whose": w.whose, "where": w.where,
			"picture": w.picture, "place": w.place, "stars": w.stars, "stay": w.stay, "home": w.home,
			"confirm": w.confirm, "yes": w.yes, "holidays": w.holidays, "leftOut": w.leftOut,
			"schoolDay": w.schoolDay, "rewards": w.rewards, "askedBy": w.askedBy,
		} {
			if strings.TrimSpace(word) == "" {
				t.Errorf("%s: %s is empty", lang, name)
			}
		}
		if len(w.mealtimes) < 3 {
			t.Errorf("%s: %d mealtimes, and a day has three", lang, len(w.mealtimes))
		}
		for _, aisle := range aisleOrder {
			if strings.TrimSpace(w.aisles[aisle]) == "" {
				t.Errorf("%s: the aisle %q has no name", lang, aisle)
			}
		}
	}
}

// The words of a language that is not there fall back to English, rather than to nothing.
func TestALanguageThatIsNotThereSpeaksEnglish(t *testing.T) {
	if got := say("xx"); got.chores != languages["en"].chores {
		t.Errorf("an unknown language says %q, not English", got.chores)
	}
	if got := say("ru"); got.chores != "Дела" {
		t.Errorf("Russian says %q for the chores", got.chores)
	}
}
