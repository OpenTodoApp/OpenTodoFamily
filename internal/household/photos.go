package household

import (
	"bytes"
	"context"
	"encoding/base64"
	"image/jpeg"
	"slices"
	"strings"
)

// maxPhoto is far more than the app sends.
const maxPhoto = 40 << 10

var errPhoto = &Refusal{"photo", "That picture cannot be used."}

// photoIn reads a photo as the app sends it: a small square JPEG in a data address.
func photoIn(address string) ([]byte, error) {
	text, ok := strings.CutPrefix(address, "data:image/jpeg;base64,")
	if !ok {
		return nil, errPhoto
	}
	photo, err := base64.StdEncoding.DecodeString(text)
	if err != nil || len(photo) > maxPhoto {
		return nil, errPhoto
	}
	size, err := jpeg.DecodeConfig(bytes.NewReader(photo))
	if err != nil || size.Width != size.Height || size.Width > 512 {
		return nil, errPhoto
	}
	return photo, nil
}

// setPhoto changes a photo when there is something to change, and says how to put back the one before.
func (m *Home) setPhoto(ctx context.Context, id string, address *string) (putBack func(context.Context) error, err error) {
	if address == nil {
		return func(context.Context) error { return nil }, nil
	}
	var photo []byte
	if *address != "" {
		if photo, err = photoIn(*address); err != nil {
			return nil, err
		}
	}
	before, err := m.Store.Photo(ctx, id)
	if err != nil {
		return nil, err
	}
	return func(ctx context.Context) error { return m.Store.SetPhoto(ctx, id, before) }, m.Store.SetPhoto(ctx, id, photo)
}

// Photo gives the photo of someone of the home, or nil.
func (m *Home) Photo(ctx context.Context, by Actor, id string) ([]byte, error) {
	members, err := m.Store.Members(ctx)
	if err != nil {
		return nil, err
	}
	if members != nil && !slices.Contains(members.In, by.ID) {
		return nil, ErrGone
	}
	return m.Store.Photo(ctx, id)
}
