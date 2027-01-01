package household

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// List is a list besides Shopping. OpenTodo keeps it from whoever may not see it: nothing here has to.
type List struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	// By is who made it, and alone can rename, share or remove it.
	By string `json:"by"`
	// With are those who see it too, or null when it was shared in OpenTodo, which does not say with whom.
	With     []string  `json:"with"`
	Everyone bool      `json:"everyone"`
	Sections []Section `json:"sections"`
	Items    []Item    `json:"items"`
	position float64
}

// inbox is the id of the list of what a person put in no project. It is no project in OpenTodo, so that it cannot be
// renamed, shared, divided, removed or added to here.
const inbox = "inbox"

// sealed begins a title that only OpenTodo's own apps can read, on an account with end-to-end encryption.
const sealed = "enc:v"

// Seers is who besides its maker sees a list.
type Seers struct {
	With     []string `json:"with"`
	Everyone bool     `json:"everyone"`
}

func (h *Household) list(id string) *List {
	i := slices.IndexFunc(h.Lists, func(l List) bool { return l.ID == id })
	if i < 0 {
		return nil
	}
	return &h.Lists[i]
}

// accounts are those who can see a list besides its maker.
func (h *Household) accounts(makerID string) []string {
	ids := []string{}
	for _, p := range h.People {
		if p.Account && p.ID != makerID {
			ids = append(ids, p.ID)
		}
	}
	return ids
}

// sees says whether a person sees a list, as far as is known here to by.
func (l *List) sees(id string, by Actor) bool {
	return id == l.By || slices.Contains(l.With, id) || l.With == nil && id == by.ID && !by.Shared
}

// lists are the other projects of the workspace that the person sees. A shared screen gets only those that were made for
// everyone here, as far as OpenTodo does not say otherwise: what is not known is not shown.
func (s *source) lists(h *Household, l Lists, by Actor, now time.Time) []List {
	all := []List{}
	for id, p := range s.projects {
		if id == l.Chores || id == l.People || id == l.Shopping || id == l.Meals {
			continue
		}
		known, written := s.shared[id]
		list := List{ID: id, Name: strings.TrimSpace(p.Name), By: cmp.Or(p.OwnerID, by.ID), Everyone: known.Everyone, Sections: s.sectionsOf(id), Items: []Item{}, position: p.Position}
		others := h.accounts(list.By)
		switch {
		case p.OwnerID == "": // never shared
			list.With, list.Everyone = []string{}, known.Everyone && len(others) == 0
		case written:
			list.With = slices.DeleteFunc(slices.Clone(known.People), func(id string) bool { return !slices.Contains(others, id) })
		}
		if list.By != by.ID && !slices.Contains(list.With, by.ID) {
			list.With = nil // given to this person in OpenTodo
		}
		if by.Shared && !list.Everyone {
			continue
		}
		things := slices.Clone(s.others[id])
		slices.SortStableFunc(things, func(a, b opentodo.Task) int { return cmp.Compare(a.Position, b.Position) })
		for _, t := range things {
			if t.DeletedAt != nil || t.ParentID != "" || t.SeriesID != "" {
				continue
			}
			i := Item{ID: t.ID, Name: t.Title, SectionID: sectionOf(list.Sections, t), PersonID: h.holder(t.AssigneeID, "")}
			if t.CompletedAt != nil {
				i.TickedAt = int64(*t.CompletedAt)
			}
			list.Items = append(list.Items, i)
		}
		all = append(all, list)
	}
	slices.SortFunc(all, func(a, b List) int { return cmp.Or(cmp.Compare(a.position, b.position), cmp.Compare(a.ID, b.ID)) })
	if own := s.ownInbox(by, now); own != nil {
		all = append(all, *own)
	}
	return all
}

// ownInbox is the Inbox as a list, while there is something in it. What was ticked long ago is not sent: it is a whole life
// of tasks for some. A shared screen, a helper's included, never gets it.
func (s *source) ownInbox(by Actor, now time.Time) *List {
	if by.Shared {
		return nil
	}
	list := &List{ID: inbox, Name: "Inbox", By: by.ID, With: []string{}, Sections: []Section{}, Items: []Item{}}
	things := slices.Clone(s.inbox)
	slices.SortStableFunc(things, func(a, b opentodo.Task) int { return cmp.Compare(a.Position, b.Position) })
	for _, t := range things {
		if t.DeletedAt != nil || t.ParentID != "" || t.SeriesID != "" || strings.HasPrefix(t.Title, sealed) ||
			t.CompletedAt != nil && now.Sub(t.CompletedAt.Time()) > recent {
			continue
		}
		i := Item{ID: t.ID, Name: t.Title}
		if t.CompletedAt != nil {
			i.TickedAt = int64(*t.CompletedAt)
		}
		list.Items = append(list.Items, i)
	}
	if len(list.Items) == 0 {
		return nil
	}
	return list
}

