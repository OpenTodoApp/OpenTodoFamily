package household

import (
	"cmp"
	"context"
	"errors"
	"slices"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Role is a name the family chose, and what its people may change. Whoever has no role may change everything.
type Role struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	People   bool   `json:"people"` // and roles
	Chores   bool   `json:"chores"` // and areas
	position float64
}

// noRole stands for a role that is gone. It allows nothing: deleting a role must not open what it closed.
const noRole = "gone"

type permission func(Role) bool

func mayPeople(r Role) bool { return r.People }
func mayChores(r Role) bool { return r.Chores }

func (s *source) roles(l Lists) []Role {
	roles := []Role{}
	for _, t := range s.people {
		name := strings.TrimSpace(t.Title)
		if l.Roles == "" || t.SectionID != l.Roles || t.DeletedAt != nil || t.CompletedAt != nil || t.ParentID != "" || name == "" {
			continue
		}
		r := Role{ID: t.ID, Name: name, position: t.Position}
		for word := range strings.SplitSeq(text(t, l.May), ",") {
			for _, w := range languages {
				r.People = r.People || same(word, w.mayPeople)
				r.Chores = r.Chores || same(word, w.mayChores)
			}
		}
		roles = append(roles, r)
	}
	slices.SortStableFunc(roles, func(a, b Role) int { return cmp.Compare(a.position, b.position) })
	return roles
}

func hasSection(all []opentodo.Section, id string) bool {
	return slices.ContainsFunc(all, func(s opentodo.Section) bool { return s.ID == id && s.DeletedAt == nil })
}

func roleNamed(roles []Role, name string) string {
	if name == "" {
		return ""
	}
	for _, r := range roles {
		if same(r.Name, name) {
			return r.ID
		}
	}
	return noRole
}

func (h *Household) role(id string) *Role {
	i := slices.IndexFunc(h.Roles, func(r Role) bool { return r.ID == id })
	if i < 0 {
		return nil
	}
	return &h.Roles[i]
}

// may says whether someone's role allows a change. A shared screen may do what everyone may: nobody knows who stands
// there.
func (h *Household) may(by Actor, what permission) bool {
	allowed := func(p Person) bool {
		r := h.role(p.RoleID)
		return p.ID == h.OwnerID || p.RoleID == "" || r != nil && what(*r)
	}
	if by.Shared {
		return !slices.ContainsFunc(h.People, func(p Person) bool { return !allowed(p) })
	}
	p := h.person(by.ID)
	return p != nil && allowed(*p)
}

// allowed reads the household for a change that needs a permission.
func (m *Home) allowed(ctx context.Context, by Actor, what permission) (*view, error) {
	v, err := m.view(ctx, by.Caller)
	if err == nil && !v.may(by, what) {
		return nil, errNotYours
	}
	return v, err
}

func (v *view) roleProperties(r Role) map[string]any {
	w, may := say(v.lists.Lang), []string{}
	if r.People {
		may = append(may, w.mayPeople)
	}
	if r.Chores {
		may = append(may, w.mayChores)
	}
	return map[string]any{"title": r.Name, "fields": map[string]any{v.lists.May: orNull(strings.Join(may, ", "))}}
}

// roleName checks a name for the role id, which is empty for a new one.
func (v *view) roleName(id, name string) (string, error) {
	name, err := checkName(name)
	if err != nil {
		return "", err
	}
	if slices.ContainsFunc(v.Roles, func(r Role) bool { return r.ID != id && same(r.Name, name) }) {
		return "", errNameTaken
	}
	return name, nil
}

// writeRole puts a role's name on a person.
func (v *view) writeRole(ctx context.Context, by Actor, p *Person, name string) error {
	change := map[string]any{"fields": map[string]any{v.lists.Role: orNull(name)}}
	if p.entry != "" {
		_, err := by.Caller.PatchTask(ctx, p.entry, change)
		return gone(err)
	}
	change["project_id"], change["title"], change["assignee_id"] = v.lists.People, p.Name, p.ID
	_, err := by.Caller.CreateTask(ctx, change)
	return gone(err)
}

// AddRole makes a role, and gives it to personID when that is not empty.
func (m *Home) AddRole(ctx context.Context, by Actor, key string, r Role, personID string) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	if by.Shared {
		return nil, errNotYours
	}
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	if slices.Contains(v.Missing, "roles") {
		return nil, errNotReady
	}
	p := v.person(personID)
	if personID != "" && p == nil {
		return nil, errMissing
	}
	if r.Name, err = v.roleName("", r.Name); err != nil {
		return nil, err
	}
	change := v.roleProperties(r)
	change["project_id"], change["section_id"] = v.lists.People, v.lists.Roles
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), change)
	if err != nil {
		return nil, gone(err)
	}
	before := ""
	if p != nil {
		before = p.RoleID
		if err := v.writeRole(ctx, by, p, r.Name); err != nil {
			return nil, err
		}
	}
	return func(ctx context.Context, by Actor) error {
		if p != nil {
			if _, err := m.GiveRole(ctx, by, personID, before); err != nil {
				return err
			}
		}
		_, err := m.RemoveRole(ctx, by, made.ID)
		return err
	}, nil
}

// ChangeRole changes a role's name and permissions.
func (m *Home) ChangeRole(ctx context.Context, by Actor, id string, r Role) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	if by.Shared {
		return nil, errNotYours
	}
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	was := v.role(id)
	if was == nil {
		return nil, errMissing
	}
	if r.Name, err = v.roleName(id, r.Name); err != nil {
		return nil, err
	}
	if _, err := by.Caller.PatchTask(ctx, id, v.roleProperties(r)); err != nil {
		return nil, gone(err)
	}
	if r.Name != was.Name {
		var errs []error
		for i := range v.People {
			if p := &v.People[i]; p.RoleID == id {
				errs = append(errs, v.writeRole(ctx, by, p, r.Name))
			}
		}
		if err := errors.Join(errs...); err != nil {
			return nil, err
		}
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.ChangeRole(ctx, by, id, *was)
		return err
	}, nil
}

// RemoveRole removes a role that nobody has: its people would otherwise be free to change everything.
func (m *Home) RemoveRole(ctx context.Context, by Actor, id string) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	if by.Shared {
		return nil, errNotYours
	}
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	if v.role(id) == nil {
		return nil, errMissing
	}
	if slices.ContainsFunc(v.People, func(p Person) bool { return p.RoleID == id }) {
		return nil, errInUse
	}
	if err := by.Caller.DeleteTask(ctx, id); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, id, map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}

// GiveRole gives a person a role, or none when roleID is empty.
func (m *Home) GiveRole(ctx context.Context, by Actor, personID, roleID string) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	if by.Shared {
		return nil, errNotYours
	}
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	p, name := v.person(personID), ""
	if p == nil {
		return nil, errMissing
	}
	if roleID != "" {
		r := v.role(roleID)
		if r == nil {
			return nil, errMissing
		}
		name = r.Name
	}
	before := p.RoleID
	if err := v.writeRole(ctx, by, p, name); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.GiveRole(ctx, by, personID, before)
		return err
	}, nil
}
