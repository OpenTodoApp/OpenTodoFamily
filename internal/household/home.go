package household

import (
	"context"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// Home reads and changes one household. It is safe for use by several goroutines.
type Home struct {
	Store *store.Store
	Now   func() time.Time
	// Tell hears what one person should know about, if set.
	Tell func(News)
	// Left hears who was signed in and is no longer in the home, if set.
	Left    func(context.Context, store.Person)
	locks   locks
	members sync.Mutex // who belongs to the home
}

// Actor is who makes a change: the person whose token is used, and on which kind of screen.
type Actor struct {
	ID     string
	Caller *opentodo.Caller
	// Shared is a screen of the whole home: what is done there may be anybody's.
	Shared bool
	// Helper is the person without an account whose link this is, and who does what is done.
	Helper string
}

// Undo takes one change back, unless something else has changed the same thing since.
type Undo func(ctx context.Context, by Actor) error

// Refusal is a change that the household does not allow. Code is for the app.
type Refusal struct{ Code, Message string }

func (r *Refusal) Error() string { return r.Code }

var (
	errMissing   = &Refusal{"not_found", "It is not there any more."}
	errTaken     = &Refusal{"taken", "Someone else has it now."}
	errTooLate   = &Refusal{"too_late", "It is too late to undo this."}
	errNotYours  = &Refusal{"not_yours", "That is for someone else to decide."}
	errEmpty     = &Refusal{"empty", "It needs a name."}
	errNameTaken = &Refusal{"name_taken", "There is already one with this name."}
	errName      = &Refusal{"name", "A name cannot have a comma or an arrow."}
	errInUse     = &Refusal{"in_use", "Someone still has this role."}
	errRepeats   = &Refusal{"repeats", "It repeats in OpenTodo, and can be changed there."}
	errPassword  = &Refusal{"password_needed", "This needs your OpenTodo password."}
	errNotShared = &Refusal{"not_shared", "The list could not be shared."}
	errNotAdded  = &Refusal{"not_added", "They could not be added."}
	errFewStars  = &Refusal{"few_stars", "There are not enough stars for it."}
	errNotReady  = &Refusal{"not_set_up", "This home is not ready yet."}
)

// locks makes changes to the same thing wait for each other.
type locks struct {
	mu   sync.Mutex
	held map[string]*lock
}

type lock struct {
	sync.Mutex
	waiting int
}

func (l *locks) lock(id string) (unlock func()) {
	l.mu.Lock()
	if l.held == nil {
		l.held = map[string]*lock{}
	}
	one := l.held[id]
	if one == nil {
		one = &lock{}
		l.held[id] = one
	}
	one.waiting++
	l.mu.Unlock()
	one.Lock()
	return func() {
		one.Unlock()
		l.mu.Lock()
		defer l.mu.Unlock()
		if one.waiting--; one.waiting == 0 {
			delete(l.held, id)
		}
	}
}

// view is a household with what is needed to change it.
type view struct {
	*Household
	lists Lists
	src   *source
}

func (m *Home) view(ctx context.Context, by Actor) (*view, error) {
	var lists Lists
	workspace, err := m.Store.Workspace(ctx)
	if err != nil {
		return nil, err
	}
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return nil, err
	}
	if workspace == "" || !lists.Complete() {
		return nil, errNotReady
	}
	// Read before the tasks: a stand-in that ends in between then shows as ended, never as a holder for good.
	standIns, err := m.Store.StandIns(ctx)
	if err != nil {
		return nil, err
	}
	shared, err := m.Store.SharedLists(ctx)
	if err != nil {
		return nil, err
	}
	calendarOf, err := m.Store.CalendarsOf(ctx)
	if err != nil {
		return nil, err
	}
	photos, err := m.Store.Photos(ctx)
	if err != nil {
		return nil, err
	}
	rides, err := m.Store.Rides(ctx)
	if err != nil {
		return nil, err
	}
	src, err := fetch(ctx, by.Caller, workspace, lists, m.Now())
	if err != nil {
		return nil, err
	}
	src.standIns, src.shared, src.calendarOf, src.rides = standIns, shared, calendarOf, rides
	connected, err := m.Store.Mealie(ctx)
	if err != nil {
		return nil, err
	}
	src.mealiePlan = connected != nil && connected.Plan
	members, err := m.membersOf(ctx, src.workspace)
	if err != nil {
		return nil, err
	}
	if src.members = members.In; !slices.Contains(src.members, by.ID) {
		return nil, ErrGone
	}
	if src.homes, err = m.homes(ctx); err != nil {
		return nil, err
	}
	if src.holidays, err = m.holidays(ctx); err != nil {
		return nil, err
	}
	if src.schoolDays, err = m.schoolDays(ctx); err != nil {
		return nil, err
	}
	if src.cartEmptied, err = m.Store.CartEmptied(ctx); err != nil {
		return nil, err
	}
	if src.loose, err = m.Store.Loose(ctx); err != nil {
		return nil, err
	}
	h := src.household(lists, m.Now())
	h.Holidays, h.SchoolDays = src.holidays, src.schoolDays
	h.Lists = src.lists(h, lists, by, m.Now())
	h.addRides(rides)
	photoOf := func(id string) string {
		if hash := photos[id]; hash != "" {
			return "/api/photos/" + id + "?v=" + hash
		}
		return ""
	}
	for i, p := range h.People {
		h.People[i].Photo = photoOf(p.ID)
	}
	h.Picture = photoOf(homePicture)
	if h.Colour, err = m.Store.Colour(ctx); err != nil {
		return nil, err
	}
	if h.Plain, err = m.Store.Plain(ctx); err != nil {
		return nil, err
	}

	if h.CanInvite = !by.Shared && slices.Contains([]string{"owner", "admin"}, src.workspace.Role); by.Shared {
		h.Outside, h.Load = []Outsider{}, nil
	} else if h.Thanks, err = m.Store.ThanksTo(ctx, by.ID, m.Now()); err != nil {
		return nil, err
	}
	if h.WeekCardOff, err = m.Store.WeekCardOff(ctx); err != nil {
		return nil, err
	}
	if connected != nil {
		h.Mealie = &MealieUse{Plan: connected.Plan, List: connected.ListName}
	}
	if by.Helper != "" {
		h.withoutHomes()
	}
	if on, err := m.Store.StarsOn(ctx); err != nil {
		return nil, err
	} else if on {
		h.Stars = src.stars(h, lists, m.Now())
		if h.Stars.Name, err = m.Store.StarsName(ctx); err != nil {
			return nil, err
		}
		if h.Stars.WaitFor, err = m.waitFor(ctx, h); err != nil {
			return nil, err
		}
		since, err := m.Store.RewardsSince(ctx)
		if err != nil {
			return nil, err
		}
		if since > 0 {
			h.Rewards = src.rewards(h, lists, since)
		}
		if by.Helper != "" {
			h.Rewards = h.Rewards.only(by.Helper)
			h.Stars = h.Stars.only(by.Helper)
		}
	}
	for i, p := range h.Outside {
		h.Outside[i].Ready = slices.Contains(members.Reached, p.ID)
	}
	return &view{h, lists, src}, nil
}

