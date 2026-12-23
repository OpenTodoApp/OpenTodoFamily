package household

import (
	"context"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Calendar is one that the home looks at. OpenTodo reads it; its address is known only to whoever added it.
type Calendar struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	// PersonID is whose it is, or nil when it is everyone's.
	PersonID *string `json:"personId"`
	// Mine is whether the person who asks added it.
	Mine bool `json:"mine"`
}

// Event is something in a calendar. From and To are days for a whole day, To being the day after; else a time, which
// ends in Z when it is a moment, and has no zone when it is the same wherever one is.
type Event struct {
	ID         string `json:"id"`
	CalendarID string `json:"calendarId"`
	Title      string `json:"title"`
	Place      string `json:"place,omitempty"`
	From       string `json:"from"`
	To         string `json:"to"`
}

// eventDays is how many days are sent, today being the second: in the west it may still be yesterday.
const eventDays = 9

const calendarsLock = "calendars"

var (
	errCalendarAddress = &Refusal{"calendar_address", "That is not the address of a calendar."}
	errCalendarPrivate = &Refusal{"calendar_private", "OpenTodo does not open addresses in the home network, unless its owner allows it."}
	errCalendarUnread  = &Refusal{"calendar_unread", "No calendar could be read at this address."}
	errCalendarLimit   = &Refusal{"calendar_limit", "OpenTodo reads no more calendars for this person."}
	errCalendarsOff    = &Refusal{"calendars_off", "This OpenTodo does not read calendars."}
	errWait            = &Refusal{"wait", "Too many attempts. Wait a minute."}
)

// fetchEvents leaves the calendars nil when OpenTodo does not give them: they are an extra, and the home opens without.
func (s *source) fetchEvents(ctx context.Context, c *opentodo.Caller, workspaceID string, now time.Time) error {
	from := now.AddDate(0, 0, -1)
	events, calendars, err := c.Events(ctx, from.Format(time.DateOnly), from.AddDate(0, 0, eventDays-1).Format(time.DateOnly))
	if err != nil {
		var refused *opentodo.Error
		s.calendarsOff = errors.As(err, &refused) && refused.Code == "feeds_disabled" // an older one says something else
		return ctx.Err()
	}
	s.calendars = []opentodo.Calendar{}
	for _, calendar := range calendars {
		if calendar.Enabled && calendar.WorkspaceID != nil && *calendar.WorkspaceID == workspaceID {
			s.calendars = append(s.calendars, calendar)
		}
	}
	s.events = events
	return nil
}

func (s *source) addCalendars(h *Household) {
	h.CalendarsOff = s.calendarsOff
	if s.calendars == nil {
		return
	}
	h.Calendars = []Calendar{}
	for _, c := range s.calendars {
		calendar := Calendar{ID: c.ID, Name: c.Name, Mine: c.Mine}
		if p := h.person(s.calendarOf[c.ID]); p != nil {
			calendar.PersonID = &p.ID
		}
		h.Calendars = append(h.Calendars, calendar)
	}
	slices.SortStableFunc(h.Calendars, func(a, b Calendar) int { return strings.Compare(strings.ToLower(a.Name), strings.ToLower(b.Name)) })
	h.Events = h.eventsIn(s.events)
}

// eventsIn are those in the home's calendars, by when they begin.
func (h *Household) eventsIn(events []opentodo.Event) []Event {
	list := []Event{}
	for _, e := range events {
		title := strings.Join(strings.Fields(e.Summary), " ")
		if title == "" || h.calendar(e.SubscriptionID) == nil {
			continue
		}
		list = append(list, Event{e.ID, e.SubscriptionID, title, strings.Join(strings.Fields(e.Location), " "), moment(e.Start, e.AllDay), moment(e.End, e.AllDay)})
	}
	slices.SortStableFunc(list, func(a, b Event) int { return strings.Compare(a.From, b.From) })
	return list
}

func moment(w opentodo.When, allDay bool) string {
	if allDay || w.Time == "" {
		return w.Date
	}
	plain := w.Date + "T" + w.Time
	if w.TZ == "" {
		return plain
	}
	zone, err := time.LoadLocation(w.TZ)
	if err != nil {
		return plain
	}
	at, err := time.ParseInLocation("2006-01-02T15:04", plain, zone)
	if err != nil {
		return plain
	}
	return at.UTC().Format("2006-01-02T15:04Z")
}

