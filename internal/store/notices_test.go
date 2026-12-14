package store

import (
	"bytes"
	"context"
	"errors"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/push"
)

func TestNotices(t *testing.T) {
	ctx, now, dir := context.Background(), time.Unix(1_800_000_000, 0), t.TempDir()
	s, _, err := Open(ctx, dir, "")
	if err != nil {
		t.Fatal(err)
	}
	signIn := func(id string) int64 {
		secret, _, err := s.Create(ctx, Person{ID: id, Name: id, Token: "otw_x", TokenID: id}, "Phone", now)
		if err != nil {
			t.Fatal(err)
		}
		in, _, err := s.Find(ctx, secret, now)
		if err != nil {
			t.Fatal(err)
		}
		return in.ID
	}
	people := func(at time.Time) (who string) {
		all, err := s.Notices(ctx, at)
		if err != nil {
			t.Fatal(err)
		}
		for _, n := range all {
			who += n.PersonID + " "
		}
		return who
	}
	ari, sam := signIn("ari"), signIn("sam")
	phone := push.Target{Endpoint: "https://web.push.apple.com/planted-address", P256DH: "k", Auth: "a"}
	set := func(id int64, where push.Target) {
		if err := s.SetNotice(ctx, Notice{SignInID: id, Target: where, Lang: "it", Zone: "Europe/Rome", Hour: 8}); err != nil {
			t.Fatal(err)
		}
	}
	set(ari, phone)
	set(ari, phone) // sent again
	if n, err := s.Notice(ctx, ari); err != nil || n.Target != phone || n.PersonID != "ari" || n.Hour != 8 || n.Zone != "Europe/Rome" {
		t.Fatalf("%+v %v", n, err)
	}
	for _, want := range []bool{true, false} {
		if first, err := s.Told(ctx, ari, "2026-12-14"); first != want || err != nil {
			t.Error(first, err)
		}
	}

	set(sam, phone) // on the same browser
	if got := people(now); got != "sam " {
		t.Error("the browser still belongs to", got)
	}
	set(ari, push.Target{Endpoint: "https://web.push.apple.com/other"})
	if got := people(now); got != "ari sam " {
		t.Error(got)
	}
	if err := s.ShareDevice(ctx, ari); err != nil {
		t.Fatal(err)
	}
	if got := people(now); got != "sam " {
		t.Error("a screen for everyone is told what is for one person:", got)
	}
	if got := people(now.Add(Lasts)); got != "" {
		t.Error("told after the sign-in expired:", got)
	}
	if _, err := s.End(ctx, "ari", ari); err != nil {
		t.Fatal(err)
	}
	if got := people(now); got != "sam " {
		t.Error("told after signing out:", got)
	}
	if err := s.EndNotice(ctx, sam); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Notice(ctx, sam); !errors.Is(err, ErrNotFound) {
		t.Error(err)
	}

	set(sam, phone)
	key, err := s.PushKey(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.Close(); err != nil {
		t.Fatal(err)
	}
	file, err := os.ReadFile(filepath.Join(dir, databaseFile))
	if err != nil || bytes.Contains(file, []byte("planted-address")) || bytes.Contains(file, []byte(key)) {
		t.Error("the file can be read", err)
	}
	s, _, err = Open(ctx, dir, "")
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = s.Close() }()
	if again, err := s.PushKey(ctx); again != key || err != nil {
		t.Error("another key after a restart", err)
	}
}
