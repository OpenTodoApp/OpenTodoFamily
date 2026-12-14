package store

import (
	"bytes"
	"context"
	"errors"
	"os"
	"path/filepath"
	"testing"
	"time"
)

var (
	ctx = context.Background()
	now = time.Date(2026, 12, 14, 8, 0, 0, 0, time.UTC)
	ari = Person{ID: "ari", Name: "Ari", Token: "otw_ari-secret", TokenID: "t1"}
	sam = Person{ID: "sam", Name: "Sam", Token: "otw_sam-secret", TokenID: "t2"}
)

func open(t *testing.T, dir string) *Store {
	t.Helper()
	s, _, err := Open(ctx, dir, "")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = s.Close() })
	return s
}

func signIn(t *testing.T, s *Store, p Person, at time.Time) string {
	t.Helper()
	secret, _, err := s.Create(ctx, p, "Phone", at)
	if err != nil {
		t.Fatal(err)
	}
	return secret
}

func TestOpenTwiceKeepsSignIns(t *testing.T) {
	dir := t.TempDir()
	s := open(t, dir)
	secret := signIn(t, s, ari, now)
	_ = s.Close()
	_, p, err := open(t, dir).Find(ctx, secret, now)
	if err != nil || *p != ari {
		t.Fatalf("got %+v, %v", p, err)
	}
}

func TestStolenDatabaseOpensNothing(t *testing.T) {
	dir := t.TempDir()
	s := open(t, dir)
	secret := signIn(t, s, ari, now)
	_ = s.Close()
	files, _ := filepath.Glob(filepath.Join(dir, databaseFile+"*"))
	for _, f := range files {
		content, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		for _, plain := range []string{ari.Token, secret} {
			if bytes.Contains(content, []byte(plain)) {
				t.Errorf("%s holds a secret in plain text", f)
			}
		}
	}
}

func TestMissingOrWrongKeyChangesNothing(t *testing.T) {
	dir := t.TempDir()
	s := open(t, dir)
	signIn(t, s, ari, now)
	_ = s.Close()
	db, key := filepath.Join(dir, databaseFile), filepath.Join(dir, keyFile)
	before, _ := os.ReadFile(db)
	right, _ := os.ReadFile(key)

	_ = os.Remove(key)
	if _, _, err := Open(ctx, dir, ""); err == nil {
		t.Error("started without its key")
	}
	if _, err := os.Stat(key); err == nil {
		t.Error("made a new key for an old database")
	}
	if _, err := CreateKey(key); err != nil {
		t.Fatal(err)
	}
	if _, _, err := Open(ctx, dir, ""); err == nil {
		t.Error("started with another key")
	}
	_ = os.WriteFile(key, []byte("short"), 0o600)
	if _, _, err := Open(ctx, dir, ""); err == nil {
		t.Error("started with a broken key")
	}
	if after, _ := os.ReadFile(db); !bytes.Equal(before, after) {
		t.Error("the database changed")
	}
	_ = os.WriteFile(key, right, 0o600)
	open(t, dir)
}

func TestKeyGivenByPathIsNeverCreated(t *testing.T) {
	if _, _, err := Open(ctx, t.TempDir(), filepath.Join(t.TempDir(), "key")); err == nil {
		t.Fatal("started without the key it was told to use")
	}
}

func TestFilesAreForTheServerOnly(t *testing.T) {
	dir := t.TempDir()
	open(t, dir)
	for _, name := range []string{keyFile, databaseFile} {
		info, err := os.Stat(filepath.Join(dir, name))
		if err != nil || info.Mode().Perm() != 0o600 {
			t.Errorf("%s: %v, %v", name, info.Mode(), err)
		}
	}
}

func TestTokenMovedToAnotherPersonDoesNotOpen(t *testing.T) {
	s := open(t, t.TempDir())
	signIn(t, s, ari, now)
	secret := signIn(t, s, sam, now)
	if _, err := s.db.Exec("UPDATE people SET token = (SELECT token FROM people WHERE id = 'ari') WHERE id = 'sam'"); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.Find(ctx, secret, now); err == nil {
		t.Fatal("opened the token of someone else")
	}
}

