package household

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"maps"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

func is(a, b *string) bool { return a == b || a != nil && b != nil && *a == *b }

func (c *Chore) whose() *string {
	if c.StandIn != nil {
		return c.StandIn.PersonID
	}
	return c.HolderID
}

// Take gives the open day of a chore that is anyone's to a person.
func (m *Home) Take(ctx context.Context, by Actor, choreID, personID string) (Undo, error) {
	if personID != by.ID && !by.Shared {
		return nil, errNotYours
	}
	return m.reassign(ctx, by, choreID, nil, &personID)
}

// GiveBack makes a person's open day of a chore anyone's.
func (m *Home) GiveBack(ctx context.Context, by Actor, choreID, personID string) (Undo, error) {
	if personID != by.ID && !by.Shared {
		return nil, errNotYours
	}
	return m.reassign(ctx, by, choreID, &personID, nil)
}

// reassign moves a chore's open day from one to another, and only that day when it repeats.
func (m *Home) reassign(ctx context.Context, by Actor, choreID string, from, to *string) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	c := v.chore(choreID)
	if c == nil {
		return nil, errMissing
	}
	if is(c.whose(), to) {
		return nothing, nil // asked twice
	}
	if !is(c.whose(), from) {
		return nil, errTaken
	}
	assigneeID, who, err := v.holding(to)
	if err != nil {
		return nil, err
	}
	if err := m.remember(ctx, by, c); err != nil {
		return nil, err
	}
	if _, err := by.Caller.PatchTask(ctx, choreID, v.held(assigneeID, who)); err != nil {
		return nil, gone(err)
	}
	if err := m.settle(ctx, by, choreID); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.reassign(ctx, by, choreID, to, from)
		return err
	}, nil
}

func nothing(context.Context, Actor) error { return nil }

// remember writes down whose chore it is, before its open day goes to someone else or ends. From then on it is a person
// who decided, and not the app.
func (m *Home) remember(ctx context.Context, by Actor, c *Chore) error {
	if c.Repeat == nil && !c.arranged.keep {
		return nil
	}
	in := c.arranged.written
	in.PersonID, in.Away = by.ID, false
	return m.Store.SetStandIn(ctx, in)
}

// Tick finishes the day of a chore that the person saw. A nil personID means that nobody says who did it. Sent again, or
// by two people at once, it finishes that day only. A phone without a network sends it later: made says when it was
// ticked, and is zero for now.
func (m *Home) Tick(ctx context.Context, by Actor, choreID, day string, personID *string, made time.Time) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	c := v.chore(choreID)
	done := doneAt(made, m.Now())
	late := false
	if c != nil && c.MissedOver && day < c.Day && !v.src.wasDone(choreID, day) {
		switch done.In(m.Now().Location()).Format(time.DateOnly) {
		case c.Day: // seen before midnight and ticked after it: that is today's
			day = c.Day
		case day: // ticked in time, by a phone that had no network
			late = true
		}
	}
	if c == nil || c.Day != "" && c.Day != day && !late {
		return tooLate, nil // already done
	}
	before := *v.task(choreID)
	if due, moved := c.arranged.change["due"].(*opentodo.Due); moved { // out of the holidays or after a missed day, and not written yet
		if _, err := by.Caller.PatchTask(ctx, choreID, map[string]any{"due": due}); err != nil {
			return nil, gone(err)
		}
		before.Due = due
	}
	// OpenTodo writes down the owner of the token as who did it; anyone else is named.
	who := ""
	if personID == nil {
		who = Someone
	} else if p := v.person(*personID); p == nil {
		return nil, errMissing
	} else if p.ID != by.ID {
		who = p.Name
	}
	that := *c // the chore on the day that is done
	if late {
		that.Day, that.arranged.written.Day = day, day
		due := *before.Due
		due.Date = day
		if _, err := by.Caller.PatchTask(ctx, choreID, map[string]any{"due": due}); err != nil {
			return nil, gone(err)
		}
	}
	if err := m.remember(ctx, by, &that); err != nil {
		return nil, err
	}
	that.arranged = c.arranged
	fields := map[string]any{v.lists.Who: orNull(who)}
	waits := v.mustWait(by, personID) && !c.NoYes
	if waits {
		fields[v.lists.Confirm] = say(v.lists.Lang).yes
	}
	change := map[string]any{"completed_at": done.UnixMilli(), "fields": fields}
	after, err := by.Caller.PatchTask(ctx, choreID, change)
	if errors.Is(err, opentodo.ErrUnreachable) {
		// The answer is lost, not always the change: look before saying that it failed, and never send it twice.
		late, cancel := context.WithTimeout(context.WithoutCancel(ctx), 10*time.Second)
		defer cancel()
		now, readErr := by.Caller.Task(late, choreID)
		if readErr != nil || now.CompletedAt == nil && dayOf(now) == day {
			return nil, err
		}
		after, err = now, nil
	}
	if err != nil {
		return nil, gone(err)
	}
	m.stepsAgain(context.WithoutCancel(ctx), by, v, c)
	if late { // the day that is open stays the one it was
		if after, err = by.Caller.PatchTask(context.WithoutCancel(ctx), choreID, map[string]any{"due": before.Due}); err != nil {
			return nil, gone(err)
		}
	}
	after = m.countFrom(context.WithoutCancel(ctx), by, c, after, done)
	if waits && c.Repeat != nil {
		// The day that is done has the word now; the next one begins without it. If this fails, that one waits too.
		_ = v.mark(context.WithoutCancel(ctx), by, choreID, false)
	}
	if err := m.settle(context.WithoutCancel(ctx), by, choreID); err != nil {
		return nil, err
	}
	next, _, _ := v.src.onItsDay(*after, v.lists, m.Now().Format(time.DateOnly))
	return m.untick(&that, &before, v.src.stepsOf(choreID), dayOf(&next)), nil
}

