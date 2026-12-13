package store

import (
	"context"
	"errors"
)

const workspaceSetting = "workspace"

// Workspace returns the id of the connected OpenTodo workspace, or "" before setup.
func (s *Store) Workspace(ctx context.Context) (string, error) {
	id, err := s.setting(ctx, workspaceSetting)
	if errors.Is(err, ErrNotFound) {
		return "", nil
	}
	return string(id), err
}

// SetWorkspace connects the household to a workspace.
func (s *Store) SetWorkspace(ctx context.Context, id string) error {
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", workspaceSetting, []byte(id))
	return err
}
