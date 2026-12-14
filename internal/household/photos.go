package household

import (
	"bytes"
	"context"
	"encoding/base64"
	"image/jpeg"
	"slices"
	"strings"
)

// These are more than the app sends.
const (
	maxPhoto   = 40 << 10
	maxPicture = 320 << 10
)

var errPhoto = &Refusal{"photo", "That picture cannot be used."}

// photoIn reads a photo as the app sends it, a JPEG in a data address: a small square one of a person, a larger one of any
// shape of the home.
func photoIn(id, address string) ([]byte, error) {
	limit, side := maxPhoto, 512
	if id == homePicture {
		limit, side = maxPicture, 2000
	}
	text, ok := strings.CutPrefix(address, "data:image/jpeg;base64,")
	if !ok {
		return nil, errPhoto
	}
	photo, err := base64.StdEncoding.DecodeString(text)
	if err != nil || len(photo) > limit {
		return nil, errPhoto
	}
	size, err := jpeg.DecodeConfig(bytes.NewReader(photo))
	if err != nil || max(size.Width, size.Height) > side || id != homePicture && size.Width != size.Height {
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
		if photo, err = photoIn(id, *address); err != nil {
			return nil, err
		}
	}
	before, err := m.Store.Photo(ctx, id)
	if err != nil {
		return nil, err
	}
	return func(ctx context.Context) error { return m.Store.SetPhoto(ctx, id, before) }, m.Store.SetPhoto(ctx, id, photo)
}

// Photo gives the photo of someone of the home, or of the home itself, or nil.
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