// countFrom puts right the next day of a chore that comes back some days after the last time, when it was ticked on
// another day than today: OpenTodo counts from the moment it hears of it. The day itself is done whatever happens here.
func (m *Home) countFrom(ctx context.Context, by Actor, c *Chore, after *opentodo.Task, done time.Time) *opentodo.Task {
	now := m.Now()
	if c.Repeat == nil || c.Repeat.From != "elastic" || c.Repeat.Days == 0 || after.Due == nil ||
		done.In(now.Location()).Format(time.DateOnly) == now.Format(time.DateOnly) {
		return after
	}
	due := *after.Due
	due.Date = done.In(now.Location()).AddDate(0, 0, c.Repeat.Days).Format(time.DateOnly)
	if right, err := by.Caller.PatchTask(ctx, c.ID, map[string]any{"due": due}); err == nil {
		return right
	}
	return after
}

// tooLate is the undo of a tick that changed nothing: the day was done before it came.
func tooLate(context.Context, Actor) error { return errTooLate }

// longest is how far back a tick may have been made.
const longest = 7 * 24 * time.Hour

// doneAt is when a chore counts as done. The clock of a phone may be wrong, so it is not believed without limits.
func doneAt(made, now time.Time) time.Time {
	if made.IsZero() || made.After(now) {
		return now
	}
	if oldest := now.Add(-longest); made.Before(oldest) {
		return oldest
	}
	return made
}

func dayOf(t *opentodo.Task) string {
	if t.Due == nil {
		return ""
	}
	return t.Due.Date
}

// untick puts a finished day back. movedTo is the day the chore went to, if it repeats.
func (m *Home) untick(was *Chore, before *opentodo.Task, steps []opentodo.Task, movedTo string) Undo {
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(was.ID)()
		v, err := m.view(ctx, by)
		if err != nil {
			return err
		}
		now := v.task(was.ID)
		if now == nil || was.Repeat != nil && dayOf(now) != movedTo || was.Repeat == nil && now.CompletedAt == nil {
			return errTaken
		}
		back := map[string]any{"completed_at": nil}
		if was.Repeat != nil {
			for _, t := range v.src.chores { // the record of that day
				if t.SeriesID == was.ID && t.OccurrenceDate == was.Day && t.CompletedAt != nil {
					if err := by.Caller.DeleteTask(ctx, t.ID); err != nil {
						return gone(err)
					}
				}
			}
			back = map[string]any{"due": before.Due}
		}
		// Whoever had only this day has it again.
		if was.arranged.keep {
			if err := m.Store.SetStandIn(ctx, was.arranged.written); err != nil {
				return err
			}
		} else if err := m.Store.EndStandIn(ctx, was.ID); err != nil {
			return err
		}
		for k, value := range v.held(before.AssigneeID, text(*before, v.lists.Who)) {
			back[k] = value
		}
		if v.lists.Confirm != "" && !was.NoYes {
			back["fields"].(map[string]any)[v.lists.Confirm] = nil
		}
		if _, err = by.Caller.PatchTask(ctx, was.ID, back); err != nil {
			return gone(err)
		}
		return m.stepsBack(ctx, by, v, steps)
	}
}

