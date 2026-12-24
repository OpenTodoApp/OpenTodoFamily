package household

import (
	"context"
	"encoding/json"
	"errors"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// SchoolDays is how a school counts that goes by Day 1 to Day 5 and not by the week (OpenSpec change
// school-day-rotation). Monday to Friday count, and the days without school do not. The web app's household/schooldays.ts
// has the same rules.
type SchoolDays struct {
	// Count is how many days there are before it begins again.
	Count int `json:"count"`
	// The first school day from From on is number Day.
	From string `json:"from"`
	Day  int    `json:"day"`
}

const (
	fewestDays = 2
	mostDays   = 10
)

func (m *Home) schoolDays(ctx context.Context) (*SchoolDays, error) {
	kept, err := m.Store.SchoolDays(ctx)
	if err != nil || len(kept) == 0 {
		return nil, err
	}
	var s *SchoolDays
	err = json.Unmarshal(kept, &s)
	return s, err
}

// dayNumber counts days from a Monday long ago.
func dayNumber(day string) int {
	d, err := time.Parse(time.DateOnly, day)
	if err != nil {
		return 0
	}
	return int(d.Unix()/(24*60*60)) + 3 // 1 January 1970 was a Thursday
}

// weekdaysBefore is how many days from Monday to Friday came before one.
func weekdaysBefore(n int) int { return n/7*5 + min(n%7, 5) }

// schoolBefore is how many school days came before one. The holidays are in their order.
func schoolBefore(holidays []Away, day string) int {
	n := dayNumber(day)
	total, seen := weekdaysBefore(n), 0
	for _, a := range holidays {
		from, to := max(dayNumber(a.From), seen), min(dayNumber(a.To)+1, n)
		if from < to {
			total -= weekdaysBefore(to) - weekdaysBefore(from)
			seen = to
		}
	}
	return total
}

func isSchoolDay(holidays []Away, day string) bool {
	return dayNumber(day)%7 < 5 && !inHolidays(holidays, day)
}

// number is which day of the school one is; of a day without school, which the next one is.
func (s *SchoolDays) number(holidays []Away, day string) int {
	n := (s.Day - 1 + schoolBefore(holidays, day) - schoolBefore(holidays, s.From)) % s.Count
	if n < 0 {
		n += s.Count
	}
	return n + 1
}

// next is the first school day from one on with one of these numbers. Holidays end, so there is one: the limit is for what
// someone wrote by hand.
func (s *SchoolDays) next(holidays []Away, days []int, from string) string {
	for range 10_000 {
		if isSchoolDay(holidays, from) && slices.Contains(days, s.number(holidays, from)) {
			break
		}
		from = addDays(from, 1)
	}
	return from
}

// has says whether one of these numbers is there at all: the count may be shorter than when they were written.
func (s *SchoolDays) has(days []int) bool {
	return s != nil && slices.ContainsFunc(days, func(n int) bool { return n <= s.Count })
}

// from is the same count, told from another day on, so that holidays which change after it move only what follows.
func (s *SchoolDays) from(holidays []Away, day string) *SchoolDays {
	return &SchoolDays{s.Count, day, s.number(holidays, day)}
}

// daysIn reads the numbers a chore goes by, as in "1, 3".
func daysIn(t opentodo.Task, l Lists) []int {
	if l.SchoolDay == "" || t.Recurrence == "" {
		return nil
	}
	var days []int
	for part := range strings.SplitSeq(text(t, l.SchoolDay), ",") {
		if n, err := strconv.Atoi(strings.TrimSpace(part)); err == nil && n >= 1 && n <= mostDays && !slices.Contains(days, n) {
			days = append(days, n)
		}
	}
	slices.Sort(days)
	return days
}

func daysText(days []int) string {
	days = slices.Compact(slices.Sorted(slices.Values(days)))
	said := make([]string, len(days))
	for i, n := range days {
		said[i] = strconv.Itoa(n)
	}
	return strings.Join(said, ", ")
}

// onItsDay is the day of a chore that goes by the school's days: its own when that is one of them, also when it is overdue,
// and else the next.
func (s *SchoolDays) onItsDay(holidays []Away, days []int, day, today string) string {
	if isSchoolDay(holidays, day) && slices.Contains(days, s.number(holidays, day)) && !inHolidays(holidays, max(day, today)) {
		return day
	}
	return s.next(holidays, days, max(day, today))
}

// afterChange is the other day a chore gets once the count or the holidays change, when it stood on its next one; or empty.
func (c *Chore) afterChange(was *SchoolDays, wasHolidays []Away, now *SchoolDays, holidays []Away, at time.Time) string {
	today := at.Format(time.DateOnly)
	if c.Day < today || !now.has(c.SchoolDays) {
		return ""
	}
	from := today
	if c.DoneAt > 0 && time.UnixMilli(c.DoneAt).In(at.Location()).Format(time.DateOnly) == today {
		from = addDays(today, 1)
	}
	if was.has(c.SchoolDays) && was.next(wasHolidays, c.SchoolDays, from) != c.Day {
		return ""
	}
	if day := now.next(holidays, c.SchoolDays, from); day != c.Day {
		return day
	}
	return ""
}

// SetSchoolDays says how many days the school counts and which one today is, or the next school day; a count of 0 says that
// it goes by the week. The chores that go by them move to their next day.
func (m *Home) SetSchoolDays(ctx context.Context, by Actor, count, day int) (Undo, error) {
	if count != 0 && (count < fewestDays || count > mostDays || day < 1 || day > count) {
		return nil, errMissing
	}
	var next *SchoolDays
	if count != 0 {
		next = &SchoolDays{count, m.Now().Format(time.DateOnly), day}
	}
	return m.putSchoolDays(ctx, by, next)
}

func (m *Home) putSchoolDays(ctx context.Context, by Actor, next *SchoolDays) (Undo, error) {
	defer m.locks.lock("holidays")()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	if by.Shared {
		return nil, errNotYours
	}
	if err := m.keepSchoolDays(ctx, next); err != nil {
		return nil, err
	}
	was := v.SchoolDays
	var errs []error
	for _, c := range v.Chores {
		if day := c.afterChange(was, v.Holidays, next, v.Holidays, m.Now()); day != "" {
			errs = append(errs, m.moveTo(ctx, by, c.ID, c.Day, day))
		}
	}
	if err := errors.Join(append(errs, m.settleSoon(ctx, by))...); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.putSchoolDays(ctx, by, was)
		return err
	}, nil
}

func (m *Home) keepSchoolDays(ctx context.Context, s *SchoolDays) error {
	if s == nil {
		return m.Store.SetSchoolDays(ctx, nil)
	}
	kept, err := json.Marshal(s)
	if err != nil {
		return err
	}
	return m.Store.SetSchoolDays(ctx, kept)
}
