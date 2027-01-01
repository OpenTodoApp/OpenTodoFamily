package store

import (
	"context"
	"encoding/json"
	"strconv"
)

const (
	cartSetting  = "cart emptied"
	looseSetting = "in no aisle"
)

// CartEmptied is when someone last emptied the cart, in milliseconds, or 0.
func (s *Store) CartEmptied(ctx context.Context) (int64, error) {
	v, err := s.kept(ctx, cartSetting)
	if err != nil || len(v) == 0 {
		return 0, err
	}
	return strconv.ParseInt(string(v), 10, 64)
}

// SetCartEmptied keeps it.
func (s *Store) SetCartEmptied(ctx context.Context, at int64) error {
	return s.keep(ctx, cartSetting, []byte(strconv.FormatInt(at, 10)))
}

// Loose are the things to buy that someone put in no aisle, by id. OpenTodo cannot tell them from those nobody placed.
func (s *Store) Loose(ctx context.Context) (ids []string, err error) {
	v, err := s.kept(ctx, looseSetting)
	if err != nil || len(v) == 0 {
		return nil, err
	}
	err = json.Unmarshal(v, &ids)
	return ids, err
}

// SetLoose keeps them.
func (s *Store) SetLoose(ctx context.Context, ids []string) error {
	v, err := json.Marshal(ids)
	if err != nil {
		return err
	}
	return s.keep(ctx, looseSetting, v)
}
