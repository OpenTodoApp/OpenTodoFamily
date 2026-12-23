package household

import (
	"context"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// bag is the way of the chore that gets things ready for an appointment, beside those of who goes.
const bag = "bag"

// staying begins the id of what is an appointment only for bags: the next time someone goes to the other home.
const staying = "stay:"

// BagInput is what to bring. Without any things there is no bag.
type BagInput struct {
	Title string `json:"title"`
	// PersonID is who gets it ready, or nil when it is anyone's.
	PersonID *string  `json:"person"`
	Things   []string `json:"things"`
}

// moveAfter is the first day after another on which someone is in the other home than the day before, by their rhythm.
func (s *Stay) moveAfter(day string) string {
	from, err := time.Parse(time.DateOnly, day)
	if err != nil || s == nil || len(s.Runs) == 0 {
		return ""
	}
	at := s.homeOn(day)
	for i := 1; i <= 2*maxRun; i++ {
		on := from.AddDate(0, 0, i).Format(time.DateOnly)
		if s.homeOn(on) != at {
			return on
		}
	}
	return ""
}

// move is the next time a person goes to the other home as an appointment, also when that is today, with how many days
// there are until the one after it.
func (h *Household) move(personID string) (*Event, *Repeat) {
	p := h.person(personID)
	today, err := time.Parse(time.DateOnly, h.today)
	if p == nil || h.Homes == nil || err != nil {
		return nil, nil
	}
	next := p.Stay.moveAfter(today.AddDate(0, 0, -1).Format(time.DateOnly))
	if next == "" {
		return nil, nil
	}
	on, _ := time.Parse(time.DateOnly, next)
	e := &Event{ID: staying + personID, Title: h.Homes.name(p.Stay.homeOn(next)), From: next, To: on.AddDate(0, 0, 1).Format(time.DateOnly)}
	days := 7
	if then, err := time.Parse(time.DateOnly, p.Stay.moveAfter(next)); err == nil {
		days = int(then.Sub(on).Hours() / 24)
	}
	return e, &Repeat{Days: days, From: "fixed"}
}

// bagDay is when to get things ready for something: the day before, or today when it is that late already.
func bagDay(at, today string, zone *time.Location) (string, error) {
	on, err := dayIn(at, zone)
	if err != nil {
		return "", err
	}
	day, before := on.Format(time.DateOnly), on.AddDate(0, 0, -1).Format(time.DateOnly)
	if before < today && today <= day {
		return today, nil
	}
	return before, nil
}

// pack makes the bag of an appointment be what in says. Nil is from an app that does not know of bags, and changes nothing.
// What it gives undoes what it did.
func (m *Home) pack(ctx context.Context, by Actor, v *view, key, eventID string, e *Event, again *Repeat, in *BagInput) (Undo, error) {
	if in == nil || !v.may(by, mayChores) {
		return nothing, nil
	}
	things, err := stepTitles(in.Things)
	if err != nil {
		return nothing, err
	}
	c := v.ride(eventID, bag)
	if len(things) == 0 {
		if c == nil {
			return nothing, nil
		}
		undo, err := m.RemoveChore(ctx, by, c.ID)
		if err != nil {
			return nothing, err
		}
		return undo, nil
	}
	if e == nil {
		return nothing, errMissing
	}
	day, err := bagDay(e.From, m.Now().Format(time.DateOnly), m.Now().Location())
	if err != nil {
		return nothing, err
	}
	var id string
	undo := nothing
	if c == nil {
		id, undo, err = m.addChore(ctx, by, v, key+"-"+bag, ChoreInput{Title: in.Title, Day: day, HolderID: in.PersonID, Repeat: again, Steps: things})
	} else {
		id = c.ID
		was := v.src.rides[id]
		undo, err = m.changeChore(ctx, by, id, func(_ *view, now *Chore) (ChoreInput, error) {
			to := now.input()
			to.Title, to.Repeat, to.Steps = in.Title, again, things
			if !is(now.HolderID, in.PersonID) {
				to.HolderID, to.Turns = in.PersonID, nil
			}
			if was.At != e.From {
				to.Day = day
			}
			return to, nil
		})
		if err == nil {
			undone := undo
			undo = func(ctx context.Context, by Actor) error {
				if err := undone(ctx, by); err != nil {
					return err
				}
				return m.Store.SetRide(ctx, was)
			}
			if was.At == e.From {
				day = was.Day
			}
		}
	}
	if err != nil {
		return nothing, err
	}
	return undo, m.Store.SetRide(ctx, store.Ride{ChoreID: id, EventID: eventID, Way: bag, At: e.From, Day: day, Source: v.src.sourceOf(eventID)})
}

// repack puts a bag on the day before its appointment is now, unless someone gave it another day. What is still ticked for
// a time that is over is opened again.
func (m *Home) repack(ctx context.Context, by Actor, v *view, r store.Ride) error {
	c, t, e := v.chore(r.ChoreID), v.task(r.ChoreID), v.event(r.EventID)
	today, zone := m.Now().Format(time.DateOnly), m.Now().Location()
	day, err := bagDay(e.From, today, zone)
	if err != nil {
		return err
	}
	change := map[string]any{}
	if t.Due != nil && (t.Due.Date == r.Day || c.Repeat.after(r.Day, t.Due.Date)) {
		if t.Due.Date != day {
			due := *t.Due
			due.Date = day
			change["due"] = due
		}
		if person, ok := strings.CutPrefix(r.EventID, staying); ok {
			if _, again := v.move(person); c.Repeat.rule() != again.rule() {
				change["recurrence"] = again.rule()
			}
		}
	}
	if len(change) > 0 {
		if _, err := by.Caller.PatchTask(ctx, c.ID, change); err != nil {
			return gone(err)
		}
	}
	if was, err := dayIn(r.At, zone); err == nil && was.Format(time.DateOnly) < today {
		m.stepsAgain(ctx, by, v, c)
	}
	r.At, r.Day = e.From, day
	return m.Store.SetRide(ctx, r)
}

// after says whether a day is one that a repeat gives after another, as when it was ticked.
func (r *Repeat) after(day, later string) bool {
	if r == nil || later <= day {
		return false
	}
	every := r.every()
	return every == 0 || comesAgain(day, every, later) == later
}
