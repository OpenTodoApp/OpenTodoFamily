package server

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func TestOnlyTheHomeNetworkSkipsTheCode(t *testing.T) {
	ask := func(remote, host string, header ...string) bool {
		r := httptest.NewRequest("POST", "/api/setup/start", nil)
		r.RemoteAddr, r.Host = remote, host
		for i := 0; i+1 < len(header); i += 2 {
			r.Header.Set(header[i], header[i+1])
		}
		return fromHome(r)
	}
	for remote, want := range map[string]bool{
		"127.0.0.1:5000": true, "[::1]:5000": true, "192.168.1.20:5000": true, "10.0.0.3:5000": true, "172.18.0.1:5000": true,
		"[fe80::1]:5000": true, "203.0.113.9:5000": false, "[2001:db8::1]:5000": false, "nonsense": false,
	} {
		if got := ask(remote, "192.168.1.5:3000"); got != want {
			t.Errorf("from %s: %v", remote, got)
		}
	}
	// Docker can make a visit from the internet look local: the address it was made to tells.
	for host, want := range map[string]bool{
		"192.168.1.5:3000": true, "localhost:3000": true, "family:3000": true, "family.local": true, "nas.lan:3000": true,
		"[fd00::5]:3000": true, "family.example.com": false, "203.0.113.5:3000": false, "[2001:db8::5]:3000": false, "": false,
	} {
		if got := ask("172.17.0.1:5000", host); got != want {
			t.Errorf("to %q: %v", host, got)
		}
	}
	for _, header := range [][]string{
		{"Forwarded", "for=203.0.113.9"}, {"X-Forwarded-For", "203.0.113.9"}, {"Origin", "https://evil.example"},
		{"Origin", "http://192.168.1.5:3001"}, {"Origin", "%"},
	} {
		if ask("127.0.0.1:5000", "192.168.1.5:3000", header...) {
			t.Error("believed", header)
		}
	}
	if !ask("127.0.0.1:5000", "192.168.1.5:3000", "Origin", "http://192.168.1.5:3000") {
		t.Error("refused its own page")
	}
}

func TestTheSetupTokenIsMadeOnceAndKeptPrivate(t *testing.T) {
	path := filepath.Join(t.TempDir(), "opentodo-setup-token")
	if err := EnsureSetupToken(path); err != nil {
		t.Fatal(err)
	}
	first, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if info, _ := os.Stat(path); info.Mode().Perm() != 0o600 || len(first) < 17 {
		t.Errorf("%v %q", info.Mode(), first)
	}
	if err := EnsureSetupToken(path); err != nil {
		t.Fatal(err)
	}
	if again, _ := os.ReadFile(path); string(again) != string(first) {
		t.Error("made a second token over the first")
	}
	if err := EnsureSetupToken(""); err != nil {
		t.Error(err)
	}
}

func withToken(t *testing.T, s *Server, token string) {
	t.Helper()
	s.SetupTokenFile = filepath.Join(t.TempDir(), "opentodo-setup-token")
	if err := os.WriteFile(s.SetupTokenFile, []byte(token+"\n"), 0o600); err != nil {
		t.Fatal(err)
	}
}

func TestTheFirstPersonMakesOpenTodosOwnerFromFamily(t *testing.T) {
	const token = "a-long-enough-setup-token"
	ot := opentodotest.StartEmpty(t, token)
	s, _ := newServerFor(t, ot.URL)
	withToken(t, s, token)
	setupCode, err := s.SetupCode(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	var first struct{ Create bool }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode})), &first)
	if !first.Create {
		t.Fatal("an empty OpenTodo with the token is not offered")
	}
	in := map[string]string{"setupCode": setupCode, "name": "Ari", "email": "ari@example.com", "password": opentodotest.Password, "lang": "it"}
	if got := ask(s, "POST", "/api/setup/create", js(map[string]string{"setupCode": "wrong", "email": "x@example.com", "password": opentodotest.Password})); code(t, got) != "setup_code" {
		t.Error("made an account without the code:", got.Body)
	}
	var made struct {
		Setup      string
		Workspaces []struct{ ID, Name string }
	}
	got := ask(s, "POST", "/api/setup/create", js(in))
	decode(t, got, &made)
	if got.Code != http.StatusOK || made.Setup == "" || len(made.Workspaces) != 1 || made.Workspaces[0].Name != "Casa" {
		t.Fatalf("%d %s", got.Code, got.Body)
	}
	if _, err := os.Stat(s.SetupTokenFile); !errors.Is(err, os.ErrNotExist) {
		t.Error("the token outlived its use:", err)
	}
	// The answer was lost and they tap again: the same account and home, no second workspace.
	var again struct {
		Workspaces []struct{ ID string }
	}
	decode(t, ask(s, "POST", "/api/setup/create", js(in)), &again)
	if len(again.Workspaces) != 1 || again.Workspaces[0].ID != made.Workspaces[0].ID {
		t.Errorf("%+v", again)
	}
	if got := ask(s, "POST", "/api/setup/create", js(map[string]string{"setupCode": setupCode, "email": "eve@example.com", "password": opentodotest.Password})); code(t, got) != "cannot_create" {
		t.Error("someone else made an account after the owner:", got.Body)
	}
}

func TestAnOpenTodoWithAccountsIsNotCreatedAgain(t *testing.T) {
	ot := opentodotest.Start(t)
	s, _ := newServerFor(t, ot.URL)
	withToken(t, s, "contract-setup-token")
	setupCode, err := s.SetupCode(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	var first struct{ Create bool }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode})), &first)
	if first.Create {
		t.Error("offered to create an OpenTodo that has accounts")
	}
	if _, err := os.Stat(s.SetupTokenFile); !errors.Is(err, os.ErrNotExist) {
		t.Error("kept a token that guards nothing")
	}
	got := ask(s, "POST", "/api/setup/create", js(map[string]string{"setupCode": setupCode, "email": "eve@example.com", "password": opentodotest.Password}))
	if code(t, got) != "cannot_create" {
		t.Error(got.Body)
	}
}