func TestSignInLastsNinetyDaysFromItsLastUse(t *testing.T) {
	s := open(t, t.TempDir())
	secret := signIn(t, s, ari, now)
	later := now.Add(Lasts - time.Minute)
	if _, _, err := s.Find(ctx, secret, later); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.Find(ctx, secret, later.Add(Lasts-time.Minute)); err != nil {
		t.Fatal("the use did not prolong it:", err)
	}
	if _, _, err := s.Find(ctx, secret, later.Add(3*Lasts)); !errors.Is(err, ErrNotFound) {
		t.Fatal("still valid:", err)
	}
	gone, err := s.EndExpired(ctx, later.Add(3*Lasts))
	if err != nil || len(gone) != 1 || gone[0].Token != ari.Token {
		t.Fatalf("got %+v, %v", gone, err)
	}
}

func TestSigningOut(t *testing.T) {
	s := open(t, t.TempDir())
	phone := signIn(t, s, ari, now)
	laptop := signIn(t, s, ari, now.Add(time.Hour))
	signIn(t, s, sam, now)
	list, err := s.List(ctx, "ari", now.Add(time.Hour))
	if err != nil || len(list) != 2 {
		t.Fatalf("got %+v, %v", list, err)
	}
	if _, err := s.End(ctx, "sam", list[1].ID); !errors.Is(err, ErrNotFound) {
		t.Error("signed out someone else's device:", err)
	}
	if last, err := s.End(ctx, "ari", list[1].ID); err != nil || last != nil {
		t.Errorf("got %+v, %v", last, err)
	}
	if _, _, err := s.Find(ctx, phone, now); !errors.Is(err, ErrNotFound) {
		t.Error("the lost phone is still in:", err)
	}
	if _, _, err := s.Find(ctx, laptop, now); err != nil {
		t.Error("the laptop is out:", err)
	}
	if last, err := s.End(ctx, "ari", list[0].ID); err != nil || last == nil || last.Token != ari.Token {
		t.Errorf("got %+v, %v", last, err)
	}
	var left int
	if err := s.db.QueryRow("SELECT count(*) FROM people").Scan(&left); err != nil || left != 1 {
		t.Errorf("%d people left, %v", left, err)
	}
}

func TestNewTokenReplacesTheOldOne(t *testing.T) {
	s := open(t, t.TempDir())
	phone := signIn(t, s, ari, now)
	renewed := ari
	renewed.Token, renewed.TokenID = "otw_newer", "t9"
	_, old, err := s.Create(ctx, renewed, "Laptop", now)
	if err != nil || old == nil || old.TokenID != "t1" {
		t.Fatalf("got %+v, %v", old, err)
	}
	if _, p, err := s.Find(ctx, phone, now); err != nil || p.Token != "otw_newer" {
		t.Fatalf("got %+v, %v", p, err)
	}
	if newer, err := s.Refused(ctx, ari); err != nil || newer == nil || newer.Token != "otw_newer" {
		t.Fatalf("a token that was replaced signs out: %+v, %v", newer, err)
	}
	if _, _, err := s.Find(ctx, phone, now); err != nil {
		t.Fatal(err)
	}
	if newer, err := s.Refused(ctx, renewed); err != nil || newer != nil {
		t.Fatalf("got %+v, %v", newer, err)
	}
	if _, _, err := s.Find(ctx, phone, now); !errors.Is(err, ErrNotFound) {
		t.Fatal(err)
	}
}

func TestPhotosAreSealed(t *testing.T) {
	dir := t.TempDir()
	s := open(t, dir)
	photo := bytes.Repeat([]byte("a face "), 100)
	if err := s.SetPhoto(ctx, "ari", photo); err != nil {
		t.Fatal(err)
	}
	if got, err := s.Photo(ctx, "ari"); err != nil || !bytes.Equal(got, photo) {
		t.Fatal(len(got), err)
	}
	if got, err := s.Photo(ctx, "sam"); err != nil || got != nil {
		t.Fatal(got, err)
	}
	_ = s.Close()
	files, _ := filepath.Glob(filepath.Join(dir, databaseFile+"*"))
	for _, f := range files {
		if content, err := os.ReadFile(f); err != nil || bytes.Contains(content, []byte("a face")) {
			t.Errorf("%s holds the photo as it is: %v", f, err)
		}
	}
	s = open(t, dir)
	if err := s.SetPhoto(ctx, "ari", nil); err != nil {
		t.Fatal(err)
	}
	if all, err := s.Photos(ctx); err != nil || len(all) != 0 {
		t.Fatal(all, err)
	}
}
