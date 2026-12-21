package household

import (
	"context"
	"math"
	"strconv"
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
}

// maxStars is the most a chore can be worth.
const maxStars = 10

// starsIn reads what a chore is worth from its field: a whole number from 1 to 10, or 0 for anything else.
func starsIn(t opentodo.Task, field string) int {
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
	if n != math.Trunc(n) || n < 1 || n > maxStars {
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
		if t.ParentID != "" || t.SectionID == l.Holders || t.CompletedAt == nil || t.Skipped || t.DeletedAt != nil {
			continue
		}
		by := h.holder(t.CompletedBy, text(t, l.Who))
		if by == nil {
			continue
		}
		n := max(1, starsIn(t, l.Stars))
		at := t.CompletedAt.Time()
		st.Total[*by] += n
		if !at.Before(first) {
			st.Month[*by] += n
		}
		if !at.Before(monday) {
			st.Week[*by] += n
		}
	}
	return st
}

// only keeps one person's stars: a helper's link reads its own and nobody else's.
func (st *Stars) only(personID string) *Stars {
	one := func(all map[string]int) map[string]int { return map[string]int{personID: all[personID]} }
	return &Stars{Week: one(st.Week), Month: one(st.Month), Total: one(st.Total)}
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
