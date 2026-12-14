package household

import (
	"context"
	"errors"
	"fmt"
	"slices"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// Who is in the home is kept in our own store and not in OpenTodo, where whoever was removed could add themselves again.

func without(ids []string, id string) []string {
	return slices.DeleteFunc(slices.Clone(ids), func(other string) bool { return other == id })
}

func with(ids []string, more ...string) []string {
	for _, id := range more {
		if !slices.Contains(ids, id) {
			ids = append(ids, id)
		}
	}
	return ids
}

// changeMembers reads who is in the home, changes it and writes it when it is not the same. A home from before anyone could
// choose has all members of this moment. Whoever left the workspace is out, also when they come back.
func (m *Home) changeMembers(ctx context.Context, w opentodo.Workspace, change func(*store.Members)) error {
	m.members.Lock()
	defer m.members.Unlock()
	saved, err := m.Store.Members(ctx)
	if err != nil {
		return err
	}
	ids := []string{}
	for _, member := range humans(w) {
		ids = append(ids, member.UserID)
	}
	now := store.Members{In: ids}
	if saved != nil {
		now = store.Members{In: slices.Clone(saved.In), Reached: slices.Clone(saved.Reached)}
	}
	change(&now)
	if slices.Contains(ids, w.OwnerID) {
		now.In = with(now.In, w.OwnerID)
	}
	left := func(id string) bool { return !slices.Contains(ids, id) }
	now.In, now.Reached = slices.DeleteFunc(now.In, left), slices.DeleteFunc(now.Reached, left)
	if saved != nil && slices.Equal(saved.In, now.In) && slices.Equal(saved.Reached, now.Reached) {
		return nil
	}
	return m.Store.SetMembers(ctx, now)
}

func (m *Home) membersOf(ctx context.Context, w opentodo.Workspace) (store.Members, error) {
	if err := m.changeMembers(ctx, w, func(*store.Members) {}); err != nil {
		return store.Members{}, err
	}
	saved, err := m.Store.Members(ctx)
	if err != nil || saved == nil {
		return store.Members{}, err
	}
	return *saved, nil
}

// IsIn says whether a member of the workspace is in the home.
func (m *Home) IsIn(ctx context.Context, w opentodo.Workspace, id string) (bool, error) {
	members, err := m.membersOf(ctx, w)
	return slices.Contains(members.In, id), err
}

// Choose says who is in a new home, or everyone when ids is nil.
func (m *Home) Choose(ctx context.Context, w opentodo.Workspace, ids []string) error {
	return m.changeMembers(ctx, w, func(now *store.Members) {
		if *now = (store.Members{In: ids}); ids == nil {
			for _, member := range humans(w) {
				now.In = append(now.In, member.UserID)
			}
		}
	})
}

// Others are the people of a workspace besides its owner.
func Others(w opentodo.Workspace) []opentodo.Member {
	return slices.DeleteFunc(humans(w), func(m opentodo.Member) bool { return m.UserID == w.OwnerID })
}

// reach lets people edit the home's lists. c must be a password session of someone who may share them.
func (m *Home) reach(ctx context.Context, c *opentodo.Caller, w opentodo.Workspace, ids []string) error {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	for _, project := range []string{lists.Chores, lists.People, lists.Shopping, lists.Meals} {
		if project == "" {
			continue
		}
		have, err := c.ProjectMembers(ctx, project)
		if err != nil {
			return err
		}
		for _, id := range ids {
			if slices.Contains(have, id) {
				continue
			}
			if err := c.Share(ctx, project, id); err != nil && !opentodo.IsStatus(err, 409) {
				return err
			}
		}
	}
	return m.changeMembers(ctx, w, func(now *store.Members) { now.Reached = with(now.Reached, ids...) })
}

// forgetReached is for when there is a new list, which nobody has yet.
func (m *Home) forgetReached(ctx context.Context) error {
	m.members.Lock()
	defer m.members.Unlock()
	saved, err := m.Store.Members(ctx)
	if err != nil || saved == nil {
		return err
	}
	return m.Store.SetMembers(ctx, store.Members{In: saved.In})
}

// Admission is who comes into the home. With As, one person takes the place of that someone without an account.
type Admission struct {
	People []string `json:"people"`
	As     string   `json:"as"`
}

// Admit brings members of the workspace into the home. session is a password session of its owner, or nil: then it works
// only for those who have the lists already. It can be repeated when it stopped halfway.
func (m *Home) Admit(ctx context.Context, by Actor, session *opentodo.Caller, in Admission) error {
	defer m.locks.lock(peopleLock)()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return err
	}
	if by.Shared {
		return errNotYours
	}
	var before *Person
	if in.As != "" {
		if before = v.person(in.As); before == nil || before.Account || len(in.People) != 1 {
			return errMissing
		}
	}
	var coming []Outsider
	ready := true
	for _, id := range in.People {
		i := slices.IndexFunc(v.Outside, func(o Outsider) bool { return o.ID == id })
		if i < 0 {
			if v.person(id) != nil && before == nil {
				continue // asked twice
			}
			return errMissing
		}
		o := v.Outside[i]
		if there := v.named(o.Name); there != nil && there != before || slices.ContainsFunc(coming, func(c Outsider) bool { return same(c.Name, o.Name) }) {
			return errNameTaken
		}
		coming, ready = append(coming, o), ready && o.Ready
	}
	if !ready {
		switch {
		case by.ID != v.OwnerID:
			return errNotYours
		case session == nil:
			return errPassword
		}
		if err := m.reach(ctx, session, v.src.workspace, in.People); err != nil {
			return withSession(errNotAdded, err)
		}
	}
	if before != nil {
		if err := m.become(ctx, by, v, before, coming[0].Person); err != nil {
			return err
		}
	}
	return m.changeMembers(ctx, v.src.workspace, func(now *store.Members) { now.In = with(now.In, in.People...) })
}