func listName(name string) (string, error) {
	name = strings.Join(strings.Fields(name), " ")
	if name == "" {
		return "", errEmpty
	}
	return name, nil
}

func makeList(ctx context.Context, by Actor, v *view, key, name string) (*opentodo.Project, error) {
	// Reusable: what is added a second time comes back instead of being there twice.
	p, err := by.Caller.CreateProject(opentodo.WithKey(ctx, key), opentodo.Project{Name: name, WorkspaceID: v.ID, Reusable: true})
	if opentodo.IsStatus(err, 409) {
		return nil, errTaken
	}
	return p, gone(err)
}

// AddList makes a list that only its maker sees.
func (m *Home) AddList(ctx context.Context, by Actor, key, name string) (Undo, error) {
	name, err := listName(name)
	if err != nil {
		return nil, err
	}
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	made, err := makeList(ctx, by, v, key, name)
	if err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.RemoveList(ctx, by, made.ID)
		return err
	}, nil
}

// onList runs change when the person made the list.
func (m *Home) onList(ctx context.Context, by Actor, id string, change func(l *List) (Undo, error)) (Undo, error) {
	defer m.locks.lock(id)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	l := v.list(id)
	switch {
	case l == nil || id == inbox:
		return nil, errMissing
	case l.By != by.ID || by.Shared:
		return nil, errNotYours
	}
	return change(l)
}

// RenameList gives a list another name.
func (m *Home) RenameList(ctx context.Context, by Actor, id, name string) (Undo, error) {
	name, err := listName(name)
	if err != nil {
		return nil, err
	}
	return m.onList(ctx, by, id, func(l *List) (Undo, error) {
		if err := by.Caller.PatchProject(ctx, id, map[string]any{"name": name}); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.RenameList(ctx, by, id, l.Name)
			return err
		}, nil
	})
}

// RemoveList moves a list to OpenTodo's trash, for everyone who saw it.
func (m *Home) RemoveList(ctx context.Context, by Actor, id string) (Undo, error) {
	return m.onList(ctx, by, id, func(*List) (Undo, error) {
		if err := by.Caller.DeleteProject(ctx, id); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			return gone(by.Caller.PatchProject(ctx, id, map[string]any{"deleted_at": nil}))
		}, nil
	})
}

// AddToList puts things on a list. One that is there already is not added twice, and one that was ticked comes back.
func (m *Home) AddToList(ctx context.Context, by Actor, key, id string, entries []Entry) (Undo, error) {
	if len(entries) == 0 || len(entries) > maxEntries {
		return nil, errEmpty
	}
	defer m.locks.lock(id)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	l := v.list(id)
	if l == nil || id == inbox {
		return nil, errMissing
	}
	var undos []Undo
	for i, e := range entries {
		e.Name = strings.TrimSpace(e.Name)
		if e.Name == "" {
			return nil, errEmpty
		}
		p := map[string]any{"title": e.Name, "project_id": id}
		if v.src.projects[id].Reusable {
			p["reuse"] = true
		}
		got, err := by.Caller.CreateTask(opentodo.WithKey(ctx, fmt.Sprintf("%s-%d", key, i)), p)
		if err != nil {
			return nil, gone(err)
		}
		switch got.Reused {
		case "":
			undos = append(undos, func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, got.ID)) })
		case "reopened":
			back, err := nobodys(ctx, by, got)
			if err != nil {
				return nil, err
			}
			undos = append(undos, back, func(ctx context.Context, by Actor) error {
				_, err := m.TickItem(ctx, by, got.ID, true)
				return err
			})
		}
	}
	return func(ctx context.Context, by Actor) error {
		var errs []error
		for _, undo := range undos {
			errs = append(errs, undo(ctx, by))
		}
		return errors.Join(errs...)
	}, nil
}

// RenameItem gives a thing on a list another name. Shopping is not one of them: a name there says the aisle, too.
func (m *Home) RenameItem(ctx context.Context, by Actor, id, name string) (Undo, error) {
	name, err := listName(name)
	if err != nil {
		return nil, err
	}
	return m.onItem(ctx, by, id, func(v *view, t *opentodo.Task) (Undo, error) {
		l := v.list(cmp.Or(t.ProjectID, inbox))
		if l == nil || !slices.ContainsFunc(l.Items, func(i Item) bool { return i.ID == id }) {
			return nil, errMissing
		}
		if t.Title == name {
			return nothing, nil
		}
		// A list has a thing once: what is added again comes back instead.
		if slices.ContainsFunc(l.Items, func(i Item) bool { return i.ID != id && same(i.Name, name) }) {
			return nil, errNameTaken
		}
		if _, err := by.Caller.PatchTask(ctx, id, map[string]any{"title": name}); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.RenameItem(ctx, by, id, t.Title)
			return err
		}, nil
	})
}

