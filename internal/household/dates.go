package household

import (
	"cmp"
	"context"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Date is a day to look forward to.
type Date struct {
	ID string `json:"id"`
	// Name is what it is, or whose birthday.
	Name string `json:"name"`
	// Day is the first one when it is yearly, such as the day of birth.
	Day      string `json:"day"`
	Yearly   bool   `json:"yearly"`
	Birthday bool   `json:"birthday"`
	// PersonID is whose birthday it is, if they are in the home.
	PersonID *string `json:"personId"`
}

// DateInput is what a person says about a date. A birthday is of someone in the home, or of anyone called Name.
type DateInput struct {
	Name     string
	Day      string
	Yearly   bool
	Birthday bool
	PersonID *string
}

const everyYear = "every year"

// isDate tells a date from a person in the same project, also when its section is gone.
func isDate(t opentodo.Task, l Lists) bool {
	return !isAppointment(t, l) && !isReward(t, l) && (l.Dates != "" && t.SectionID == l.Dates || text(t, l.Since) != "")
}

// inYear is a day in another year; 29 February is the 28th where there is none.
func inYear(day time.Time, year int) time.Time {
	d := time.Date(year, day.Month(), day.Day(), 0, 0, 0, 0, time.UTC)
	if d.Month() != day.Month() {
		d = d.AddDate(0, 0, -1)
	}
	return d
}

// nextTime is when a date comes, from a day on. One that is not yearly comes once.
func nextTime(day string, yearly bool, from string) string {
	d, err := time.Parse(time.DateOnly, day)
	f, errFrom := time.Parse(time.DateOnly, from)
	if err != nil || errFrom != nil || !yearly || day >= from {
		return day
	}
	next := inYear(d, f.Year())
	if next.Before(f) {
		next = inYear(d, f.Year()+1)
	}
	return next.Format(time.DateOnly)
}

// firstDay reads when a yearly date began. The task's own day wins when someone moved it in OpenTodo.
func firstDay(since, due string) string {
	s, err := time.Parse(time.DateOnly, since)
	d, errDue := time.Parse(time.DateOnly, due)
	if err != nil || errDue != nil || s.After(d) {
		return due
	}
	if inYear(s, d.Year()).Equal(d) {
		return since
	}
	return inYear(d, s.Year()).Format(time.DateOnly)
}

func (s *source) addDates(h *Household, l Lists, now time.Time) {
	// A phone to the west may still have the day before.
	over := now.AddDate(0, 0, -1).Format(time.DateOnly)
	for _, t := range s.people {
		if !isDate(t, l) || t.DeletedAt != nil || t.CompletedAt != nil || t.ParentID != "" || t.Due == nil || t.Recurrence == "" && t.Due.Date < over {
			continue
		}
		d := Date{ID: t.ID, Name: strings.TrimSpace(t.Title), Day: t.Due.Date, Yearly: t.Recurrence != ""}
		if d.Yearly {
			d.Day = firstDay(text(t, l.Since), t.Due.Date)
		}
		if name := text(t, l.BirthdayOf); name != "" {
			d.Birthday, d.Name = true, name
			p := h.person(t.AssigneeID)
			if p == nil {
				p = h.named(name)
			}
			if p != nil {
				d.PersonID, d.Name = &p.ID, p.Name
			}
		}
		h.Dates = append(h.Dates, d)
	}
	slices.SortStableFunc(h.Dates, func(a, b Date) int { return cmp.Compare(a.ID, b.ID) })
}

func (v *view) birthday(name string) string { return fmt.Sprintf(say(v.lists.Lang).birthday, name) }

// peopleSection gives a section of the people project, and makes it when it is first needed.
func (m *Home) peopleSection(ctx context.Context, by Actor, v *view, id *string, name string) error {
	if hasSection(v.src.sections, *id) {
		return nil
	}
	defer m.locks.lock("field")()
	sections, err := by.Caller.Sections(ctx) // someone else may have made it meanwhile
	if err != nil {
		return err
	}
	i := slices.IndexFunc(sections, func(s opentodo.Section) bool {
		return s.ProjectID == v.lists.People && s.DeletedAt == nil && s.ID != v.lists.Roles && same(s.Name, name)
	})
	if i >= 0 {
		*id = sections[i].ID
	} else {
		made, err := by.Caller.CreateSection(ctx, opentodo.Section{ProjectID: v.lists.People, Name: name, Position: 1e6 + 1})
		if err != nil {
			return gone(err)
		}
		*id = made.ID
	}
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	lists.Dates, lists.Appointments = v.lists.Dates, v.lists.Appointments
	lists.Rewards = cmp.Or(v.lists.Rewards, lists.Rewards)
	return m.Store.SetLists(ctx, lists)
}

// dateProperties writes a date the way OpenTodo keeps it.
func (m *Home) dateProperties(ctx context.Context, by Actor, v *view, in DateInput) (map[string]any, error) {
	if _, err := time.Parse(time.DateOnly, in.Day); err != nil {
		return nil, errMissing
	}
	title := strings.Join(strings.Fields(in.Name), " ")
	whose, assigneeID := "", ""
	if in.Birthday {
		in.Yearly = true
		if in.PersonID != nil {
			p := v.person(*in.PersonID)
			if p == nil {
				return nil, errMissing
			}
			if title = p.Name; p.Account {
				assigneeID = p.ID
			}
		}
		whose = title
	}
	if title == "" {
		return nil, errEmpty
	}
	if in.Birthday {
		title = v.birthday(whose)
	}
	if slices.Contains(v.Missing, "people") {
		return nil, errMissing
	}
	if err := m.peopleSection(ctx, by, v, &v.lists.Dates, say(v.lists.Lang).dates); err != nil {
		return nil, err
	}
	w := say(v.lists.Lang)
	if err := m.field(ctx, by, v, &v.lists.Since, v.lists.People, w.since); err != nil {
		return nil, err
	}
	if err := m.field(ctx, by, v, &v.lists.BirthdayOf, v.lists.People, w.birthdayOf); err != nil {
		return nil, err
	}
	rule := ""
	if in.Yearly {
		rule = everyYear
	}
	return map[string]any{
		"title": title, "section_id": v.lists.Dates, "assignee_id": orNull(assigneeID),
		"due":        opentodo.Due{Date: nextTime(in.Day, in.Yearly, m.Now().Format(time.DateOnly))},
		"recurrence": orNull(rule),
		"fields":     map[string]any{v.lists.Since: in.Day, v.lists.BirthdayOf: orNull(whose)},
	}, nil
}

// AddDate adds a date. Anyone may, as anyone may say what there is for dinner.
func (m *Home) AddDate(ctx context.Context, by Actor, key string, in DateInput) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	p, err := m.dateProperties(ctx, by, v, in)
	if err != nil {
		return nil, err
	}
	p["project_id"] = v.lists.People
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
	if err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, made.ID)) }, nil
}

