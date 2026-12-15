package household

import (
	"context"
	"errors"
	"math"
	"slices"
	"time"
)

// A room in turns changes hands every Monday. Its people are kept in turn order, turned so that the one at the place of
// this week is whose week it is: who holds it follows from the date alone, here and in the app, with nothing to
// remember. The app does the same; see weekly.ts there.

var firstMonday = time.Date(1970, 1, 5, 0, 0, 0, 0, time.UTC)

// weekOf counts the Mondays since the first one of 1970.
func weekOf(day string) int {
	d, err := time.Parse(time.DateOnly, day)
	if err != nil {
		return 0
	}
	days := int(math.Round(d.Sub(firstMonday).Hours() / 24))
	if days < 0 {
		return (days - 6) / 7
	}
	return days / 7
}

func slot(people []string, day string) int {
	n := len(people)
	return ((weekOf(day) % n) + n) % n
}

// thisWeek is whose week it is.
func thisWeek(people []string, day string) string { return people[slot(people, day)] }

// anchored turns the people so that holder has this week, in the same order around.
func anchored(people []string, holder, day string) []string {
	n := len(people)
	shift := ((slices.Index(people, holder)-slot(people, day))%n + n) % n
	out := make([]string, n)
	for i := range people {
		out[i] = people[(i+shift)%n]
	}
	return out
}

// fromThisWeek is the people in the order they come, whose week it is first.
func fromThisWeek(people []string, day string) []string {
	at := slot(people, day)
	return append(slices.Clone(people[at:]), people[:at]...)
}

func (m *Home) today() string { return m.Now().Format(time.DateOnly) }

// SetWeekly puts a room in turns week by week, whose week it is first. With fewer than two it takes the room out of
// turns, and whoever holds it keeps it.
func (m *Home) SetWeekly(ctx context.Context, by Actor, areaID string, order []string) (Undo, error) {
	if by.Shared {
		return nil, errNotYours
	}
	today := m.today()
	var following []Chore
	var now []string
	undo, err := m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if !v.may(by, mayChores) {
			return errNotYours
		}
		people := []string{}
		for _, id := range order {
			if v.person(id) == nil {
				return errMissing
			}
			if !slices.Contains(people, id) {
				people = append(people, id)
			}
		}
		was := slices.Clone(a.HolderIDs)
		if len(people) < 2 {
			a.Weekly = nil
		} else {
			a.Weekly, a.HolderIDs = anchored(people, people[0], today), []string{people[0]}
			if a.Passing != nil && a.Passing.From != people[0] {
				a.Passing = nil
			}
		}
		following, now = v.following(areaID, was), a.HolderIDs
		return nil
	})
	if err != nil {
		return nil, err
	}
	return m.follow(ctx, by, undo, following, func([]string) []string { return now })
}

// turnWeeks gives each room in turns to whose week it is, and says whether one changed hands. A room that someone was
// asked to take waits.
func (m *Home) turnWeeks(ctx context.Context, by Actor, v *view) (bool, error) {
	today, turned := m.today(), false
	for _, area := range v.Areas {
		if area.Weekly == nil || area.Passing != nil || slices.Equal(area.HolderIDs, []string{thisWeek(area.Weekly, today)}) {
			continue
		}
		var following []Chore
		var now []string
		undo, err := m.onArea(ctx, by, area.ID, func(v *view, a *Area) error {
			if a.Weekly == nil || a.Passing != nil {
				return errTaken
			}
			was := slices.Clone(a.HolderIDs)
			a.HolderIDs = []string{thisWeek(a.Weekly, today)}
			following, now = v.following(a.ID, was), a.HolderIDs
			return nil
		})
		if errors.Is(err, errTaken) {
			continue
		}
		if err != nil {
			return turned, err
		}
		turned = true
		if _, err := m.follow(ctx, by, undo, following, func([]string) []string { return now }); err != nil {
			return turned, err
		}
	}
	return turned, nil
}

// joinWeekly lets someone join the turns, at the end of them, or leave; leaving on their week gives it to the next.
func joinWeekly(a *Area, personID string, joins bool, today string) {
	if slices.Contains(a.Weekly, personID) == joins {
		return
	}
	order := fromThisWeek(a.Weekly, today)
	if joins {
		order = append(order, personID)
	} else {
		order = slices.DeleteFunc(order, func(id string) bool { return id == personID })
	}
	if len(order) < 2 {
		a.Weekly, a.HolderIDs = nil, order
		return
	}
	a.Weekly, a.HolderIDs = anchored(order, order[0], today), []string{order[0]}
}

// tookWeekly goes on with the turns from whoever took the room by hand.
func tookWeekly(a *Area, from, to, today string) {
	people := slices.Clone(a.Weekly)
	if !slices.Contains(people, to) {
		people[slices.Index(people, from)] = to
	}
	a.Weekly = anchored(people, to, today)
}