// become writes everything of someone without an account as the account's. Their entry comes last: until then they are
// still there, and it can be done again.
func (m *Home) become(ctx context.Context, by Actor, v *view, from *Person, to Person) error {
	if err := m.rename(ctx, by, v, from.Name, to.Name); err != nil {
		return err
	}
	for _, c := range v.Chores {
		if !is(c.HolderID, &from.ID) || c.StandIn != nil {
			continue // a stand-in's chore goes back to the name, which is the account's now
		}
		if _, err := by.Caller.PatchTask(ctx, c.ID, v.held(to.ID, "")); err != nil && !opentodo.IsStatus(err, 404) {
			return err
		}
	}
	for _, t := range v.src.meals {
		if t.DeletedAt != nil || !same(text(t, v.lists.Cook), from.Name) {
			continue
		}
		change := map[string]any{"assignee_id": to.ID, "fields": map[string]any{v.lists.Cook: nil}}
		if _, err := by.Caller.PatchTask(ctx, t.ID, change); err != nil && !opentodo.IsStatus(err, 404) {
			return err
		}
	}
	if err := m.Store.PassCalendars(ctx, from.ID, to.ID); err != nil {
		return err
	}
	if photo, err := m.Store.Photo(ctx, from.ID); err != nil {
		return err
	} else if photo != nil {
		if err := errors.Join(m.Store.SetPhoto(ctx, to.ID, photo), m.Store.SetPhoto(ctx, from.ID, nil)); err != nil {
			return err
		}
	}
	if to.entry != "" { // from when the account was in the home before
		if err := by.Caller.DeleteTask(ctx, to.entry); err != nil && !opentodo.IsStatus(err, 404) {
			return err
		}
	}
	_, err := by.Caller.PatchTask(ctx, from.entry, map[string]any{"title": to.Name, "assignee_id": to.ID})
	return gone(err)
}

// Invite makes a link to the workspace. session is a password session of the person.
func (m *Home) Invite(ctx context.Context, by Actor, session *opentodo.Caller) (link string, err error) {
	v, err := m.allowed(ctx, by, mayPeople)
	switch {
	case err != nil:
		return "", err
	case !v.CanInvite:
		return "", errNotYours
	case session == nil:
		return "", errPassword
	}
	if link, err = session.Invite(ctx, v.ID); err != nil {
		return "", withSession(errNotAdded, err)
	}
	return link, nil
}

// withSession keeps what OpenTodo said to a password session from being taken for an answer to the person's token.
func withSession(refusal *Refusal, err error) error {
	if errors.Is(err, opentodo.ErrUnreachable) {
		return err
	}
	return fmt.Errorf("%w: %s", refusal, err.Error())
}