// Read gives the household as the person can see it, and on a shared screen only what is for everyone.
func (m *Home) Read(ctx context.Context, by Actor) (*Household, error) {
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	return v.Household, nil
}

func (v *view) chore(id string) *Chore {
	i := slices.IndexFunc(v.Chores, func(c Chore) bool { return c.ID == id })
	if i < 0 {
		return nil
	}
	return &v.Chores[i]
}

func (v *view) task(id string) *opentodo.Task {
	for _, list := range [][]opentodo.Task{v.src.chores, v.src.shopping, v.src.people} {
		if i := slices.IndexFunc(list, func(t opentodo.Task) bool { return t.ID == id }); i >= 0 {
			return &list[i]
		}
	}
	return nil
}

func (h *Household) area(id string) *Area {
	i := slices.IndexFunc(h.Areas, func(a Area) bool { return a.ID == id })
	if i < 0 {
		return nil
	}
	return &h.Areas[i]
}

// holding writes a holder the way OpenTodo keeps it: an assignee with an account, or else a name.
func (h *Household) holding(personID *string) (assigneeID, who string, err error) {
	if personID == nil {
		return "", "", nil
	}
	p := h.person(*personID)
	switch {
	case p == nil:
		return "", "", errMissing
	case p.Account:
		return p.ID, "", nil
	}
	return "", p.Name, nil
}

func orNull(s string) any {
	if s == "" {
		return nil
	}
	return s
}

func (v *view) held(assigneeID, who string) map[string]any {
	return map[string]any{"assignee_id": orNull(assigneeID), "fields": map[string]any{v.lists.Who: orNull(who)}}
}

func (v *view) names(ids []string) string {
	names := []string{}
	for _, id := range ids {
		if p := v.person(id); p != nil {
			names = append(names, p.Name)
		}
	}
	return strings.Join(names, ", ")
}

// checkName refuses what would make a list of names unreadable.
func checkName(name string) (string, error) {
	name = strings.Join(strings.Fields(name), " ")
	if name == "" {
		return "", errEmpty
	}
	if strings.ContainsAny(name, ",→") || name == Someone {
		return "", errName
	}
	return name, nil
}

// gone turns "not found" from OpenTodo into the household's own words.
func gone(err error) error {
	if opentodo.IsStatus(err, 404) {
		return errMissing
	}
	return err
}
