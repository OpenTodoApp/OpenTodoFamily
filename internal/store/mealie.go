package store

import (
	"context"
	"encoding/json"
	"errors"
)

// Mealie is the home's connection to a Mealie, and what it uses it for. The key is sealed; nothing else of Mealie is
// kept here.
type Mealie struct {
	Address string
	Key     string
	// Plan says that the meal plan comes from Mealie.
	Plan bool
	// ListID is the Mealie list that ingredients go to, or empty for the home's own Shopping.
	ListID   string
	ListName string
}

const mealieSetting = "mealie"

type sealedMealie struct {
	Address  string `json:"address"`
	Key      []byte `json:"key"`
	Plan     bool   `json:"plan,omitempty"`
	ListID   string `json:"listId,omitempty"`
	ListName string `json:"listName,omitempty"`
}

// Mealie gives the home's connection to Mealie, or nil when there is none.
func (s *Store) Mealie(ctx context.Context) (*Mealie, error) {
	text, err := s.setting(ctx, mealieSetting)
	if errors.Is(err, ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var sealed sealedMealie
	if err := json.Unmarshal(text, &sealed); err != nil {
		return nil, err
	}
	key, err := s.key.open(sealed.Key, mealieSetting)
	if err != nil {
		return nil, err
	}
	return &Mealie{sealed.Address, key, sealed.Plan, sealed.ListID, sealed.ListName}, nil
}

// SetMealie remembers the connection to Mealie, or forgets it when m is nil.
func (s *Store) SetMealie(ctx context.Context, m *Mealie) error {
	if m == nil {
		_, err := s.db.ExecContext(ctx, "DELETE FROM settings WHERE name = ?", mealieSetting)
		return err
	}
	text, err := json.Marshal(sealedMealie{m.Address, s.key.seal(m.Key, mealieSetting), m.Plan, m.ListID, m.ListName})
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", mealieSetting, text)
	return err
}
