package household

import (
	"context"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// Appointment is something in the home's own calendar.
type Appointment struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	Place string `json:"place,omitempty"`
	// Day is the first one when it repeats.
	Day string `json:"day"`
	// Time is as on a clock, or empty for the whole day.
	Time   string  `json:"time,omitempty"`
	Repeat *Repeat `json:"repeat,omitempty"`
	// People are whose it is; nobody named means everyone.
	People []string `json:"people"`
	// next is the day OpenTodo has.
	next string
}

// AppointmentInput is what a person says about an appointment, with who brings someone there and back.
type AppointmentInput struct {
	Title  string      `json:"title"`
	Place  string      `json:"place"`
	Day    string      `json:"day"`
	Time   string      `json:"time"`
	Repeat *Repeat     `json:"repeat"`
	People []string    `json:"people"`
	Rides  []RideInput `json:"rides"`
	Bag    *BagInput   `json:"bag"`
}

// past is how long appointments that are over stay in the calendar.
const past = 62

// isAppointment tells an appointment from a date and a person in the same project, also when its section is gone.
func isAppointment(t opentodo.Task, l Lists) bool {
	if l.Dates != "" && t.SectionID == l.Dates {
		return false
	}
	return l.Appointments != "" && t.SectionID == l.Appointments ||
		text(t, l.Since) != "" && (text(t, l.For) != "" || t.Due != nil && t.Due.Time != "")
}

// comesAgain is when something that repeats every so many days comes, from a day on.
func comesAgain(day string, every int, from string) string {
	d, err := time.Parse(time.DateOnly, day)
	f, errFrom := time.Parse(time.DateOnly, from)
	if err != nil || errFrom != nil || every < 1 || day >= from {
		return day
	}
	gone := int(f.Sub(d).Hours() / 24)
	return d.AddDate(0, 0, (gone+every-1)/every*every).Format(time.DateOnly)
}

// every is how many days are between two times, or 0 when it is once, or as only OpenTodo can say.
func (r *Repeat) every() int {
	if r == nil || r.Rule != "" || r.From != "fixed" {
		return 0
	}
	return r.Days
}

func (s *source) addAppointments(h *Household, l Lists, now time.Time) {
	over := now.AddDate(0, 0, -past).Format(time.DateOnly)
	for _, t := range s.people {
		if !isAppointment(t, l) || t.DeletedAt != nil || t.ParentID != "" || t.SeriesID != "" || t.Due == nil || t.CompletedAt != nil && t.Due.Date < over {
			continue
		}
		a := Appointment{ID: t.ID, Title: strings.TrimSpace(t.Title), Place: text(t, l.Where), Day: t.Due.Date, Time: t.Due.Time, People: h.split(text(t, l.For)), next: t.Due.Date}
		if t.CompletedAt == nil {
			a.Repeat = repeat(t.Recurrence)
		}
		if len(a.People) == 0 && h.person(t.AssigneeID) != nil {
			a.People = []string{t.AssigneeID}
		}
		// The task's own day wins when someone moved it in OpenTodo.
		if first := text(t, l.Since); a.Repeat.every() > 0 && first != "" && comesAgain(first, a.Repeat.every(), a.next) == a.next {
			a.Day = first
		}
		h.Appointments = append(h.Appointments, a)
	}
	slices.SortStableFunc(h.Appointments, func(a, b Appointment) int { return strings.Compare(a.ID, b.ID) })
}

func (h *Household) appointment(id string) *Appointment {
	i := slices.IndexFunc(h.Appointments, func(a Appointment) bool { return a.ID == id })
	if i < 0 {
		return nil
	}
	return &h.Appointments[i]
}

// event is the appointment as one of a calendar, on the day it comes next.
func (a *Appointment) event() *Event {
	if a.Time != "" {
		at := a.next + "T" + a.Time
		return &Event{ID: a.ID, Title: a.Title, Place: a.Place, From: at, To: at}
	}
	to := a.next
	if d, err := time.Parse(time.DateOnly, a.next); err == nil {
		to = d.AddDate(0, 0, 1).Format(time.DateOnly)
	}
	return &Event{ID: a.ID, Title: a.Title, Place: a.Place, From: a.next, To: to}
}

