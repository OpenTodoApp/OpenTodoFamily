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

// Ride is what a chore is for: bringing someone to an appointment, "there", fetching them, "back", or what they need, "bag".
type Ride struct {
	EventID string `json:"eventId"`
	Way     string `json:"way"`
}

// RideInput is who goes one way. Without a person it is anyone's.
type RideInput struct {
	Way      string  `json:"way"`
	Title    string  `json:"title"`
	Day      string  `json:"day"`
	PersonID *string `json:"person"`
}

var ways = []string{"there", "back"}

func (h *Household) event(id string) *Event {
	i := slices.IndexFunc(h.Events, func(e Event) bool { return e.ID == id })
	if i >= 0 {
		return &h.Events[i]
	}
	if a := h.appointment(id); a != nil {
		return a.event()
	}
	if person, ok := strings.CutPrefix(id, staying); ok {
		e, _ := h.move(person)
		return e
	}
	return nil
}

// at is when one goes.
func (e *Event) at(way string) string {
	if way == "back" {
		return e.To
	}
	return e.From
}

func (h *Household) ride(eventID, way string) *Chore {
	i := slices.IndexFunc(h.Chores, func(c Chore) bool { return c.Ride != nil && *c.Ride == Ride{eventID, way} })
	if i < 0 {
		return nil
	}
	return &h.Chores[i]
}

func (h *Household) addRides(rides map[string]store.Ride) {
	for i, c := range h.Chores {
		if r, ok := rides[c.ID]; ok {
			h.Chores[i].Ride = &Ride{r.EventID, r.Way}
		}
	}
}

// SetRides says who brings someone to an appointment and back, and what they bring. A way that is not wanted has no chore.
func (m *Home) SetRides(ctx context.Context, by Actor, key, eventID string, wanted []RideInput, things *BagInput) (Undo, error) {
	defer m.locks.lock("event " + eventID)()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	if found, err := m.findMoved(ctx, by, v); err != nil {
		return nil, err
	} else if found { // or it would get a second pair of chores
		if v, err = m.allowed(ctx, by, mayChores); err != nil {
			return nil, err
		}
	}
	e := v.event(eventID)
	person, stays := strings.CutPrefix(eventID, staying)
	if stays {
		if len(wanted) > 0 || v.person(person) == nil {
			return nil, errMissing
		}
		_, again := v.move(person)
		return m.pack(ctx, by, v, key, eventID, e, again, things)
	}
	if e == nil || slices.ContainsFunc(wanted, func(w RideInput) bool { return !slices.Contains(ways, w.Way) }) {
		return nil, errMissing
	}
	var undos []Undo
	for _, way := range ways {
		c := v.ride(eventID, way)
		i := slices.IndexFunc(wanted, func(w RideInput) bool { return w.Way == way })
		var undo Undo
		switch {
		case i < 0 && c == nil, i >= 0 && c != nil && is(c.whose(), wanted[i].PersonID):
			continue
		case i < 0:
			undo, err = m.RemoveChore(ctx, by, c.ID)
		case c != nil:
			undo, err = m.changeChore(ctx, by, c.ID, func(_ *view, now *Chore) (ChoreInput, error) {
				in := now.input()
				in.HolderID = wanted[i].PersonID
				return in, nil
			})
		default:
			w := wanted[i]
			if w.Day == "" {
				return nil, errMissing
			}
			var id string
			id, undo, err = m.addChore(ctx, by, v, key+"-"+way, ChoreInput{Title: w.Title, Day: w.Day, HolderID: w.PersonID})
			if err == nil {
				err = m.Store.SetRide(ctx, store.Ride{ChoreID: id, EventID: eventID, Way: way, At: e.at(way), Day: w.Day, Source: v.src.sourceOf(eventID)})
			}
		}
		if err != nil {
			return nil, err
		}
		undos = append(undos, undo)
	}
	undo, err := m.pack(ctx, by, v, key, eventID, e, nil, things)
	if err != nil {
		return nil, err
	}
	undos = append(undos, undo)
	return func(ctx context.Context, by Actor) error {
		var errs []error
		for _, undo := range undos {
			errs = append(errs, undo(ctx, by))
		}
		return errors.Join(errs...)
	}, nil
}