// restore puts a chore's usual holder back and forgets the stand-in. The caller holds the chore's lock.
func (m *Home) restore(ctx context.Context, c *opentodo.Caller, l Lists, choreID string) error {
	all, err := m.Store.StandIns(ctx)
	if err != nil {
		return err
	}
	in, ok := all[choreID]
	if !ok {
		return nil
	}
	_, err = c.PatchTask(ctx, choreID, map[string]any{"assignee_id": orNull(in.AssigneeID), "fields": map[string]any{l.Who: orNull(in.Who)}})
	if err != nil && !opentodo.IsStatus(err, 404) {
		return err
	}
	return m.Store.EndStandIn(ctx, choreID)
}

// RestoreAll puts every usual holder back now, before the home is disconnected and nobody remembers them.
func (m *Home) RestoreAll(ctx context.Context, by Actor) error {
	all, err := m.Store.StandIns(ctx)
	if err != nil {
		return err
	}
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	var errs []error
	for id := range all {
		unlock := m.locks.lock(id)
		err := m.restore(ctx, by.Caller, lists, id)
		unlock()
		if errors.Is(err, opentodo.ErrUnreachable) {
			return err // the others would wait in vain too
		}
		errs = append(errs, err)
	}
	return errors.Join(errs...)
}

// ChoreInput is what a person says about a chore. Without a holder it is anyone's.
type ChoreInput struct {
	Title     string  `json:"title"`
	Day       string  `json:"day"`
	HolderID  *string `json:"holderId"`
	AreaID    string  `json:"areaId"`
	Repeat    *Repeat `json:"repeat"`
	DoneMeans string  `json:"doneMeans"`
	// Picture is a drawing chosen for it, or empty for the one the app guesses.
	Picture string `json:"picture"`
	// Turns are the people who do it one after the other, in this order; HolderID then says whose turn it is.
	Turns []string `json:"turns"`
	// Stars is what it is worth, 1 to 10, or 0 for nothing said; nil leaves it as it is.
	Stars *int `json:"stars"`
	// NotInHolidays leaves it out while school is closed; nil leaves it as it is.
	NotInHolidays *bool `json:"notInHolidays"`
	// SchoolDays are the numbers of the days of the school it goes by, or none; nil leaves them as they are.
	SchoolDays []int `json:"schoolDays"`
	// MissedOver ends a day nobody did at midnight; nil leaves it as it is.
	MissedOver *bool `json:"missedOver"`
	// Season is the part of the year it is for, or zeros for all of it; nil leaves it as it is.
	Season *Season `json:"season"`
	// Daypart is one of the parts of the day, or empty for any time; nil leaves it as it is.
	Daypart *string `json:"daypart"`
	// NoYes says that its stars never wait for a yes; nil leaves it as it is.
	NoYes *bool `json:"noYes"`
	// Steps are what it is made of, in order; nil leaves them as they are.
	Steps []string `json:"steps"`
}

