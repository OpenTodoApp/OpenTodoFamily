package opentodo

import (
	"context"
	"net/http"
)

// Empty says whether the OpenTodo server has no account yet, and whether its first one needs a setup token.
func (c *Client) Empty(ctx context.Context) (empty, needsToken bool, err error) {
	var got struct{ SetupRequired, SetupTokenRequired bool }
	if _, err := (&Caller{client: c}).do(ctx, http.MethodGet, "/auth/status", nil, nil, &got); err != nil {
		return false, false, err
	}
	return got.SetupRequired, got.SetupTokenRequired, nil
}

// Register makes the first account of an empty OpenTodo server, its owner, with the server's setup token.
func (c *Client) Register(ctx context.Context, name, email, password, setupToken string) error {
	_, err := (&Caller{client: c}).do(ctx, http.MethodPost, "/auth/register", nil,
		map[string]string{"name": name, "email": email, "password": password, "setupToken": setupToken}, nil)
	return err
}

// CreateWorkspace makes a workspace owned by the caller. It needs a password session.
func (c *Caller) CreateWorkspace(ctx context.Context, name string) (*Workspace, error) {
	return send[Workspace](ctx, c, http.MethodPost, "/workspaces", map[string]string{"name": name})
}
