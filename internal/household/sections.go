package household

import (
	"context"
	"errors"
	"slices"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// mealtimes names the list of meals where sections are changed.
const mealtimes = "mealtimes"

// partsOf finds the sections and the things of a list that is seen here. An empty id is Shopping.
func (v *view) partsOf(listID string) (projectID string, sections []Section, things []opentodo.Task, err error) {
	if listID == "" {
		if slices.Contains(v.Missing, "shopping") {
			return "", nil, nil, errMissing
		}
		return v.lists.Shopping, v.Aisles, v.src.shopping, nil
	}
	if listID == mealtimes {
		if slices.Contains(v.Missing, "meals") {
			return "", nil, nil, errNotReady
		}
		return v.lists.Meals, v.Mealtimes, v.src.meals, nil
	}
	l := v.list(listID)
	if l == nil || listID == inbox {
		return "", nil, nil, errMissing
	}
	return l.ID, l.Sections, v.src.others[l.ID], nil
}

// MoveItem puts a thing in a section of its list, or in none. It comes back there next time.
func (m *Home) MoveItem(ctx context.Context, by Actor, id, sectionID string) (Undo, error) {
	return m.onItem(ctx, by, id, func(v *view, t *opentodo.Task) (Undo, error) {
		sections := v.src.sectionsOf(t.ProjectID)
		if sectionID != "" && !slices.ContainsFunc(sections, func(s Section) bool { return s.ID == sectionID }) {
			return nil, errMissing
		}
		was := sectionOf(sections, *t)
		if _, err := by.Caller.PatchTask(ctx, id, map[string]any{"section_id": orNull(sectionID)}); err != nil {
			return nil, gone(err)
		}
		if t.ProjectID != v.lists.Shopping {
			return func(ctx context.Context, by Actor) error {
				_, err := m.MoveItem(ctx, by, id, was)
				return err
			}, nil
		}
		loose := slices.Contains(v.src.loose, id)
		if err := m.setLoose(ctx, v, id, sectionID == ""); err != nil {
			return nil, err
		}
		return func(ctx context.Context, by Actor) error {
			if _, err := m.MoveItem(ctx, by, id, was); err != nil {
				return err
			}
			return m.setLoose(ctx, v, id, loose)
		}, nil
	})
}

// setLoose remembers whether someone wants a thing to buy in no aisle, and forgets those that are gone.
func (m *Home) setLoose(ctx context.Context, v *view, id string, loose bool) error {
	defer m.locks.lock("loose")()
	ids, err := m.Store.Loose(ctx)
	if err != nil {
		return err
	}
	next := slices.DeleteFunc(slices.Clone(ids), func(o string) bool {
		return o == id || !slices.ContainsFunc(v.src.shopping, func(t opentodo.Task) bool { return t.ID == o })
	})
	if loose {
		next = append(next, id)
	}
	if slices.Equal(ids, next) {
		return nil
	}
	return m.Store.SetLoose(ctx, next)
}

// onSections runs change on the sections of a list, one change at a time.
func (m *Home) onSections(ctx context.Context, by Actor, listID string, change func(projectID string, sections []Section, things []opentodo.Task) (Undo, error)) (Undo, error) {
	defer m.locks.lock("sections " + listID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	project, sections, things, err := v.partsOf(listID)
	if err != nil {
		return nil, err
	}
	return change(project, sections, things)
}

// AddSection adds a section at the end of a list.
func (m *Home) AddSection(ctx context.Context, by Actor, key, listID, name string) (Undo, error) {
	name, err := listName(name)
	if err != nil {
		return nil, err
	}
	return m.onSections(ctx, by, listID, func(project string, sections []Section, _ []opentodo.Task) (Undo, error) {
		position := 1.0
		for _, s := range sections {
			if same(s.Name, name) {
				return nil, errNameTaken
			}
			position = max(position, s.position+1)
		}
		made, err := by.Caller.CreateSection(opentodo.WithKey(ctx, key), opentodo.Section{ProjectID: project, Name: name, Position: position})
		if err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.RemoveSection(ctx, by, listID, made.ID)
			return err
		}, nil
	})
}

// RenameSection gives a section another name. A ready-made aisle still gets what belongs there.
func (m *Home) RenameSection(ctx context.Context, by Actor, listID, id, name string) (Undo, error) {
	name, err := listName(name)
	if err != nil {
		return nil, err
	}
	return m.onSections(ctx, by, listID, func(_ string, sections []Section, _ []opentodo.Task) (Undo, error) {
		at := slices.IndexFunc(sections, func(s Section) bool { return s.ID == id })
		if at < 0 {
			return nil, errMissing
		}
		was := sections[at].Name
		for _, s := range sections {
			if s.ID != id && same(s.Name, name) {
				return nil, errNameTaken
			}
		}
		if _, err := by.Caller.PatchSection(ctx, id, map[string]any{"name": name}); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.RenameSection(ctx, by, listID, id, was)
			return err
		}, nil
	})
}

// RemoveSection removes a section. Its things stay on the list, in no section.
func (m *Home) RemoveSection(ctx context.Context, by Actor, listID, id string) (Undo, error) {
	return m.onSections(ctx, by, listID, func(_ string, sections []Section, things []opentodo.Task) (Undo, error) {
		if !slices.ContainsFunc(sections, func(s Section) bool { return s.ID == id }) {
			return nil, errMissing
		}
		if err := by.Caller.DeleteSection(ctx, id); err != nil {
			return nil, gone(err)
		}
		had := slices.DeleteFunc(slices.Clone(things), func(t opentodo.Task) bool { return t.SectionID != id || t.DeletedAt != nil })
		return func(ctx context.Context, by Actor) error {
			return m.restoreSection(ctx, by, listID, id, had)
		}, nil
	})
}

// restoreSection brings a section back with the things it had, except those that someone has moved or removed since.
func (m *Home) restoreSection(ctx context.Context, by Actor, listID, id string, had []opentodo.Task) error {
	_, err := m.onSections(ctx, by, listID, func(_ string, _ []Section, things []opentodo.Task) (Undo, error) {
		if _, err := by.Caller.PatchSection(ctx, id, map[string]any{"deleted_at": nil}); err != nil {
			return nil, gone(err)
		}
		var errs []error
		for _, t := range things {
			if t.SectionID != "" || t.DeletedAt != nil || !slices.ContainsFunc(had, func(h opentodo.Task) bool { return h.ID == t.ID }) {
				continue
			}
			_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"section_id": id})
			errs = append(errs, gone(err))
		}
		return nil, errors.Join(errs...)
	})
	return err
}

// OrderSections puts the sections of a list in this order. ids must be all of them.
func (m *Home) OrderSections(ctx context.Context, by Actor, listID string, ids []string) (Undo, error) {
	return m.onSections(ctx, by, listID, func(_ string, sections []Section, _ []opentodo.Task) (Undo, error) {
		was := make([]string, 0, len(sections))
		for _, s := range sections {
			was = append(was, s.ID)
		}
		if !slices.Equal(slices.Sorted(slices.Values(was)), slices.Sorted(slices.Values(ids))) {
			return nil, errTaken // someone added or removed one
		}
		for i, id := range ids {
			at := slices.Index(was, id)
			if sections[at].position == float64(i+1) {
				continue
			}
			if _, err := by.Caller.PatchSection(ctx, id, map[string]any{"position": i + 1}); err != nil {
				return nil, gone(err)
			}
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.OrderSections(ctx, by, listID, was)
			return err
		}, nil
	})
}