func (m *Home) properties(ctx context.Context, by Actor, v *view, in *ChoreInput) (map[string]any, error) {
	title := strings.TrimSpace(in.Title)
	if title == "" {
		return nil, errEmpty
	}
	if in.AreaID != "" && v.area(in.AreaID) == nil {
		return nil, errMissing
	}
	turns := map[string]any{"fields": map[string]any{}}
	if err := m.takeTurns(ctx, by, v, in, turns); err != nil {
		return nil, err
	}
	assigneeID, who, err := v.holding(in.HolderID)
	if err != nil {
		return nil, err
	}
	p := v.held(assigneeID, who)
	maps.Copy(p["fields"].(map[string]any), turns["fields"].(map[string]any))
	p["rotation"] = turns["rotation"]
	p["title"], p["description"], p["section_id"], p["due"] = title, strings.TrimSpace(in.DoneMeans), orNull(in.AreaID), nil
	p["recurrence"] = orNull(in.Repeat.rule())
	if in.Picture != drawingIn(in.Picture) {
		return nil, errMissing
	}
	if in.Picture != "" || v.lists.Picture != "" {
		if err := m.field(ctx, by, v, &v.lists.Picture, v.lists.Chores, say(v.lists.Lang).picture); err != nil {
			return nil, err
		}
		p["fields"].(map[string]any)[v.lists.Picture] = orNull(in.Picture)
	}
	if in.Stars != nil {
		if *in.Stars < 0 || *in.Stars > maxStars {
			return nil, errMissing
		}
		if *in.Stars > 0 || v.lists.Stars != "" {
			if err := m.fieldOf(ctx, by, v, &v.lists.Stars, v.lists.Chores, say(v.lists.Lang).stars, "number"); err != nil {
				return nil, err
			}
			p["fields"].(map[string]any)[v.lists.Stars] = orZero(*in.Stars)
		}
	}
	if in.NotInHolidays != nil && (*in.NotInHolidays || v.lists.Holidays != "") {
		if err := m.field(ctx, by, v, &v.lists.Holidays, v.lists.Chores, say(v.lists.Lang).holidays); err != nil {
			return nil, err
		}
		word := ""
		if *in.NotInHolidays {
			word = say(v.lists.Lang).leftOut
		}
		p["fields"].(map[string]any)[v.lists.Holidays] = orNull(word)
	}
	if len(in.SchoolDays) > 0 || in.SchoolDays != nil && v.lists.SchoolDay != "" {
		if slices.ContainsFunc(in.SchoolDays, func(n int) bool { return n < 1 || n > mostDays }) {
			return nil, errMissing
		}
		if err := m.field(ctx, by, v, &v.lists.SchoolDay, v.lists.Chores, say(v.lists.Lang).schoolDay); err != nil {
			return nil, err
		}
		p["fields"].(map[string]any)[v.lists.SchoolDay] = orNull(daysText(in.SchoolDays))
	}
	if err := m.moment(ctx, by, v, in, p["fields"].(map[string]any)); err != nil {
		return nil, err
	}
	if in.Day != "" {
		if _, err := time.Parse(time.DateOnly, in.Day); err != nil {
			return nil, errMissing
		}
		p["due"] = opentodo.Due{Date: in.Day}
	}
	return p, nil
}

// moment writes when in the year and the day a chore is for, and what happens to a day that nobody did or that is done.
func (m *Home) moment(ctx context.Context, by Actor, v *view, in *ChoreInput, fields map[string]any) error {
	w := say(v.lists.Lang)
	put := func(id *string, name, word string) error {
		if word == "" && *id == "" {
			return nil // a home that never needed the field does not get it
		}
		if err := m.field(ctx, by, v, id, v.lists.Chores, name); err != nil {
			return err
		}
		fields[*id] = orNull(word)
		return nil
	}
	when := func(on bool, word string) string {
		if on {
			return word
		}
		return ""
	}
	if in.MissedOver != nil {
		if err := put(&v.lists.Missed, w.missed, when(*in.MissedOver, w.over)); err != nil {
			return err
		}
	}
	if in.Season != nil {
		word := ""
		if *in.Season != (Season{}) {
			if !in.Season.valid() {
				return errMissing
			}
			word = fmt.Sprintf("%d-%d", in.Season.From, in.Season.To)
		}
		if err := put(&v.lists.Season, w.season, word); err != nil {
			return err
		}
	}
	if in.Daypart != nil {
		word := ""
		if *in.Daypart != "" {
			i := slices.Index(dayparts, *in.Daypart)
			if i < 0 {
				return errMissing
			}
			word = w.dayparts[i]
		}
		if err := put(&v.lists.Daypart, w.daypart, word); err != nil {
			return err
		}
	}
	if in.NoYes != nil {
		return put(&v.lists.Confirm, w.confirm, when(*in.NoYes, w.no))
	}
	return nil
}

// AddChore adds a chore. key makes sending it again harmless.
func (m *Home) AddChore(ctx context.Context, by Actor, key string, in ChoreInput) (Undo, error) {
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	_, undo, err := m.addChore(ctx, by, v, key, in)
	return undo, err
}

func (m *Home) addChore(ctx context.Context, by Actor, v *view, key string, in ChoreInput) (id string, undo Undo, err error) {
	steps, err := stepTitles(in.Steps)
	if err != nil {
		return "", nil, err
	}
	p, err := m.properties(ctx, by, v, &in)
	if err != nil {
		return "", nil, err
	}
	p["project_id"] = v.lists.Chores
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
	if err != nil {
		return "", nil, gone(err)
	}
	defer m.locks.lock(made.ID)()
	if _, err := m.setSteps(ctx, by, v, made.ID, steps); err != nil {
		return "", nil, errors.Join(err, by.Caller.DeleteTask(ctx, made.ID)) // not half a routine
	}
	// Whose turn it is, as it was made: someone may finish it in OpenTodo before it is read again.
	if _, known := v.src.standIns[made.ID]; !known && in.Turns != nil && text(*made, v.lists.Turns) != "" {
		turn := store.StandIn{ChoreID: made.ID, Day: dayOf(made), AssigneeID: made.AssigneeID, Who: text(*made, v.lists.Who), PersonID: by.ID}
		if err := m.Store.SetStandIn(ctx, turn); err != nil {
			return "", nil, err
		}
	}
	if err := m.settle(ctx, by, made.ID); err != nil {
		return "", nil, err
	}
	return made.ID, func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, made.ID)) }, nil
}