func (h *Household) calendar(id string) *Calendar {
	i := slices.IndexFunc(h.Calendars, func(c Calendar) bool { return c.ID == id })
	if i < 0 {
		return nil
	}
	return &h.Calendars[i]
}

// CalendarInput is what a person says about a calendar.
type CalendarInput struct {
	Name     string
	PersonID *string
}

func (m *Home) calendars(ctx context.Context, by Actor, in *CalendarInput) (*view, error) {
	v, err := m.view(ctx, by)
	switch {
	case err != nil:
		return nil, err
	case by.Shared:
		return nil, errNotYours
	case v.Calendars == nil:
		return nil, errCalendarsOff
	case in == nil:
		return v, nil
	}
	if in.Name = strings.Join(strings.Fields(in.Name), " "); in.Name == "" {
		return nil, errEmpty
	}
	if in.PersonID != nil && v.person(*in.PersonID) == nil {
		return nil, errMissing
	}
	return v, nil
}

// unread says in the household's words why OpenTodo does not read a calendar.
func unread(err error) error {
	var e *opentodo.Error
	if !errors.As(err, &e) {
		return err
	}
	switch e.Code {
	case "invalid_input":
		return errCalendarAddress
	case "private_target":
		return errCalendarPrivate
	case "limit_reached":
		return errCalendarLimit
	case "rate_limited":
		return errWait
	case "feeds_disabled", "token_restricted":
		return errCalendarsOff
	}
	return err
}

// AddCalendar makes OpenTodo read a calendar for everyone here. One that cannot be read is not added.
func (m *Home) AddCalendar(ctx context.Context, by Actor, address string, in CalendarInput) (Undo, error) {
	defer m.locks.lock(calendarsLock)()
	v, err := m.calendars(ctx, by, &in)
	if err != nil {
		return nil, err
	}
	made, err := by.Caller.AddCalendar(ctx, strings.TrimSpace(address), in.Name, v.ID)
	if err != nil {
		return nil, unread(err)
	}
	if made.LastSuccessAt == nil {
		if err := by.Caller.DeleteCalendar(ctx, made.ID); err != nil {
			return nil, gone(err)
		}
		return nil, errCalendarUnread
	}
	if err := m.Store.SetCalendarOf(ctx, made.ID, in.PersonID); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteCalendar(ctx, made.ID)) }, nil
}

// ChangeCalendar says whose a calendar is. Its name is for whoever added it to change.
func (m *Home) ChangeCalendar(ctx context.Context, by Actor, id string, in CalendarInput) (Undo, error) {
	defer m.locks.lock(calendarsLock)()
	v, err := m.calendars(ctx, by, &in)
	if err != nil {
		return nil, err
	}
	was := v.calendar(id)
	if was == nil {
		return nil, errMissing
	}
	if in.Name != was.Name {
		if !was.Mine {
			return nil, errNotYours
		}
		if err := by.Caller.RenameCalendar(ctx, id, in.Name); err != nil {
			return nil, gone(err)
		}
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.ChangeCalendar(ctx, by, id, CalendarInput{was.Name, was.PersonID})
		return err
	}, m.Store.SetCalendarOf(ctx, id, in.PersonID)
}

// RemoveCalendar stops reading a calendar, for everyone.
func (m *Home) RemoveCalendar(ctx context.Context, by Actor, id string) (Undo, error) {
	defer m.locks.lock(calendarsLock)()
	v, err := m.calendars(ctx, by, nil)
	if err != nil {
		return nil, err
	}
	was := v.calendar(id)
	switch {
	case was == nil:
		return nil, errMissing
	case !was.Mine:
		return nil, errNotYours
	}
	all, err := by.Caller.Calendars(ctx)
	if err != nil {
		return nil, err
	}
	address := ""
	for _, c := range all {
		if c.ID == id {
			address = c.URL
		}
	}
	if err := by.Caller.DeleteCalendar(ctx, id); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.AddCalendar(ctx, by, address, CalendarInput{was.Name, was.PersonID})
		return err
	}, m.Store.SetCalendarOf(ctx, id, nil)
}
