package household

import (
	"cmp"
	"context"
	"math"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Stars are what each person's chores were worth, by person, when the home turned stars on (OpenSpec change
// chore-points). They are counted, not stored: from the finished days of the chores, which OpenTodo keeps with the
// value they had then and with who did them. Nobody is ever ordered or compared by them.
type Stars struct {
	// Week is since this Monday, Month since the first of this month, Total since ever.
	Week  map[string]int `json:"week"`
	Month map[string]int `json:"month"`
	Total map[string]int `json:"total"`
	// Name is what the home calls them; empty for the app's own word.
	Name string `json:"name,omitempty"`
	// WaitFor are the people whose stars wait for someone's yes, and Waiting the days done that still do.
	WaitFor []string  `json:"waitFor,omitempty"`
	Waiting []Waiting `json:"waiting,omitempty"`
	// Taken are the stars taken back by hand since the first of this month.
	Taken []Taken `json:"taken,omitempty"`
}

// maxStars is the most a chore can be worth.
const maxStars = 10

// starsIn reads what a chore is worth from its field: a whole number from 1 to 10, or 0 for anything else.
func starsIn(t opentodo.Task, field string) int { return numberIn(t, field, maxStars) }

// numberIn reads a whole number from 1 to most, or 0 for anything else.
func numberIn(t opentodo.Task, field string, most float64) int { return numberFrom(t, field, 1, most) }

func numberFrom(t opentodo.Task, field string, least, most float64) int {
	if field == "" {
		return 0
	}
	n := 0.0
	switch v := t.Fields[field].(type) {
	case float64:
		n = v
	case string:
		n, _ = strconv.ParseFloat(v, 64)
	}
	if n != math.Trunc(n) || n < least || n > most {
		return 0
	}
	return int(n)
}

func orZero(n int) any {
	if n == 0 {
		return nil
	}
	return n
}

// earned is who gets the stars of a finished day of a chore, or nil when nobody does.
func (h *Household) earned(t opentodo.Task, l Lists) *string {
	if t.ParentID != "" || t.SectionID == l.Holders || t.CompletedAt == nil || t.Skipped || t.DeletedAt != nil {
		return nil
	}
	return h.holder(t.CompletedBy, text(t, l.Who))
}

// stars counts them for the people of the home. A finished day goes to whoever the app names for it, as in "Done";
// a chore nobody gave stars to is worth one.
func (s *source) stars(h *Household, l Lists, now time.Time) *Stars {
	y, m, d := now.Date()
	today := time.Date(y, m, d, 0, 0, 0, 0, now.Location())
	monday := today.AddDate(0, 0, -((int(today.Weekday()) + 6) % 7))
	first := time.Date(y, m, 1, 0, 0, 0, 0, now.Location())
	st := &Stars{Week: map[string]int{}, Month: map[string]int{}, Total: map[string]int{}}
	for _, p := range h.People {
		st.Week[p.ID], st.Month[p.ID], st.Total[p.ID] = 0, 0, 0
	}
	for _, t := range s.chores {
		by := h.earned(t, l)
		if by == nil {
			continue
		}
		n := worth(t, l)
		if text(t, l.Confirm) != "" {
			st.Waiting = append(st.Waiting, Waiting{t.ID, cmp.Or(t.SeriesID, t.ID), t.Title, cmp.Or(t.OccurrenceDate, dayOf(&t)), *by, int64(*t.CompletedAt), n})
			continue
		}
		at := t.CompletedAt.Time()
		st.Total[*by] += n
		if !at.Before(first) {
			if n < 0 {
				st.Taken = append(st.Taken, Taken{t.ID, t.Title, *by, int64(*t.CompletedAt), -n})
			}
			st.Month[*by] += n
		}
		if !at.Before(monday) {
			st.Week[*by] += n
		}
	}
	for _, counts := range []map[string]int{st.Week, st.Month, st.Total} {
		for id, n := range counts {
			counts[id] = max(0, n) // what is taken back may have been earned before
		}
	}
	slices.SortStableFunc(st.Taken, func(a, b Taken) int { return cmp.Compare(b.At, a.At) })
	slices.SortStableFunc(st.Waiting, func(a, b Waiting) int { return cmp.Compare(a.At, b.At) })
	return st
}

// only keeps one person's stars: a helper's link reads its own and nobody else's.
func (st *Stars) only(personID string) *Stars {
	one := func(all map[string]int) map[string]int { return map[string]int{personID: all[personID]} }
	waiting := slices.DeleteFunc(slices.Clone(st.Waiting), func(w Waiting) bool { return w.PersonID != personID })
	waitFor := slices.DeleteFunc(slices.Clone(st.WaitFor), func(id string) bool { return id != personID })
	return &Stars{one(st.Week), one(st.Month), one(st.Total), st.Name, waitFor, waiting, takenFrom(st.Taken, personID)}
}

// SetStars turns each person's stars on or off for the whole home. Turned on the first time, the chores get the field
// that says what each is worth.
func (m *Home) SetStars(ctx context.Context, by Actor, on bool) (Undo, error) {
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	if by.Shared {
		return nil, errNotYours
	}
	if on {
		if err := m.fieldOf(ctx, by, v, &v.lists.Stars, v.lists.Chores, say(v.lists.Lang).stars, "number"); err != nil {
			return nil, err
		}
	}
	was, err := m.Store.StarsOn(ctx)
	if err != nil {
		return nil, err
	}
	if err := m.Store.SetStarsOn(ctx, on); err != nil {
		return nil, err
	}
	return func(ctx context.Context, _ Actor) error { return m.Store.SetStarsOn(ctx, was) }, nil
}

// longestName is how many letters the home's own name for the stars may have.
const longestName = 20

// SetStarsName says what the home calls its stars, such as "Tokens"; empty is the app's own word again.
func (m *Home) SetStarsName(ctx context.Context, by Actor, name string) (Undo, error) {
	if _, err := m.allowed(ctx, by, mayPeople); err != nil {
		return nil, err
	}
	if by.Shared {
		return nil, errNotYours
	}
	if name = strings.Join(strings.Fields(name), " "); len([]rune(name)) > longestName {
		return nil, errName
	}
	was, err := m.Store.StarsName(ctx)
	if err != nil {
		return nil, err
	}
	if err := m.Store.SetStarsName(ctx, name); err != nil {
		return nil, err
	}
	return func(ctx context.Context, _ Actor) error { return m.Store.SetStarsName(ctx, was) }, nil
}