// Sharing says who should see which list. Without a ListID it makes one with that Name first.
type Sharing struct {
	Key    string `json:"id"` // of the change, so that sending it again makes no second list
	ListID string `json:"list"`
	Name   string `json:"name"`
	Seers
}

// ShareList makes exactly these people see a list. session is a password session of its maker, or nil: then it works only
// while there is nobody to give it to or take it from.
//
// When it stops halfway, nobody is left who was not asked for, and the shared screen does not show the list.
func (m *Home) ShareList(ctx context.Context, by Actor, session *opentodo.Caller, in Sharing) error {
	defer m.locks.lock(cmp.Or(in.ListID, in.Key))()
	v, err := m.view(ctx, by)
	if err != nil {
		return err
	}
	if by.Shared {
		return errNotYours
	}
	others := v.accounts(by.ID)
	want := others
	if !in.Everyone {
		want = in.With
		for _, id := range want {
			if !slices.Contains(others, id) {
				return errMissing
			}
		}
	}
	id, private := in.ListID, in.ListID == ""
	if id != "" {
		l := v.list(id)
		switch {
		case l == nil || id == inbox:
			return errMissing
		case l.By != by.ID:
			return errNotYours
		}
		private = v.src.projects[id].OwnerID == ""
	}
	if session == nil && (!private || len(want) > 0) {
		return errPassword
	}
	if id == "" {
		name, err := listName(in.Name)
		if err != nil {
			return err
		}
		made, err := makeList(ctx, by, v, in.Key, name)
		if err != nil {
			return err
		}
		id = made.ID
	}
	var have []string
	if session != nil {
		if have, err = session.ProjectMembers(ctx, id); err != nil {
			return withSession(errNotShared, err)
		}
	}
	stay := slices.DeleteFunc(slices.Clone(want), func(id string) bool { return !slices.Contains(have, id) })
	if err := m.Store.SetSharedList(ctx, id, store.SharedList{People: stay}); err != nil {
		return err
	}
	for _, person := range others {
		if slices.Contains(have, person) && !slices.Contains(want, person) {
			if err := session.Unshare(ctx, id, person); err != nil && !opentodo.IsStatus(err, 404) {
				return withSession(errNotShared, err)
			}
		}
	}
	for i, person := range want {
		if slices.Contains(have, person) {
			continue
		}
		if err := session.Share(ctx, id, person); err != nil && !opentodo.IsStatus(err, 409) {
			// All or nobody: half of them would be a surprise to someone. The last one may have got it after all.
			for _, person := range want[:i+1] {
				if !slices.Contains(have, person) {
					if undone := session.Unshare(ctx, id, person); undone != nil && !opentodo.IsStatus(undone, 404) {
						err = errors.Join(err, undone)
					}
				}
			}
			return withSession(errNotShared, err)
		}
	}
	return m.Store.SetSharedList(ctx, id, store.SharedList{People: want, Everyone: in.Everyone})
}

// RenewLists gives the lists that a person made for everyone to whoever joined since, and learns what was changed in
// OpenTodo: someone who was left out there stays out. c must be the person's password session.
func (m *Home) RenewLists(ctx context.Context, c *opentodo.Caller, makerID string) error {
	by := Actor{ID: makerID, Caller: c}
	v, err := m.view(ctx, by)
	if err != nil {
		return err
	}
	others := v.accounts(makerID)
	for _, l := range v.Lists {
		known, written := v.src.shared[l.ID]
		if l.By != makerID || !written {
			continue
		}
		have, err := c.ProjectMembers(ctx, l.ID)
		if err != nil {
			return err
		}
		leftOut := slices.ContainsFunc(known.People, func(id string) bool { return slices.Contains(others, id) && !slices.Contains(have, id) })
		if known.Everyone && !leftOut {
			err = m.ShareList(ctx, by, c, Sharing{ListID: l.ID, Seers: Seers{Everyone: true}})
		} else {
			with := slices.DeleteFunc(slices.Clone(others), func(id string) bool { return !slices.Contains(have, id) })
			err = m.Store.SetSharedList(ctx, l.ID, store.SharedList{People: with})
		}
		if err != nil {
			return err
		}
	}
	return nil
}