// appointmentProperties writes an appointment the way OpenTodo keeps it.
func (m *Home) appointmentProperties(ctx context.Context, by Actor, v *view, in *AppointmentInput) (map[string]any, error) {
	if _, err := time.Parse(time.DateOnly, in.Day); err != nil {
		return nil, errMissing
	}
	if in.Time != "" {
		at, err := time.Parse("15:04", in.Time)
		if err != nil {
			return nil, errMissing
		}
		in.Time = at.Format("15:04")
	}
	if in.Title = strings.Join(strings.Fields(in.Title), " "); in.Title == "" {
		return nil, errEmpty
	}
	if slices.Contains(v.Missing, "people") {
		return nil, errMissing
	}
	if in.Repeat != nil && in.Repeat.Rule == "" && (in.Repeat.Days < 1 || in.Repeat.From != "fixed") {
		return nil, errMissing
	}
	assigneeID := ""
	for _, id := range in.People {
		p := v.person(id)
		if p == nil {
			return nil, errMissing
		}
		if len(in.People) == 1 && p.Account {
			assigneeID = p.ID
		}
	}
	w := say(v.lists.Lang)
	if err := m.peopleSection(ctx, by, v, &v.lists.Appointments, w.appointments); err != nil {
		return nil, err
	}
	for _, f := range []struct {
		id   *string
		name string
	}{{&v.lists.Since, w.since}, {&v.lists.For, w.whose}, {&v.lists.Where, w.where}} {
		if err := m.field(ctx, by, v, f.id, v.lists.People, f.name); err != nil {
			return nil, err
		}
	}
	return map[string]any{
		"title": in.Title, "section_id": v.lists.Appointments, "assignee_id": orNull(assigneeID),
		"due":        opentodo.Due{Date: comesAgain(in.Day, in.Repeat.every(), m.Now().Format(time.DateOnly)), Time: in.Time},
		"recurrence": orNull(in.Repeat.rule()),
		"fields": map[string]any{v.lists.Since: in.Day, v.lists.For: orNull(v.names(in.People)),
			v.lists.Where: orNull(strings.Join(strings.Fields(in.Place), " "))},
	}, nil
}

// AddAppointment adds one to the home's calendar. Anyone may, as with a date.
func (m *Home) AddAppointment(ctx context.Context, by Actor, key string, in AppointmentInput) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.appointmentsOf(ctx, by, in.Rides)
	if err != nil {
		return nil, err
	}
	p, err := m.appointmentProperties(ctx, by, v, &in)
	if err != nil {
		return nil, err
	}
	p["project_id"] = v.lists.People
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
	if err != nil {
		return nil, gone(err)
	}
	undo := func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, made.ID)) }
	rides, err := m.bring(ctx, by, v, key, made.ID, "", in)
	if err != nil {
		return nil, errors.Join(err, rides(ctx, by), undo(ctx, by))
	}
	return both(rides, undo), nil
}

// appointmentsOf reads the home for a change that may also say who goes. Those are chores, with a permission of their own.
func (m *Home) appointmentsOf(ctx context.Context, by Actor, rides []RideInput) (*view, error) {
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if slices.ContainsFunc(rides, func(r RideInput) bool { return !slices.Contains(ways, r.Way) }) {
		return nil, errMissing
	}
	if len(rides) > 0 && !v.may(by, mayChores) {
		return nil, errNotYours
	}
	return v, nil
}

// both undoes one after the other, the second also when the first cannot be.
func both(first, second Undo) Undo {
	return func(ctx context.Context, by Actor) error { return errors.Join(first(ctx, by), second(ctx, by)) }
}

// bring makes the chores of an appointment be what in says; was is the day it had before. What it gives undoes what it
// did, also after an error.
func (m *Home) bring(ctx context.Context, by Actor, v *view, key, id, was string, in AppointmentInput) (Undo, error) {
	undo := func(context.Context, Actor) error { return nil }
	if !v.may(by, mayChores) {
		return undo, nil // someone else says who goes
	}
	next := comesAgain(in.Day, in.Repeat.every(), m.Now().Format(time.DateOnly))
	at := (&Appointment{ID: id, Time: in.Time, next: next}).event()
	for _, way := range ways {
		c := v.ride(id, way)
		i := slices.IndexFunc(in.Rides, func(w RideInput) bool { return w.Way == way })
		if i < 0 {
			if c == nil {
				continue
			}
			back, err := m.RemoveChore(ctx, by, c.ID)
			if err != nil {
				return undo, err
			}
			undo = both(back, undo)
			continue
		}
		w := in.Rides[i]
		choreID, day := "", next
		var back Undo
		var err error
		if c == nil {
			choreID, back, err = m.addChore(ctx, by, v, key+"-"+way, ChoreInput{Title: w.Title, Day: next, HolderID: w.PersonID, Repeat: in.Repeat})
		} else {
			choreID = c.ID
			back, err = m.changeChore(ctx, by, c.ID, func(_ *view, now *Chore) (ChoreInput, error) {
				to := now.input()
				to.Title, to.Repeat = w.Title, in.Repeat
				if !is(now.whose(), w.PersonID) {
					to.HolderID, to.Turns = w.PersonID, nil
				}
				if was != next {
					to.Day = next
				}
				return to, nil
			})
		}
		if err != nil {
			return undo, err
		}
		undo = both(back, undo)
		if err := m.Store.SetRide(ctx, store.Ride{ChoreID: choreID, EventID: id, Way: way, At: at.at(way), Day: day}); err != nil {
			return undo, err
		}
	}
	packed, err := m.pack(ctx, by, v, key, id, at, in.Repeat, in.Bag)
	return both(packed, undo), err
}

