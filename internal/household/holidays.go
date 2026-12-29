package household

import (
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Holidays are when school is closed (OpenSpec change school-days). The home writes them once; a chore that says so is
// left out then, and waits for the first of its days after them. The web app's household/holidays.ts has the same rules.

const (
	maxHolidays    = 40
	longestHoliday = 200 // days
)

func (m *Home) holidays(ctx context.Context) ([]Away, error) {
	kept, err := m.Store.Holidays(ctx)
	if err != nil || len(kept) == 0 {
		return nil, err
	}
	var all []Away
	err = json.Unmarshal(kept, &all)
	return all, err
}

func inHolidays(all []Away, day string) bool {
	return slices.ContainsFunc(all, func(a Away) bool { return a.From <= day && day <= a.To })
}

func notInHolidays(t opentodo.Task, l Lists) bool {
	return l.Holidays != "" && t.Recurrence != "" && text(t, l.Holidays) != ""
}

func addDays(day string, n int) string {
	d, err := time.Parse(time.DateOnly, day)
	if err != nil {
		return day
	}
	return d.AddDate(0, 0, n).Format(time.DateOnly)
}

var weekdayNames = []string{"sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"}

// weekdays are the days of the week a rule names, as in "every monday, thursday", or nil when it says something else.
func (r *Repeat) weekdays() []time.Weekday {
	names, ok := strings.CutPrefix(strings.ToLower(r.Rule), "every ")
	if !ok {
		return nil
	}
	if names == "weekday" {
		names = "monday, tuesday, wednesday, thursday, friday"
	}
	days := []time.Weekday{}
	for name := range strings.SplitSeq(names, ",") {
		i := slices.Index(weekdayNames, strings.TrimSpace(name))
		if i < 0 {
			return nil
		}
		days = append(days, time.Weekday(i))
	}
	return days
}

func (r *Repeat) falls(day string) bool {
	days := r.weekdays()
	d, err := time.Parse(time.DateOnly, day)
	return days == nil || err == nil && slices.Contains(days, d.Weekday())
}

// outOf is the first day of a chore on or after `from` that is not closed, as in the holidays; day is one of its days.
// Holidays end, and so does every other part of the year, so there is one: the limit is for what someone wrote by hand.
func (r *Repeat) outOf(closed func(string) bool, day, from string) string {
	step := 1
	if r.Rule == "" && r.From == "fixed" {
		step = r.Days
	} else {
		day = max(day, from)
	}
	for range 10_000 {
		if day >= from && !closed(day) && r.falls(day) {
			return day
		}
		day = addDays(day, step)
	}
	return day
}

// SetHolidays writes when school is closed. Chores that waited for the end of holidays which are gone or shorter now come
// back.
func (m *Home) SetHolidays(ctx context.Context, by Actor, all []Away) (Undo, error) {
	defer m.locks.lock("holidays")()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	if by.Shared {
		return nil, errNotYours
	}
	if len(all) > maxHolidays {
		return nil, errMissing
	}
	for _, a := range all {
		if !a.valid() || addDays(a.From, longestHoliday) < a.To {
			return nil, errMissing
		}
	}
	all = slices.Clone(all)
	slices.SortFunc(all, func(a, b Away) int { return cmp.Or(cmp.Compare(a.From, b.From), cmp.Compare(a.To, b.To)) })
	kept, err := json.Marshal(all)
	if err != nil {
		return nil, err
	}
	was, count := v.src.holidays, v.SchoolDays
	if count != nil {
		count = count.from(was, m.Now().Format(time.DateOnly))
		if err := m.keepSchoolDays(ctx, count); err != nil {
			return nil, err
		}
	}
	if err := m.Store.SetHolidays(ctx, kept); err != nil {
		return nil, err
	}
	var errs []error
	for _, c := range v.Chores {
		day := ""
		if count.has(c.SchoolDays) {
			day = c.afterChange(count, was, count, all, m.Now())
		} else {
			day = c.backFrom(was, all, m.Now())
		}
		if day != "" {
			errs = append(errs, m.moveTo(ctx, by, c.ID, c.Day, day))
		}
	}
	if err := errors.Join(append(errs, m.settleSoon(ctx, by))...); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.SetHolidays(ctx, by, was)
		return err
	}, nil
}

// backFrom is the earlier day a chore has once holidays change, when it was those that it waited for; or empty.
func (c *Chore) backFrom(wasHolidays, nowHolidays []Away, at time.Time) string {
	was := func(day string) bool { return inHolidays(wasHolidays, day) || !c.Season.has(day) }
	now := func(day string) bool { return inHolidays(nowHolidays, day) || !c.Season.has(day) }
	r := c.Repeat
	if !c.NotInHolidays || c.Day == "" || r == nil || r.weekdays() == nil && (r.Rule != "" || r.From != "fixed") {
		return "" // one that goes by the last time has no other day to go back to
	}
	from := at.Format(time.DateOnly)
	if c.DoneAt > 0 && time.UnixMilli(c.DoneAt).In(at.Location()).Format(time.DateOnly) == from {
		from = addDays(from, 1)
	}
	first, step := from, 1
	if r.Rule == "" {
		step = r.Days
		for first = c.Day; addDays(first, -step) >= from; {
			first = addDays(first, -step)
		}
	}
	// The first of its days that the holidays took: one before them was not its turn any more.
	for first < c.Day && r.outOf(was, first, first) != c.Day {
		first = addDays(first, step)
	}
	if day := r.outOf(now, first, first); day < c.Day {
		return day
	}
	return ""
}

// moveTo gives a chore another day, unless it has another one than the person saw.
func (m *Home) moveTo(ctx context.Context, by Actor, choreID, from, to string) error {
	defer m.locks.lock(choreID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return err
	}
	t := v.task(choreID)
	if t == nil || t.Due == nil || t.Due.Date != from {
		return nil
	}
	due := *t.Due
	due.Date = to
	_, err = by.Caller.PatchTask(ctx, choreID, map[string]any{"due": due})
	return gone(err)
}
