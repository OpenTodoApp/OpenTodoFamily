package household

import (
	"context"
	"slices"
)

// homePicture stands in the store where a person's id would: the picture of the home itself.
const homePicture = "home"

// colours are those the app can show. The first is what a home has that did not choose.
var colours = []string{"green", "lagoon", "sky", "indigo", "lavender", "rose", "brick", "clay", "honey", "graphite"}

// LookInput changes how the app looks for everyone. What is nil stays as it is.
type LookInput struct {
	Colour *string
	// Picture is a data address, or empty for none.
	Picture *string
	// Plain is for nothing behind the titles, neither the home's own picture nor the drawn one.
	Plain *bool
}

// SetLook changes the colour or the picture of the home, or whether one is behind the titles.
func (m *Home) SetLook(ctx context.Context, by Actor, in LookInput) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	if _, err := m.allowed(ctx, by, mayPeople); err != nil {
		return nil, err
	}
	if by.Shared {
		return nil, errNotYours
	}
	if in.Colour != nil && !slices.Contains(colours, *in.Colour) {
		return nil, errMissing
	}
	before, err := m.Store.Colour(ctx)
	if err != nil {
		return nil, err
	}
	wasPlain, err := m.Store.Plain(ctx)
	if err != nil {
		return nil, err
	}
	putBack, err := m.setPhoto(ctx, homePicture, in.Picture)
	if err != nil {
		return nil, err
	}
	if in.Colour != nil {
		if err := m.Store.SetColour(ctx, *in.Colour); err != nil {
			return nil, err
		}
	}
	if in.Plain != nil {
		if err := m.Store.SetPlain(ctx, *in.Plain); err != nil {
			return nil, err
		}
	}
	return func(ctx context.Context, by Actor) error {
		if in.Plain != nil {
			if err := m.Store.SetPlain(ctx, wasPlain); err != nil {
				return err
			}
		}
		if in.Colour != nil {
			if err := m.Store.SetColour(ctx, before); err != nil {
				return err
			}
		}
		return putBack(ctx)
	}, nil
}
