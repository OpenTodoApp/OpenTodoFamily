package store

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestMealieKeyIsSealedAndForgotten(t *testing.T) {
	dir := t.TempDir()
	s := open(t, dir)
	if m, err := s.Mealie(ctx); err != nil || m != nil {
		t.Fatalf("a new home has a Mealie: %v %v", m, err)
	}
	want := Mealie{Address: "http://mealie.lan:9000", Key: "mealie-secret-key", Plan: true, ListID: "l1", ListName: "Groceries"}
	if err := s.SetMealie(ctx, &want); err != nil {
		t.Fatal(err)
	}
	if got, err := s.Mealie(ctx); err != nil || *got != want {
		t.Fatalf("read back %+v %v", got, err)
	}
	if err := s.Close(); err != nil {
		t.Fatal(err)
	}
	db, err := os.ReadFile(filepath.Join(dir, databaseFile))
	if err != nil {
		t.Fatal(err)
	}
	if bytes.Contains(db, []byte(want.Key)) {
		t.Fatal("the key is in the database as it was typed")
	}
	s = open(t, dir)
	if err := s.Disconnect(ctx); err != nil {
		t.Fatal(err)
	}
	if m, err := s.Mealie(ctx); err != nil || m != nil {
		t.Fatalf("a disconnected home keeps its Mealie: %v %v", m, err)
	}
}
