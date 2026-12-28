package store

import (
	"errors"
	"testing"
	"time"
)

func TestHelperLinks(t *testing.T) {
	s := open(t, t.TempDir())
	signIn(t, s, ari, now)
	week := now.Add(7 * 24 * time.Hour)
	link, err := s.MakeHelper(ctx, Helper{PersonID: "nonna", MakerID: ari.ID, Until: week})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.OpenHelper(ctx, link+"x", "phone", now); !errors.Is(err, ErrNotFound) {
		t.Error("a wrong link opened:", err)
	}
	cookie, err := s.OpenHelper(ctx, link, "Nonna’s phone", now)
	if err != nil {
		t.Fatal(err)
	}
	device, person, err := s.Find(ctx, cookie, now)
	if err != nil || person.ID != ari.ID || device.Helper != "nonna" || !device.Shared || !device.Until.Equal(week) {
		t.Fatalf("%+v %+v %v", device, person, err)
	}
	if list, err := s.Helpers(ctx, now); err != nil || len(list) != 1 || list[0].MakerID != ari.ID {
		t.Error(list, err)
	}

	// It ends by itself, and is cleaned away.
	if _, _, err := s.Find(ctx, cookie, week); !errors.Is(err, ErrNotFound) {
		t.Error("still open after its end:", err)
	}
	if _, err := s.OpenHelper(ctx, link, "phone", week); !errors.Is(err, ErrNotFound) {
		t.Error("opened after its end:", err)
	}
	if _, err := s.EndExpired(ctx, week); err != nil {
		t.Fatal(err)
	}
	if list, _ := s.Helpers(ctx, now); len(list) != 0 {
		t.Error("kept", list)
	}

	// A new link ends the one before and its devices; stopping ends the new one.
	first, _ := s.MakeHelper(ctx, Helper{PersonID: "nonna", MakerID: ari.ID, Until: week})
	cookie, _ = s.OpenHelper(ctx, first, "phone", now)
	second, _ := s.MakeHelper(ctx, Helper{PersonID: "nonna", MakerID: ari.ID, Until: week})
	if _, _, err := s.Find(ctx, cookie, now); !errors.Is(err, ErrNotFound) {
		t.Error("the old link's device is still in:", err)
	}
	if _, err := s.OpenHelper(ctx, first, "phone", now); !errors.Is(err, ErrNotFound) {
		t.Error("the old link opened:", err)
	}
	cookie, _ = s.OpenHelper(ctx, second, "phone", now)
	if gone, err := s.EndHelper(ctx, "nonna"); err != nil || len(gone) != 0 {
		t.Error(gone, err)
	}
	if _, _, err := s.Find(ctx, cookie, now); !errors.Is(err, ErrNotFound) {
		t.Error("in after the stop:", err)
	}

	// It goes with the person it is for, and with its maker.
	for _, end := range []func(){
		func() { _, _ = s.EndPerson(ctx, "nonna") },
		func() { _, _ = s.EndPerson(ctx, ari.ID) },
	} {
		signIn(t, s, ari, now)
		link, _ := s.MakeHelper(ctx, Helper{PersonID: "nonna", MakerID: ari.ID, Until: week})
		cookie, _ := s.OpenHelper(ctx, link, "phone", now)
		end()
		if _, _, err := s.Find(ctx, cookie, now); !errors.Is(err, ErrNotFound) {
			t.Error("still in:", err)
		}
		if _, err := s.OpenHelper(ctx, link, "phone", now); !errors.Is(err, ErrNotFound) {
			t.Error("still opens:", err)
		}
	}

	// A device opened with the link does not show among its maker's.
	secret := signIn(t, s, ari, now)
	link, _ = s.MakeHelper(ctx, Helper{PersonID: "nonna", MakerID: ari.ID, Until: week})
	_, _ = s.OpenHelper(ctx, link, "phone", now)
	mine, _, _ := s.Find(ctx, secret, now)
	if list, _ := s.List(ctx, ari.ID, now); len(list) != 1 || list[0].ID != mine.ID {
		t.Error(list)
	}
}
