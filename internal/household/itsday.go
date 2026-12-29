package household

import (
	"fmt"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// The day a chore is open for (OpenSpec change chores-of-the-moment): out of the holidays, in its part of the year, and
// not one that is over. The web app's household/holidays.ts and season.ts have the same rules.

// Season is a part of the year, from the first of one month to the end of another, 1 to 12. It may go over New Year.
type Season struct {
	From int `json:"from"`
	To   int `json:"to"`
}

func (s *Season) valid() bool { return s.From >= 1 && s.From <= 12 && s.To >= 1 && s.To <= 12 }

// has says whether a day is in it; every day is in none.
func (s *Season) has(day string) bool {
	d, err := time.Parse(time.DateOnly, day)
	if s == nil || err != nil {
		return true
	}
	m := int(d.Month())
	if s.From <= s.To {
		return s.From <= m && m <= s.To
	}
	return m >= s.From || m <= s.To
}

// seasonIn reads the months of a chore, as in "4-10" for April to October.
func seasonIn(t opentodo.Task, l Lists) *Season {
	if l.Season == "" || t.Recurrence == "" {
		return nil
	}
	var s Season
	if n, _ := fmt.Sscanf(strings.ReplaceAll(text(t, l.Season), " ", ""), "%d-%d", &s.From, &s.To); n != 2 || !s.valid() {
		return nil
	}
	return &s
}

func missedOver(t opentodo.Task, l Lists) bool {
	return l.Missed != "" && t.Recurrence != "" && text(t, l.Missed) != ""
}

// dayparts are the parts of the day, in the app's own words; those in OpenTodo are in the same order.
var dayparts = []string{"morning", "afternoon", "evening"}

func daypartIn(t opentodo.Task, l Lists) string {
	if l.Daypart == "" {
		return ""
	}
	for i, word := range say(l.Lang).dayparts {
		if same(word, text(t, l.Daypart)) {
			return dayparts[i]
		}
	}
	return ""
}

// needsNoYes says that the stars of a chore never wait: "To confirm" is "no" there, and stays so on the days done.
func needsNoYes(t opentodo.Task, l Lists) bool {
	return l.Confirm != "" && same(text(t, l.Confirm), say(l.Lang).no)
}

// waits says whether the stars of a day that is done wait for a yes.
func waits(t opentodo.Task, l Lists) bool {
	return l.Confirm != "" && text(t, l.Confirm) != "" && !needsNoYes(t, l)
}

// goesByDays says whether the next day of a chore follows from the calendar alone, so that a missed one can be over.
func (r *Repeat) goesByDays() bool { return r.From == "fixed" && (r.Rule == "" || r.weekdays() != nil) }

// onItsDay moves an open chore that is closed today, or whose day was missed and is over, to the first of its days from
// today on. moved says that OpenTodo does not have it so yet, and missed that a day is over.
func (s *source) onItsDay(t opentodo.Task, l Lists, today string) (_ opentodo.Task, moved, missed bool) {
	if t.Due == nil || t.Recurrence == "" {
		return t, false, false
	}
	r, season, numbers := repeat(t.Recurrence), seasonIn(t, l), daysIn(t, l)
	day := t.Due.Date
	from := max(day, today)
	byNumber := s.schoolDays.has(numbers)
	missed = day < today && missedOver(t, l) && r.goesByDays()
	closed := func(day string) bool {
		return (byNumber || notInHolidays(t, l)) && inHolidays(s.holidays, day) || !season.has(day)
	}
	next := day
	switch {
	case byNumber:
		if missed || closed(from) || !s.schoolDays.isOne(s.holidays, numbers, day) {
			next = s.schoolDays.next(s.holidays, season, numbers, from)
		}
	case missed || closed(from):
		next = r.outOf(closed, day, from)
	}
	if next == day {
		return t, false, false
	}
	due := *t.Due
	due.Date, t.Due = next, &due
	return t, true, missed
}
