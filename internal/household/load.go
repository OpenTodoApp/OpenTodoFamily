package household

import (
	"slices"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Load is how the work of the home was shared lately, as counts by person. The app never shows them as numbers: they
// choose whom a free chore is offered to, and draw the shapes of the week.
type Load struct {
	// Lately is how many chores each person did in the fourteen days before today.
	Lately map[string]int `json:"lately"`
	// Week is the week the app looks back on; nil when OpenTodo does not say who adds things.
	Week *Week `json:"week,omitempty"`
}

// Week is Monday to Sunday: the one that ends this Sunday, or on a Monday the one before.
type Week struct {
	From string `json:"from"`
	// Doing is chores done, things bought and ticked on a list, meals cooked, by person.
	Doing map[string]int `json:"doing"`
	// Thinking is what was added: chores, things to buy and on lists, meals planned, by person.
	Thinking map[string]int `json:"thinking"`
	// Rooms is how much was done and added in each room, by area.
	Rooms map[string]int `json:"rooms"`
}

const fortnight = 14 * 24 * time.Hour

// weekFrom is the Monday of the week looked back on.
func weekFrom(today time.Time) time.Time {
	monday := today.AddDate(0, 0, -((int(today.Weekday()) + 6) % 7))
	if monday.Equal(today) {
		return monday.AddDate(0, 0, -7)
	}
	return monday
}

func within(at *opentodo.Millis, from, to time.Time) bool {
	return at != nil && !at.Time().Before(from) && at.Time().Before(to)
}

func (s *source) load(h *Household, l Lists, now time.Time) *Load {
	y, m, d := now.Date()
	today := time.Date(y, m, d, 0, 0, 0, 0, now.Location())
	load := &Load{Lately: map[string]int{}}
	from := weekFrom(today)
	to := from.AddDate(0, 0, 7)
	week := &Week{From: from.Format(time.DateOnly), Doing: map[string]int{}, Thinking: map[string]int{}, Rooms: map[string]int{}}
	knows := false
	isArea := func(id string) bool { return slices.ContainsFunc(h.Areas, func(a Area) bool { return a.ID == id }) }
	count := func(into map[string]int, id *string) {
		if id != nil {
			into[*id]++
		}
	}
	added := func(t opentodo.Task) bool {
		knows = knows || t.CreatedBy != ""
		// The record of a finished day is made by finishing it, not by anyone thinking of it.
		if t.DeletedAt != nil || t.SeriesID != "" || t.CreatedBy == "" || !within(t.CreatedAt, from, to) {
			return false
		}
		count(week.Thinking, h.holder(t.CreatedBy, ""))
		return true
	}
	for _, t := range s.chores {
		if t.ParentID != "" || t.SectionID == l.Holders {
			continue
		}
		if worth(t, l) > 0 && added(t) && isArea(t.SectionID) {
			week.Rooms[t.SectionID]++
		}
		if t.CompletedAt == nil || t.Skipped || t.DeletedAt != nil || worth(t, l) < 0 {
			continue
		}
		by := h.holder(t.CompletedBy, text(t, l.Who))
		if within(t.CompletedAt, today.Add(-fortnight), today) {
			count(load.Lately, by)
		}
		if within(t.CompletedAt, from, to) {
			count(week.Doing, by)
			if isArea(t.SectionID) {
				week.Rooms[t.SectionID]++
			}
		}
	}
	items := append([]opentodo.Task{}, s.shopping...)
	for _, list := range s.others {
		items = append(items, list...)
	}
	for _, t := range items {
		added(t)
		if t.DeletedAt == nil && within(t.CompletedAt, from, to) {
			count(week.Doing, h.holder(t.CompletedBy, ""))
		}
	}
	for _, t := range s.meals {
		added(t)
	}
	for _, meal := range s.planned(h, l, now) {
		if meal.Day >= week.From && meal.Day < to.Format(time.DateOnly) && meal.Day < today.Format(time.DateOnly) {
			count(week.Doing, meal.CookID)
		}
	}
	if knows {
		load.Week = week
	}
	return load
}