// ChangeChore replaces what a chore says. Its open day goes to the new holder too.
func (m *Home) ChangeChore(ctx context.Context, by Actor, choreID string, in ChoreInput) (Undo, error) {
	return m.changeChore(ctx, by, choreID, func(v *view, _ *Chore) (ChoreInput, error) {
		if !v.may(by, mayChores) {
			return in, errNotYours
		}
		return in, nil
	})
}

// changeChore lets say decide what a chore becomes, from what it is now.
func (m *Home) changeChore(ctx context.Context, by Actor, choreID string, say func(*view, *Chore) (ChoreInput, error)) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	c, before := v.chore(choreID), v.task(choreID)
	if c == nil {
		return nil, errMissing
	}
	in, err := say(v, c)
	if err != nil {
		return nil, err
	}
	p, err := m.properties(ctx, by, v, &in)
	if err != nil {
		return nil, err
	}
	if before.Due != nil && before.Due.Date == in.Day {
		delete(p, "due") // keeps a time that was set in OpenTodo
	}
	if c.Repeat != nil && in.Repeat != nil && c.Repeat.rule() == in.Repeat.rule() {
		delete(p, "recurrence") // keeps OpenTodo's own words
	}
	if c.StandIn != nil && is(c.HolderID, in.HolderID) && c.Day == in.Day {
		delete(p, "assignee_id") // the holder is not what changed, so today's stand-in stays
		delete(p["fields"].(map[string]any), v.lists.Who)
	} else if err := m.Store.EndStandIn(ctx, choreID); err != nil {
		return nil, err
	}
	back := nothing
	if in.Steps != nil {
		steps, err := stepTitles(in.Steps)
		if err != nil {
			return nil, err
		}
		if back, err = m.setSteps(ctx, by, v, choreID, steps); err != nil {
			return nil, errors.Join(err, back(ctx, by))
		}
	}
	if _, err := by.Caller.PatchTask(ctx, choreID, p); err != nil {
		return nil, errors.Join(gone(err), back(ctx, by))
	}
	if err := m.settle(ctx, by, choreID); err != nil {
		return nil, err
	}
	was := c.input()
	return func(ctx context.Context, by Actor) error {
		if _, err := m.changeChore(ctx, by, choreID, func(*view, *Chore) (ChoreInput, error) { return was, nil }); err != nil {
			return err
		}
		return back(ctx, by)
	}, nil
}

// input is what a person would say to make the chore as it is.
func (c *Chore) input() ChoreInput {
	stars, notInHolidays, schoolDays := c.Stars, c.NotInHolidays, append([]int{}, c.SchoolDays...)
	missedOver, season, daypart, noYes := c.MissedOver, Season{}, c.Daypart, c.NoYes
	if c.Season != nil {
		season = *c.Season
	}
	return ChoreInput{Title: c.Title, Day: c.Day, HolderID: c.HolderID, AreaID: c.AreaID, Repeat: c.Repeat, DoneMeans: c.DoneMeans, Picture: c.Picture, Turns: c.Turns, Stars: &stars, NotInHolidays: &notInHolidays, SchoolDays: schoolDays, MissedOver: &missedOver, Season: &season, Daypart: &daypart, NoYes: &noYes}
}

// RemoveChore moves a chore to OpenTodo's trash.
func (m *Home) RemoveChore(ctx context.Context, by Actor, choreID string) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	if v.chore(choreID) == nil {
		return nil, errMissing
	}
	if err := by.Caller.DeleteTask(ctx, choreID); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, choreID, map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}

// areaChores are the open chores of an area, in a stable order.
func (v *view) areaChores(areaID string) []Chore {
	var list []Chore
	for _, c := range v.Chores {
		if c.AreaID == areaID {
			list = append(list, c)
		}
	}
	slices.SortFunc(list, func(a, b Chore) int { return cmp.Compare(a.ID, b.ID) })
	return list
}
