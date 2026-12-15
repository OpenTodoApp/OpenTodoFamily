package household

import (
	"context"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// Thank says "thank you" to someone of the home with an account. It is no notification: they see it in Today, once.
// key is the app's own, so that it is said once when it is sent twice.
func (m *Home) Thank(ctx context.Context, by Actor, key, personID string) (Undo, error) {
	if by.Shared {
		return nil, errNotYours
	}
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	p := v.person(personID)
	if p == nil || !p.Account || personID == by.ID {
		return nil, errMissing
	}
	now := m.Now()
	if err := m.Store.Thank(ctx, store.Thanks{ID: key, From: by.ID, To: personID, At: now.UnixMilli()}, now); err != nil {
		return nil, err
	}
	return func(ctx context.Context, _ Actor) error { return m.Store.Unthank(ctx, key) }, nil
}

// SetWeekCard turns the week at a glance on or off for the whole home.
func (m *Home) SetWeekCard(ctx context.Context, by Actor, on bool) (Undo, error) {
	if _, err := m.allowed(ctx, by, mayPeople); err != nil {
		return nil, err
	}
	if by.Shared {
		return nil, errNotYours
	}
	was, err := m.Store.WeekCardOff(ctx)
	if err != nil {
		return nil, err
	}
	if err := m.Store.SetWeekCardOff(ctx, !on); err != nil {
		return nil, err
	}
	return func(ctx context.Context, _ Actor) error { return m.Store.SetWeekCardOff(ctx, was) }, nil
}
