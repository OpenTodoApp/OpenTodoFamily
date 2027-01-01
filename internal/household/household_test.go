package household

import (
	"slices"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

func TestRepeat(t *testing.T) {
	for rule, want := range map[string]Repeat{
		"every day": {1, "fixed", ""}, "Every 14 days": {14, "fixed", ""}, "every week": {7, "fixed", ""},
		"every 2 weeks after completion": {14, "elastic", ""}, "every monday, thursday": {7, "fixed", "every monday, thursday"},
		"every month": {7, "fixed", "every month"}, "every 0 days": {7, "fixed", "every 0 days"},
	} {
		if got := repeat(rule); *got != want {
			t.Errorf("%s: %+v", rule, *got)
		}
	}
	if repeat("") != nil || (*Repeat)(nil).rule() != "" {
		t.Error("no rule is not a rule")
	}
	for _, rule := range []string{"every day", "every 3 days after completion", "every monday, thursday", "every 3 months"} {
		if got := repeat(rule).rule(); got != rule {
			t.Errorf("%s became %s", rule, got)
		}
	}
}

// People do things by hand in OpenTodo that the app never does. Nothing may break or disappear without a reason.
func TestOddData(t *testing.T) {
	now := time.Date(2026, 3, 2, 12, 0, 0, 0, time.UTC)
	at := func(ago time.Duration) *opentodo.Millis { m := opentodo.Millis(now.Add(-ago).UnixMilli()); return &m }
	who := func(names string) map[string]any { return map[string]any{"who": names} }
	l := Lists{Chores: "c", People: "p", Shopping: "s", Holders: "holders", Who: "who", Asked: "asked", Drawing: "drawing", Colour: "colour", Quantity: "quantity"}
	s := &source{
		workspace: opentodo.Workspace{ID: "w", Name: "Home", Members: []opentodo.Member{
			{UserID: "ari", Name: "Ari"}, {UserID: "sam", Name: "Sam"}, {UserID: "bot", Name: "Robot", Kind: "agent"}}},
		projects: map[string]opentodo.Project{"c": {}, "p": {}, "s": {}},
		sections: []opentodo.Section{
			{ID: "garden", ProjectID: "c", Name: "Garden", Position: 2}, {ID: "kitchen", ProjectID: "c", Name: " Kitchen ", Position: 1},
			{ID: "holders", ProjectID: "c", Name: "Who looks after what"}, {ID: "gone", ProjectID: "c", Name: "Attic", DeletedAt: at(0)},
			{ID: "elsewhere", ProjectID: "x", Name: "Work"}, {ID: "veg", ProjectID: "s", Name: "Veg", Aisle: "produce"}, {ID: "rest", ProjectID: "s", Name: "Rest", Position: 9}},
		people: []opentodo.Task{
			{ID: "bo", Title: "Bo", Fields: map[string]any{"drawing": "Turtle", "colour": "TEAL"}},
			{ID: "bo2", Title: "bo"}, {ID: "sam2", Title: "SAM"}, {ID: "left", Title: "Lou", AssigneeID: "lou"}, {ID: "empty", Title: "  "},
			{ID: "looks", Title: "Anything", AssigneeID: "ari", Fields: map[string]any{"drawing": "dragon", "colour": "beige"}}},
		chores: []opentodo.Task{
			{ID: "h1", Title: "kitchen", SectionID: "holders", Fields: map[string]any{"who": "sam, , Nobody, bo, Sam", "asked": "Sam→Ari"}},
			{ID: "h2", Title: "Garden", SectionID: "holders", Fields: map[string]any{"who": "Ari", "asked": "Sam → Bo"}},
			{ID: "h3", Title: "A heading of ours", SectionID: "holders"},
			{ID: "undated", Title: "Undated", SectionID: "elsewhere"},
			{ID: "stranger", Title: "Stranger", AssigneeID: "lou"}, {ID: "unknown", Title: "Unknown name", AssigneeID: "ari", Fields: who("Grandpa")},
			{ID: "number", Title: "A number", AssigneeID: "ari", Fields: map[string]any{"who": 7}},
			{ID: "both", Title: "Both", AssigneeID: "ari", Fields: who("bo")},
			{ID: "sub", Title: "Step", ParentID: "both"}, {ID: "trash", Title: "Trash", DeletedAt: at(0)},
			{ID: "days", Title: "Days", Due: &opentodo.Due{Date: "2026-03-02"}, Recurrence: "every month", AssigneeID: "sam"},
			{ID: "over", Title: "Over", Due: &opentodo.Due{Date: "2026-03-03"}, Recurrence: "every day", AssigneeID: "sam"},
			{ID: "old", Title: "Old", CompletedAt: at(49 * time.Hour)}, {ID: "skipped", Title: "Skipped", CompletedAt: at(0), Skipped: true},
			{ID: "r1", Title: "Days", SeriesID: "days", OccurrenceDate: "2026-03-01", CompletedAt: at(time.Hour), CompletedBy: "ari", Fields: who("?")},
			{ID: "r0", Title: "Days", SeriesID: "days", OccurrenceDate: "2026-02-28", CompletedAt: at(2 * time.Hour), CompletedBy: "ari"}},
		shopping: []opentodo.Task{{ID: "milk", Title: "Milk"}, {ID: "kale", Title: "Kale", SectionID: "veg", CompletedAt: at(72 * time.Hour)},
			{ID: "leek", Title: "Leek", SectionID: "veg", CompletedAt: at(time.Hour), Fields: map[string]any{"quantity": "2"}}},
		members:  []string{"ari", "sam"},
		standIns: map[string]store.StandIn{"days": {ChoreID: "days", Day: "2026-03-02", Who: "Bo"}, "over": {ChoreID: "over", Day: "2026-03-02", AssigneeID: "ari"}},
	}
	h := s.household(l, now)

	names := []string{}
	for _, p := range h.People {
		names = append(names, p.Name)
	}
	if !slices.Equal(names, []string{"Ari", "Sam", "Bo"}) {
		t.Errorf("people: %v", names)
	}
	if ari, bo := h.named("ari"), h.named("Bo"); ari.Icon != "dragon" || !slices.Contains(hues, ari.Hue) || bo.Icon != "turtle" || bo.Hue != "teal" {
		t.Errorf("%+v %+v", ari, bo)
	}
	if len(h.Areas) != 2 || h.Areas[0].Name != "Kitchen" || !slices.Equal(h.Areas[0].HolderIDs, []string{"sam", "bo"}) || h.Areas[0].Passing == nil || *h.Areas[0].Passing != (Passing{From: "sam", To: "ari"}) {
		t.Errorf("areas: %+v", h.Areas)
	}
	if h.Areas[1].Passing != nil {
		t.Error("someone who does not hold an area cannot pass it")
	}
	got := map[string]string{}
	for _, c := range h.Chores {
		s := "anyone"
		if c.HolderID != nil {
			s = *c.HolderID
		}
		if c.StandIn != nil {
			s += " today " + *c.StandIn.PersonID
		}
		got[c.ID] = s
	}
	want := map[string]string{"undated": "anyone", "stranger": "anyone", "unknown": "anyone", "number": "ari", "both": "bo", "days": "bo today sam", "over": "ari"}
	if len(got) != len(want) {
		t.Errorf("chores: %v", got)
	}
	for id, w := range want {
		if got[id] != w {
			t.Errorf("%s: %q, want %q", id, got[id], w)
		}
	}
	if c := h.Completions; len(c) != 2 || c[0].ChoreID != "days" || c[0].Day != "2026-02-28" || *c[0].PersonID != "ari" || c[1].PersonID != nil {
		t.Errorf("completions: %+v", c)
	}
	if len(h.Shopping) != 2 || h.Shopping[0].SectionID != "" || h.Shopping[1].Quantity != "2" || !slices.Equal(h.Bought, []Bought{{"Kale", "veg", false}}) {
		t.Errorf("shopping: %+v %+v", h.Shopping, h.Bought)
	}
}

// A home with nothing in it sends empty lists, never null.
func TestEmpty(t *testing.T) {
	h := (&source{}).household(Lists{Chores: "c", People: "p", Shopping: "s"}, time.Now())
	if h.People == nil || h.Chores == nil || h.Completions == nil || h.Areas == nil || h.Aisles == nil || h.Shopping == nil || h.Lists == nil || h.Bought == nil || h.Meals == nil || h.Mealtimes == nil || h.Recipes == nil || len(h.Missing) != 5 {
		t.Errorf("%+v", h)
	}
}