func (v *view) date(id string) *Date {
	i := slices.IndexFunc(v.Dates, func(d Date) bool { return d.ID == id })
	if i < 0 {
		return nil
	}
	return &v.Dates[i]
}

// ChangeDate replaces what a date says.
func (m *Home) ChangeDate(ctx context.Context, by Actor, id string, in DateInput) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	d := v.date(id)
	if d == nil {
		return nil, errMissing
	}
	was := DateInput{d.Name, d.Day, d.Yearly, d.Birthday, d.PersonID}
	p, err := m.dateProperties(ctx, by, v, in)
	if err != nil {
		return nil, err
	}
	if _, err := by.Caller.PatchTask(ctx, id, p); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.ChangeDate(ctx, by, id, was)
		return err
	}, nil
}

// RemoveDate moves a date to OpenTodo's trash.
func (m *Home) RemoveDate(ctx context.Context, by Actor, id string) (Undo, error) {
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.date(id) == nil {
		return nil, errMissing
	}
	if err := by.Caller.DeleteTask(ctx, id); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, id, map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}

// CloseDates moves the yearly dates whose day is over to the next year and ticks the others, so that nothing is overdue
// in OpenTodo.
func (m *Home) CloseDates(ctx context.Context, open *opentodo.Client) error {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil || lists.Dates == "" {
		return err
	}
	defer m.locks.lock(peopleLock)()
	return m.closeDays(ctx, open, lists.People, func(t opentodo.Task, today string) map[string]any {
		switch {
		case !isDate(t, lists):
			return nil
		case t.Recurrence != "":
			return map[string]any{"due": opentodo.Due{Date: nextTime(firstDay(text(t, lists.Since), t.Due.Date), true, today)}}
		}
		return map[string]any{"completed_at": m.Now().UnixMilli()}
	})
}