// ChangeAppointment replaces what an appointment says, on all its days, and who goes.
func (m *Home) ChangeAppointment(ctx context.Context, by Actor, key, id string, in AppointmentInput) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	defer m.locks.lock("event " + id)()
	v, err := m.appointmentsOf(ctx, by, in.Rides)
	if err != nil {
		return nil, err
	}
	a, before := v.appointment(id), v.task(id)
	if a == nil {
		return nil, errMissing
	}
	p, err := m.appointmentProperties(ctx, by, v, &in)
	if err != nil {
		return nil, err
	}
	if a.Repeat != nil && a.Repeat.rule() == in.Repeat.rule() {
		delete(p, "recurrence") // keeps OpenTodo's own words
	}
	if before.CompletedAt != nil && p["due"].(opentodo.Due).Date >= m.Now().Format(time.DateOnly) {
		p["completed_at"] = nil // it is still to come
	}
	was := map[string]any{"title": before.Title, "section_id": orNull(before.SectionID), "assignee_id": orNull(before.AssigneeID),
		"due": before.Due, "recurrence": orNull(before.Recurrence), "completed_at": before.CompletedAt, "fields": map[string]any{
			v.lists.Since: orNull(text(*before, v.lists.Since)), v.lists.For: orNull(text(*before, v.lists.For)), v.lists.Where: orNull(text(*before, v.lists.Where))}}
	if _, err := by.Caller.PatchTask(ctx, id, p); err != nil {
		return nil, gone(err)
	}
	undo := func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, id, was)
		return gone(err)
	}
	rides, err := m.bring(ctx, by, v, key, id, a.next, in)
	if err != nil {
		return nil, errors.Join(err, rides(ctx, by), undo(ctx, by))
	}
	return both(rides, undo), nil
}

// RemoveAppointment moves an appointment, and the chores of who goes, to OpenTodo's trash.
func (m *Home) RemoveAppointment(ctx context.Context, by Actor, id string) (Undo, error) {
	defer m.locks.lock("event " + id)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.appointment(id) == nil {
		return nil, errMissing
	}
	gones := []string{id}
	for _, way := range append([]string{bag}, ways...) {
		if c := v.ride(id, way); c != nil {
			gones = append(gones, c.ID)
		}
	}
	back := func(ctx context.Context, by Actor) error {
		var errs []error
		for _, id := range gones {
			_, err := by.Caller.PatchTask(ctx, id, map[string]any{"deleted_at": nil})
			errs = append(errs, gone(err))
		}
		return errors.Join(errs...)
	}
	for _, id := range gones {
		if err := by.Caller.DeleteTask(ctx, id); err != nil {
			return nil, errors.Join(gone(err), back(ctx, by))
		}
	}
	return back, nil
}

// CloseAppointments moves the ones that repeat to their next day and ticks the others, so that nothing is overdue in
// OpenTodo. What only OpenTodo can count, it moves itself when it is ticked.
func (m *Home) CloseAppointments(ctx context.Context, open *opentodo.Client) error {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil || lists.Appointments == "" {
		return err
	}
	defer m.locks.lock(peopleLock)()
	return m.closeDays(ctx, open, lists.People, func(t opentodo.Task, today string) map[string]any {
		if !isAppointment(t, lists) {
			return nil
		}
		if every := repeat(t.Recurrence).every(); every > 0 {
			due := *t.Due
			due.Date = comesAgain(due.Date, every, today)
			return map[string]any{"due": due}
		}
		return map[string]any{"completed_at": m.Now().UnixMilli()}
	})
}

// weeksOfEvents is how many days EventsFrom gives: a month as a calendar shows it.
const weeksOfEvents = 42

// EventsFrom gives what the home's calendars have in the six weeks from a day on; the household only has these days.
func (m *Home) EventsFrom(ctx context.Context, by Actor, from string) ([]Event, error) {
	first, err := time.Parse(time.DateOnly, from)
	if err != nil {
		return nil, errMissing
	}
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if len(v.Calendars) == 0 {
		return []Event{}, nil
	}
	events, _, err := by.Caller.Events(ctx, from, first.AddDate(0, 0, weeksOfEvents-1).Format(time.DateOnly))
	if err != nil {
		return nil, err
	}
	return v.eventsIn(events), nil
}
