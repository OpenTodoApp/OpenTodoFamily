package household

import "slices"

// The kinds of News.
const (
	Asked    = "asked"
	Answered = "answered"
)

// News is a request to take an area, or the answer to one.
type News struct {
	Kind    string
	AreaID  string
	Passing Passing
}

func (m *Home) tell(n News) {
	if m.Tell != nil {
		m.Tell(n)
	}
}

// For is who should know.
func (n News) For() string {
	// An offer to take an area asks whoever holds it, and its answer is for whoever offered.
	if (n.Kind == Asked) != n.Passing.Offered {
		return n.Passing.To
	}
	return n.Passing.From
}

// Still says whether the news is true of the home as it is now: not undone, and not settled meanwhile.
func (h *Household) Still(n News) bool {
	i := slices.IndexFunc(h.Areas, func(a Area) bool { return a.ID == n.AreaID })
	if i < 0 {
		return false
	}
	now := h.Areas[i].Passing
	waits := now != nil && *now == n.Passing
	return waits == (n.Kind == Asked)
}

// HasBirthday says whether it is the birthday of somebody else on a day.
func (h *Household) HasBirthday(personID, day string) bool {
	return slices.ContainsFunc(h.Dates, func(d Date) bool {
		return d.Birthday && !is(d.PersonID, &personID) && nextTime(d.Day, true, day) == day
	})
}

// HasChores says whether a person has something to do on a day, or from before it.
func (h *Household) HasChores(personID, day string) bool {
	return slices.ContainsFunc(h.Chores, func(c Chore) bool { return c.Day <= day && is(c.whose(), &personID) })
}