// lasting is what stays of an event when it moves, or nothing if the calendar does not say.
func lasting(e opentodo.Event) string {
	if e.UID == "" {
		return ""
	}
	return e.SubscriptionID + "/" + e.UID
}

func (s *source) sourceOf(eventID string) string {
	i := slices.IndexFunc(s.events, func(e opentodo.Event) bool { return e.ID == eventID })
	if i < 0 {
		return ""
	}
	return lasting(s.events[i])
}

// findMoved looks for the appointments that are gone from where they were, and ties their chores to them again. One of a
// series is not looked for: what is left of the series are other appointments.
func (m *Home) findMoved(ctx context.Context, by Actor, v *view) (found bool, err error) {
	lost := []store.Ride{}
	for id, r := range v.src.rides {
		if r.Source != "" && v.Calendars != nil && v.chore(id) != nil && v.event(r.EventID) == nil {
			lost = append(lost, r)
		}
	}
	if len(lost) == 0 {
		return false, nil
	}
	// As far as OpenTodo answers at once, so that a series shows more than one of its appointments.
	now := m.Now()
	events, _, err := by.Caller.Events(ctx, now.AddDate(0, 0, -60).Format(time.DateOnly), now.AddDate(0, 0, 31).Format(time.DateOnly))
	if err != nil {
		return false, err
	}
	ids := map[string][]string{}
	for _, e := range events {
		ids[lasting(e)] = append(ids[lasting(e)], e.ID)
	}
	for _, r := range lost {
		if now := ids[r.Source]; len(now) == 1 && now[0] != r.EventID {
			r.EventID = now[0]
			if err := m.Store.SetRide(ctx, r); err != nil {
				return found, err
			}
			v.src.rides[r.ChoreID], found = r, true
		}
	}
	return found, nil
}

// strayed are the chores whose appointment is at another time than when they were made.
func (v *view) strayed() (ids []string) {
	for id, r := range v.src.rides {
		if e := v.event(r.EventID); e != nil && v.chore(id) != nil && e.at(r.Way) != r.At {
			ids = append(ids, id)
		}
	}
	return ids
}

// goAlong moves a chore as many days as its appointment moved, unless someone moved the chore.
func (m *Home) goAlong(ctx context.Context, by Actor, id string) error {
	defer m.locks.lock(id)()
	v, err := m.view(ctx, by)
	if err != nil {
		return err
	}
	if !slices.Contains(v.strayed(), id) {
		return nil
	}
	r, t := v.src.rides[id], v.task(id)
	if r.Way == bag {
		return m.repack(ctx, by, v, r)
	}
	at := v.event(r.EventID).at(r.Way)
	day, err := shifted(r.Day, r.At, at, m.Now().Location())
	if err != nil {
		return err
	}
	if day != r.Day && t.Due != nil && t.Due.Date == r.Day {
		due := *t.Due
		due.Date = day
		if _, err := by.Caller.PatchTask(ctx, id, map[string]any{"due": due}); err != nil {
			return gone(err)
		}
	}
	r.At, r.Day = at, day // after the chore: if this does not happen, the next look finds it moved already
	return m.Store.SetRide(ctx, r)
}

// shifted is day, as many days later as now is after then.
func shifted(day, then, now string, zone *time.Location) (string, error) {
	was, err1 := dayIn(then, zone)
	is, err2 := dayIn(now, zone)
	on, err3 := time.Parse(time.DateOnly, day)
	return on.Add(is.Sub(was)).Format(time.DateOnly), errors.Join(err1, err2, err3)
}

// dayIn is the day of a moment as an Event has it, at midnight in UTC, where every day is as long.
func dayIn(at string, zone *time.Location) (time.Time, error) {
	if t, err := time.Parse("2006-01-02T15:04Z", at); err == nil {
		at = t.In(zone).Format(time.DateOnly)
	}
	return time.Parse(time.DateOnly, at[:min(len(at), len(time.DateOnly))])
}

// goAlongAll moves what has to. It does not need anyone to have the app open.
func (m *Home) goAlongAll(ctx context.Context, by Actor, v *view) error {
	if _, err := m.findMoved(ctx, by, v); err != nil {
		return err
	}
	var errs []error
	for _, id := range v.strayed() {
		err := m.goAlong(ctx, by, id)
		if errors.Is(err, opentodo.ErrUnreachable) {
			return err
		}
		errs = append(errs, err)
	}
	return errors.Join(errs...)
}
