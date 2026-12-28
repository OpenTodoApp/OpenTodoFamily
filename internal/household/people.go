package household

import (
	"context"
	"errors"
	"slices"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// PersonInput is how a person is shown. The name of someone with an account is the one in OpenTodo.
type PersonInput struct {
	Name string `json:"name"`
	Icon string `json:"icon"`
	Hue  string `json:"hue"`
	// Photo is a data address, empty for none, and nil when it stays as it is.
	Photo *string `json:"photo"`
}

const peopleLock = "people"

func (v *view) personProperties(in PersonInput) (map[string]any, error) {
	if in.Icon != "" && strings.ContainsFunc(in.Icon, func(r rune) bool { return r < 'a' || r > 'z' }) || utf8.RuneCountInString(in.Icon) > 20 {
		return nil, errMissing
	}
	if in.Hue != "" && !slices.Contains(hues, in.Hue) {
		return nil, errMissing
	}
	if in.Photo != nil && *in.Photo != "" { // before anything is written
		if _, err := photoIn("", *in.Photo); err != nil {
			return nil, err
		}
	}
	return map[string]any{"title": in.Name, "fields": map[string]any{v.lists.Drawing: orNull(in.Icon), v.lists.Colour: orNull(in.Hue)}}, nil
}

// AddPerson adds someone without an OpenTodo account.
func (m *Home) AddPerson(ctx context.Context, by Actor, key string, in PersonInput) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	if in.Name, err = checkName(in.Name); err != nil {
		return nil, err
	}
	if v.named(in.Name) != nil {
		return nil, errNameTaken // names tell people apart in OpenTodo
	}
	p, err := v.personProperties(in)
	if err != nil {
		return nil, err
	}
	p["project_id"] = v.lists.People
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
	if err != nil {
		return nil, gone(err)
	}
	if _, err := m.setPhoto(ctx, made.ID, in.Photo); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		return errors.Join(gone(by.Caller.DeleteTask(ctx, made.ID)), m.Store.SetPhoto(ctx, made.ID, nil))
	}, nil
}

// ChangePerson changes how a person is shown, and their name when they have no account.
func (m *Home) ChangePerson(ctx context.Context, by Actor, id string, in PersonInput) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	p := v.person(id)
	if p == nil {
		return nil, errMissing
	}
	if by.Shared || p.ID != by.ID && (p.Account || !v.may(by, mayPeople)) {
		return nil, errNotYours
	}
	was := PersonInput{Name: p.Name, Icon: p.Icon, Hue: p.Hue}
	if p.Account {
		in.Name = p.Name
	} else if in.Name, err = checkName(in.Name); err != nil {
		return nil, err
	}
	if other := v.named(in.Name); other != nil && other.ID != id {
		return nil, errNameTaken
	}
	change, err := v.personProperties(in)
	if err != nil {
		return nil, err
	}
	if p.entry == "" {
		change["project_id"], change["assignee_id"] = v.lists.People, p.ID
		if _, err := by.Caller.CreateTask(ctx, change); err != nil {
			return nil, gone(err)
		}
	} else if _, err := by.Caller.PatchTask(ctx, p.entry, change); err != nil {
		return nil, gone(err)
	}
	if err := m.rename(ctx, by, v, p.Name, in.Name); err != nil {
		return nil, err
	}
	putBack, err := m.setPhoto(ctx, id, in.Photo)
	if err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		if _, err := m.ChangePerson(ctx, by, id, was); err != nil {
			return err
		}
		return putBack(ctx)
	}, nil
}

// rename changes a name where it is written: on open chores (and finished ones, with stars on), on meals to come, on birthdays, on
// appointments, on rewards, on areas and in the stand-ins.
func (m *Home) rename(ctx context.Context, by Actor, v *view, from, to string) error {
	if from == to {
		return nil
	}
	var errs []error
	for _, in := range v.src.standIns {
		if same(in.Who, from) {
			in.Who = to
			errs = append(errs, m.Store.SetStandIn(ctx, in))
		}
	}
	for _, t := range v.src.chores {
		fields := map[string]string{v.lists.Who: ", ", v.lists.Turns: ", ", v.lists.Asked: Arrow}
		if t.DeletedAt != nil || t.CompletedAt != nil && v.Stars == nil {
			continue // what is finished keeps the name of then
		}
		if t.CompletedAt != nil {
			fields = map[string]string{v.lists.Who: ", "} // with stars on, who did it keeps their stars
		}
		change := map[string]any{}
		for field, separator := range fields {
			names := strings.Split(text(t, field), strings.TrimSpace(separator))
			for i, name := range names {
				if names[i] = strings.TrimSpace(name); same(name, from) {
					names[i] = to
					change[field] = strings.Join(names, separator)
				}
			}
			if _, changed := change[field]; changed {
				change[field] = strings.Join(names, separator)
			}
		}
		if len(change) > 0 {
			_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"fields": change})
			errs = append(errs, gone(err))
		}
	}
	for _, t := range v.src.meals {
		if t.DeletedAt == nil && t.CompletedAt == nil && same(text(t, v.lists.Cook), from) {
			_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"fields": map[string]any{v.lists.Cook: to}})
			errs = append(errs, gone(err))
		}
	}
	for _, t := range v.src.people {
		if t.DeletedAt == nil && t.CompletedAt == nil && isDate(t, v.lists) && same(text(t, v.lists.BirthdayOf), from) {
			_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"title": v.birthday(to), "fields": map[string]any{v.lists.BirthdayOf: to}})
			errs = append(errs, gone(err))
		}
		if t.DeletedAt == nil && isReward(t, v.lists) && same(text(t, v.lists.Claims), from) {
			_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"fields": map[string]any{v.lists.Claims: to}})
			errs = append(errs, gone(err))
		}
		if whose := text(t, v.lists.For); t.DeletedAt == nil && isAppointment(t, v.lists) && whose != "" {
			names := strings.Split(whose, ",")
			for i, name := range names {
				if names[i] = strings.TrimSpace(name); same(name, from) {
					names[i] = to
				}
			}
			if now := strings.Join(names, ", "); now != whose {
				_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"fields": map[string]any{v.lists.For: now}})
				errs = append(errs, gone(err))
			}
		}
	}
	return errors.Join(errs...)
}

