package household

import (
	"cmp"
	"context"
	"errors"
	"regexp"
	"slices"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// Away are the days on which a person does nothing here, both included.
type Away struct {
	From string `json:"from"`
	To   string `json:"to"`
}

var awayText = regexp.MustCompile(`^\s*(\d{4}-\d\d-\d\d)\D+(\d{4}-\d\d-\d\d)\s*$`)

func (a Away) String() string { return a.From + " – " + a.To }

func (a Away) valid() bool {
	_, from := time.Parse(time.DateOnly, a.From)
	_, to := time.Parse(time.DateOnly, a.To)
	return from == nil && to == nil && a.From <= a.To
}

// awayIn reads a person's entry. What is over is nothing.
func awayIn(written, today string) *Away {
	m := awayText.FindStringSubmatch(written)
	if m == nil {
		return nil
	}
	if a := (Away{m[1], m[2]}); a.valid() && a.To >= today {
		return &a
	}
	return nil
}

func (h *Household) isAway(id, day string) bool {
	p := h.person(id)
	return p != nil && p.Away != nil && p.Away.From <= day && day <= p.Away.To
}

// turnsOf are the people who do a chore one after the other: OpenTodo's own list, or the names in "Turns" when someone
// has no account.
func (h *Household) turnsOf(t opentodo.Task, l Lists) []string {
	if t.Recurrence == "" {
		return nil
	}
	ids := h.split(text(t, l.Turns))
	if len(ids) == 0 {
		for _, id := range t.Rotation {
			if h.person(id) != nil {
				ids = append(ids, id)
			}
		}
	}
	if len(ids) < 2 {
		return nil
	}
	return ids
}

// after is whose turn follows a person's, among those who are there. nil when nobody is.
func after(turns []string, id *string, there func(string) bool) *string {
	at := -1
	if id != nil {
		at = slices.Index(turns, *id)
	}
	for i := range turns {
		if next := turns[(at+1+i)%len(turns)]; there(next) {
			return &next
		}
	}
	return nil
}

// arrangement is who has a chore, as it should be.
type arrangement struct {
	turns []string
	usual *string // whose chore it is, or whose turn
	now   *string // who has its open day
	// written is what this server has to remember, if keep. change is what OpenTodo does not have right, or nil.
	written store.StandIn
	keep    bool
	change  map[string]any
	// missed says that the day before is over, and its steps with it.
	missed bool
	// settled says that nothing has to be written anywhere.
	settled bool
}

// arrange is the one place that decides who has a chore: from what OpenTodo says, what was written down, the turns, who
// is away and, with two homes, who is in the other one.
func (s *source) arrange(h *Household, t opentodo.Task, l Lists, today string) arrangement {
	day, who := dayOf(&t), text(t, l.Who)
	has := h.holder(t.AssigneeID, who)
	a := arrangement{turns: h.turnsOf(t, l), usual: has, now: has}
	was, known := s.standIns[t.ID]
	a.written = store.StandIn{ChoreID: t.ID, Day: day, AssigneeID: t.AssigneeID, Who: who, PersonID: was.PersonID}
	belongsTo := func(id *string) {
		a.usual = id
		a.written.AssigneeID, a.written.Who, _ = h.holding(id)
	}
	over := false
	if known {
		a.usual, a.written.AssigneeID, a.written.Who, a.written.Away = h.holder(was.AssigneeID, was.Who), was.AssigneeID, was.Who, was.Away
		done := s.lastDone(t.ID, was.Day)
		// With turns, only a finished day hands over; a date that was moved does not.
		if over = t.Recurrence != "" && was.Day != day && (done != nil || a.turns == nil); over {
			if a.turns != nil {
				by := h.holder(done.AssigneeID, text(*done, l.Who))
				if by == nil && text(*done, l.Who) != Someone {
					by = h.holder(done.CompletedBy, "")
				}
				if by == nil || !slices.Contains(a.turns, *by) {
					by = a.usual
				}
				belongsTo(after(a.turns, by, func(string) bool { return true }))
			}
			a.now, a.written.Away = a.usual, false
		}
	}
	on := max(day, today) // a chore from before is for today
	home := ""
	if area := h.area(t.SectionID); area != nil {
		home = area.Home
	}
	away := a.usual != nil && !h.canDo(*a.usual, on, home)
	switch {
	case away && (is(a.now, a.usual) || a.written.Away && (a.now == nil || !h.canDo(*a.now, on, home))):
		a.now, a.written.Away = after(a.turns, a.usual, func(id string) bool { return h.canDo(id, on, home) }), true
	case !away && a.written.Away:
		a.now, a.written.Away = a.usual, false
	}
	a.keep = !is(a.now, a.usual) || text(t, l.Turns) != "" && a.turns != nil
	if over || !is(a.now, has) {
		assigneeID, name := a.written.AssigneeID, a.written.Who // as it was, also when it is nobody we know
		if !is(a.now, a.usual) {
			assigneeID, name, _ = h.holding(a.now)
		}
		if assigneeID != t.AssigneeID || name != who {
			a.change = map[string]any{"assignee_id": orNull(assigneeID), "fields": map[string]any{l.Who: orNull(name)}}
		}
	}
	a.settled = a.change == nil && known == a.keep && (!known || was == a.written)
	return a
}

// lastDone is the record of the last finished day of a repeating chore, from a day on.
func (s *source) lastDone(id, from string) *opentodo.Task {
	var last *opentodo.Task
	for i, t := range s.chores {
		if t.SeriesID == id && t.OccurrenceDate >= from && t.CompletedAt != nil && t.DeletedAt == nil && !t.Skipped &&
			(last == nil || t.OccurrenceDate > last.OccurrenceDate) {
			last = &s.chores[i]
		}
	}
	return last
}

// wasDone says whether a day of a repeating chore has its record.
func (s *source) wasDone(id, day string) bool {
	return slices.ContainsFunc(s.chores, func(t opentodo.Task) bool {
		return t.SeriesID == id && t.OccurrenceDate == day && t.CompletedAt != nil && t.DeletedAt == nil
	})
}

// settle writes down who has a chore. The caller holds the chore's lock.
func (m *Home) settle(ctx context.Context, by Actor, id string) error {
	v, err := m.view(ctx, by)
	if err != nil || slices.Contains(v.Missing, "chores") {
		return err
	}
	c := v.chore(id)
	if c == nil { // done for good, or removed
		return m.Store.EndStandIn(ctx, id)
	}
	a := c.arranged
	if a.settled {
		return nil
	}
	a.written.PersonID = cmp.Or(a.written.PersonID, by.ID)
	// Whom it goes back to is written before someone else gets it, and forgotten after it went back.
	first := !is(a.now, a.usual)
	if first {
		if err := m.Store.SetStandIn(ctx, a.written); err != nil {
			return err
		}
	}
	if a.change != nil {
		if _, err := by.Caller.PatchTask(ctx, id, a.change); err != nil {
			return gone(err)
		}
		if a.missed {
			m.stepsAgain(ctx, by, v, c)
		}
	}
	switch {
	case first:
		return nil
	case a.keep:
		return m.Store.SetStandIn(ctx, a.written)
	}
	return m.Store.EndStandIn(ctx, id)
}

// settleAll writes down who has each chore, where that is not so yet.
func (m *Home) settleAll(ctx context.Context, by Actor) error {
	v, err := m.view(ctx, by)
	if err != nil {
		return err
	}
	if turned, err := m.turnWeeks(ctx, by, v); err != nil {
		return err
	} else if turned {
		if v, err = m.view(ctx, by); err != nil {
			return err
		}
	}
	ids := []string{}
	for _, c := range v.Chores {
		if !c.arranged.settled {
			ids = append(ids, c.ID)
		}
	}
	if !slices.Contains(v.Missing, "chores") {
		for id := range v.src.standIns {
			if v.chore(id) == nil {
				ids = append(ids, id)
			}
		}
	}
	var errs []error
	for _, id := range ids {
		unlock := m.locks.lock(id)
		err := m.settle(ctx, by, id)
		unlock()
		if errors.Is(err, opentodo.ErrUnreachable) {
			return err // the others would wait in vain too
		}
		errs = append(errs, err)
	}
	return errors.Join(append(errs, m.goAlongAll(ctx, by, v))...)
}

// Settle hands turns on, gives the chores of whoever is away to others, and ends what was for one day, as when a chore
// was finished in OpenTodo. It does not need anyone to have the app open.
func (m *Home) Settle(ctx context.Context, open *opentodo.Client) error {
	people, err := m.Store.Tokens(ctx, m.Now())
	if err != nil {
		return err
	}
	for _, p := range people {
		err := m.settleAll(ctx, Actor{ID: p.ID, Caller: open.WithToken(p.Token)})
		if opentodo.IsStatus(err, 401) || errors.Is(err, ErrGone) {
			continue // the next one may do
		}
		if errors.Is(err, errNotReady) {
			return nil
		}
		return err
	}
	return nil
}

// field gives a text field that a home may not have yet, and makes it when it is first needed.
func (m *Home) field(ctx context.Context, by Actor, v *view, id *string, project, name string) error {
	return m.fieldOf(ctx, by, v, id, project, name, "text")
}

// fieldOf is field for a field of any of OpenTodo's kinds, such as "number".
func (m *Home) fieldOf(ctx context.Context, by Actor, v *view, id *string, project, name, kind string) error {
	if *id != "" {
		return nil
	}
	defer m.locks.lock("field")()
	// Someone else may have made it meanwhile.
	fields, err := by.Caller.Fields(ctx)
	if err != nil {
		return err
	}
	i := slices.IndexFunc(fields, func(f opentodo.Field) bool {
		return f.ProjectID == project && f.Type == kind && same(f.Name, name)
	})
	if i >= 0 {
		*id = fields[i].ID
	} else {
		made, err := by.Caller.CreateField(ctx, opentodo.Field{ProjectID: project, Name: name, Type: kind})
		if err != nil {
			return gone(err)
		}
		*id = made.ID
	}
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	lists.Turns, lists.Away = cmp.Or(v.lists.Turns, lists.Turns), cmp.Or(v.lists.Away, lists.Away)
	lists.Since, lists.BirthdayOf = cmp.Or(v.lists.Since, lists.Since), cmp.Or(v.lists.BirthdayOf, lists.BirthdayOf)
	lists.For, lists.Where = cmp.Or(v.lists.For, lists.For), cmp.Or(v.lists.Where, lists.Where)
	lists.Picture, lists.Place = cmp.Or(v.lists.Picture, lists.Picture), cmp.Or(v.lists.Place, lists.Place)
	lists.Stars, lists.Stay = cmp.Or(v.lists.Stars, lists.Stars), cmp.Or(v.lists.Stay, lists.Stay)
	lists.Home = cmp.Or(v.lists.Home, lists.Home)
	lists.Confirm, lists.Holidays = cmp.Or(v.lists.Confirm, lists.Confirm), cmp.Or(v.lists.Holidays, lists.Holidays)
	lists.SchoolDay, lists.Missed = cmp.Or(v.lists.SchoolDay, lists.SchoolDay), cmp.Or(v.lists.Missed, lists.Missed)
	lists.Season, lists.Daypart = cmp.Or(v.lists.Season, lists.Season), cmp.Or(v.lists.Daypart, lists.Daypart)
	lists.Price, lists.Claims = cmp.Or(v.lists.Price, lists.Price), cmp.Or(v.lists.Claims, lists.Claims)
	return m.Store.SetLists(ctx, lists)
}

// takeTurns writes who does a chore one after the other.
func (m *Home) takeTurns(ctx context.Context, by Actor, v *view, in *ChoreInput, p map[string]any) error {
	turns := []string{}
	accounts := true
	for _, id := range in.Turns {
		person := v.person(id)
		if person == nil {
			return errMissing
		}
		if !slices.Contains(turns, id) {
			turns, accounts = append(turns, id), accounts && person.Account
		}
	}
	if in.Repeat == nil || len(turns) < 2 {
		turns = nil
	}
	p["rotation"] = []string{}
	names := any(nil)
	switch {
	case turns != nil && accounts:
		p["rotation"] = turns
	case turns != nil:
		if err := m.field(ctx, by, v, &v.lists.Turns, v.lists.Chores, say(v.lists.Lang).turns); err != nil {
			return err
		}
		names = v.names(turns)
	}
	if v.lists.Turns != "" {
		p["fields"].(map[string]any)[v.lists.Turns] = names
	}
	if turns != nil && (in.HolderID == nil || !slices.Contains(turns, *in.HolderID)) {
		in.HolderID = &turns[0] // someone has to begin
	}
	return nil
}

// SetAway says from when until when a person is away, or with nil that they are here.
func (m *Home) SetAway(ctx context.Context, by Actor, id string, away *Away) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	if away != nil && !away.valid() {
		return nil, errMissing
	}
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	p := v.person(id)
	switch {
	case p == nil || slices.Contains(v.Missing, "people"):
		return nil, errMissing
	case p.Account && (by.Shared || id != by.ID):
		return nil, errNotYours
	}
	if err := m.field(ctx, by, v, &v.lists.Away, v.lists.People, say(v.lists.Lang).away); err != nil {
		return nil, err
	}
	written := ""
	if away != nil {
		written = away.String()
	}
	change := map[string]any{"fields": map[string]any{v.lists.Away: orNull(written)}}
	if p.entry == "" {
		change["project_id"], change["assignee_id"], change["title"] = v.lists.People, p.ID, p.Name
		_, err = by.Caller.CreateTask(ctx, change)
	} else {
		_, err = by.Caller.PatchTask(ctx, p.entry, change)
	}
	if err != nil {
		return nil, gone(err)
	}
	was := p.Away
	if err := m.settleSoon(ctx, by); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.SetAway(ctx, by, id, was)
		return err
	}, nil
}