// RemovePerson takes someone out of the home. Their chores become anyone's. An account stays what it is in OpenTodo, with
// its lists: only the way in here is closed.
func (m *Home) RemovePerson(ctx context.Context, by Actor, id string) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	p := v.person(id)
	if p == nil {
		return nil, errMissing
	}
	if by.Shared || p.ID == by.ID || p.ID == v.OwnerID {
		return nil, errNotYours
	}
	if p.Account {
		if err := m.changeMembers(ctx, v.src.workspace, func(now *store.Members) { now.In = without(now.In, id) }); err != nil {
			return nil, err
		}
		none := ""
		putBack, err := m.setPhoto(ctx, id, &none)
		if err != nil {
			return nil, err
		}
		gone, err := m.Store.EndPerson(ctx, id)
		if gone != nil && m.Left != nil {
			m.Left(ctx, *gone)
		}
		return func(ctx context.Context, by Actor) error {
			if err := m.Admit(ctx, by, nil, Admission{People: []string{id}}); err != nil {
				return err
			}
			return putBack(ctx)
		}, err
	}
	if err := by.Caller.DeleteTask(ctx, p.entry); err != nil {
		return nil, gone(err)
	}
	// The name stays on their chores and stands for nobody, so Undo has only the entry to bring back.
	entry, none := p.entry, ""
	putBack, err := m.setPhoto(ctx, id, &none)
	if err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		if _, err := by.Caller.PatchTask(ctx, entry, map[string]any{"deleted_at": nil}); err != nil {
			return gone(err)
		}
		return putBack(ctx)
	}, nil
}

// ErrNotHelped says that a person cannot have a helper's link: they are not here, or have an account.
var ErrNotHelped = &Refusal{"no_link", "A link is for someone of the home without an account."}

// MayHelp says whether a link may be made for a person, or stopped, by whoever asks.
func (m *Home) MayHelp(ctx context.Context, by Actor, id string) error {
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return err
	}
	if p := v.person(id); p == nil || p.Account {
		return ErrNotHelped
	}
	return nil
}

// OrderPeople sets the order of people on the shared screen. ids must be all of them.
func (m *Home) OrderPeople(ctx context.Context, by Actor, ids []string) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	was := make([]string, 0, len(v.People))
	for _, p := range v.People {
		was = append(was, p.ID)
	}
	if !slices.Equal(slices.Sorted(slices.Values(was)), slices.Sorted(slices.Values(ids))) {
		return nil, errTaken // someone was added or removed meanwhile
	}
	if err := m.field(ctx, by, v, &v.lists.Place, v.lists.People, say(v.lists.Lang).place); err != nil {
		return nil, err
	}
	placed := slices.ContainsFunc(v.People, func(p Person) bool { return p.Place > 0 })
	before := map[string]int{}
	for i, id := range ids {
		p := v.person(id)
		before[id] = p.Place
		if p.Place == i+1 {
			continue
		}
		change := map[string]any{"fields": map[string]any{v.lists.Place: strconv.Itoa(i + 1)}}
		if p.entry == "" {
			change["project_id"], change["assignee_id"], change["title"] = v.lists.People, p.ID, p.Name
			made, err := by.Caller.CreateTask(ctx, change)
			if err != nil {
				return nil, gone(err)
			}
			p.entry = made.ID
		} else if _, err := by.Caller.PatchTask(ctx, p.entry, change); err != nil {
			return nil, gone(err)
		}
	}
	return func(ctx context.Context, by Actor) error {
		if placed {
			_, err := m.OrderPeople(ctx, by, slices.SortedFunc(slices.Values(was), func(a, b string) int { return before[a] - before[b] }))
			return err
		}
		return m.unplace(ctx, by)
	}, nil
}

// unplace forgets the order of people, so the shared screen goes back to its own.
func (m *Home) unplace(ctx context.Context, by Actor) error {
	defer m.locks.lock(peopleLock)()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return err
	}
	for _, p := range v.People {
		if p.Place > 0 && p.entry != "" {
			if _, err := by.Caller.PatchTask(ctx, p.entry, map[string]any{"fields": map[string]any{v.lists.Place: nil}}); err != nil {
				return gone(err)
			}
		}
	}
	return nil
}
