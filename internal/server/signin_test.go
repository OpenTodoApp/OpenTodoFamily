package server

import (
	"context"
	"crypto/hmac"
	"crypto/sha1" // what authenticator apps use
	"encoding/base32"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func code(t *testing.T, w *httptest.ResponseRecorder) string {
	t.Helper()
	var got struct{ Error struct{ Code string } }
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatalf("%s: %v", w.Body, err)
	}
	return got.Error.Code
}

func cookieOf(w *httptest.ResponseRecorder) func(*http.Request) {
	return func(r *http.Request) {
		for _, c := range w.Result().Cookies() {
			r.AddCookie(c)
		}
	}
}

func js(v any) string { text, _ := json.Marshal(v); return string(text) }

func password(email, secret string) string {
	return js(map[string]any{"email": email, "password": secret, "device": "Phone"})
}

func TestSignInAgainstOpenTodo(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	s, log := newServerFor(t, ot.URL)
	tokens := func(t *testing.T, p opentodotest.Person) int {
		t.Helper()
		var got struct{ Tokens []struct{ Name string } }
		ot.Get(t, p, "/tokens", &got)
		n := 0
		for _, k := range got.Tokens {
			if k.Name == tokenName {
				n++
			}
		}
		return n
	}

	t.Run("not before setup", func(t *testing.T) {
		if got := ask(s, "POST", "/api/sign-in", password(ot.Ari.Email, opentodotest.Password)); code(t, got) != "not_set_up" || tokens(t, ot.Ari) != 0 {
			t.Fatal(got.Body)
		}
	})
	if err := s.Store.SetWorkspace(ctx, ot.WorkspaceID); err != nil {
		t.Fatal(err)
	}

	t.Run("a member is in, and a new sign-in replaces the token", func(t *testing.T) {
		phone := ask(s, "POST", "/api/sign-in", password(ot.Sam.Email, opentodotest.Password))
		if phone.Code != 200 || len(phone.Result().Cookies()) != 1 || strings.Contains(phone.Body.String(), "otw_") {
			t.Fatal(phone.Code, phone.Body)
		}
		laptop := ask(s, "POST", "/api/sign-in", password(ot.Sam.Email, opentodotest.Password))
		for _, w := range []*httptest.ResponseRecorder{phone, laptop} {
			if got := ask(s, "GET", "/api/status", "", cookieOf(w)); !strings.Contains(got.Body.String(), `"name":"Sam"`) {
				t.Error(got.Body)
			}
		}
		if n := tokens(t, ot.Sam); n != 1 {
			t.Errorf("%d tokens in OpenTodo", n)
		}
		_, person, err := s.Store.Find(ctx, phone.Result().Cookies()[0].Value, now)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := ot.Client.WithToken(person.Token).Projects(ctx); err != nil {
			t.Error("the first device lost its way in:", err)
		}

		var list struct {
			Devices []struct {
				ID   int64
				This bool
			}
		}
		_ = json.Unmarshal(ask(s, "GET", "/api/devices", "", cookieOf(laptop)).Body.Bytes(), &list)
		if len(list.Devices) != 2 {
			t.Fatalf("%+v", list)
		}
		for _, d := range list.Devices {
			if !d.This {
				if got := ask(s, "DELETE", fmt.Sprintf("/api/devices/%d", d.ID), "", cookieOf(laptop)); got.Code != 200 {
					t.Error(got.Body)
				}
			}
		}
		if got := ask(s, "GET", "/api/devices", "", cookieOf(phone)); got.Code != http.StatusUnauthorized {
			t.Error("the lost phone is still in")
		}
		if got := ask(s, "POST", "/api/sign-out", "{}", cookieOf(laptop)); got.Code != 200 {
			t.Error(got.Body)
		}
		if got := ask(s, "GET", "/api/devices", "", cookieOf(laptop)); got.Code != http.StatusUnauthorized {
			t.Error("signed out, and still in")
		}
	})

	t.Run("a wrong email and a wrong password read the same", func(t *testing.T) {
		a := ask(s, "POST", "/api/sign-in", password(ot.Ari.Email, "wrong-password-1"))
		b := ask(s, "POST", "/api/sign-in", password("nobody@example.com", opentodotest.Password))
		if a.Code != http.StatusUnauthorized || a.Body.String() != b.Body.String() || code(t, a) != "no_match" {
			t.Error(a.Body, b.Body)
		}
	})

	t.Run("someone from outside", func(t *testing.T) {
		if got := ask(s, "POST", "/api/sign-in", password(ot.Kai.Email, opentodotest.Password)); code(t, got) != "outside" || tokens(t, ot.Kai) != 0 {
			t.Error(got.Body)
		}
	})

	t.Run("tokens", func(t *testing.T) {
		for _, c := range []struct {
			as    opentodotest.Person
			token map[string]any
			want  string
		}{
			{ot.Sam, map[string]any{"scope": "full", "workspaces": []string{ot.WorkspaceID}}, ""},
			{ot.Sam, map[string]any{"scope": "full"}, "token_wide"},
			{ot.Kai, map[string]any{"scope": "full"}, "token_wide"},
			{ot.Sam, map[string]any{"scope": "read", "workspaces": []string{ot.WorkspaceID}}, "token_reads"},
			{ot.Sam, map[string]any{"scope": "agent", "workspaces": []string{ot.WorkspaceID}}, "token_reads"},
		} {
			c.token["name"] = "pasted"
			var made struct{ Secret string }
			ot.Post(t, c.as, "/tokens", c.token, &made)
			got := ask(s, "POST", "/api/sign-in/token", js(map[string]string{"token": " " + made.Secret + "\n"}))
			if c.want == "" && got.Code != 200 || c.want != "" && code(t, got) != c.want {
				t.Errorf("%v: %s", c.token, got.Body)
			}
		}
		if got := ask(s, "POST", "/api/sign-in/token", `{"token":"otw_made-up"}`); code(t, got) != "token_wrong" {
			t.Error(got.Body)
		}
	})

	t.Run("a token revoked in OpenTodo ends that person's sign-in only", func(t *testing.T) {
		in := ask(s, "POST", "/api/sign-in", password(ot.Sam.Email, opentodotest.Password))
		other := ask(s, "POST", "/api/sign-in", password(ot.Ari.Email, opentodotest.Password))
		signIn, person, err := s.Store.Find(ctx, in.Result().Cookies()[0].Value, now)
		if err != nil {
			t.Fatal(err)
		}
		if err := ot.Sam.Session.RevokeToken(ctx, person.TokenID); err != nil {
			t.Fatal(err)
		}
		err = s.asPerson(ctx, &visitor{signIn, person}, func(by household.Actor) error { _, err := by.Caller.Projects(ctx); return err })
		if err != errSignedOut {
			t.Error(err)
		}
		if ask(s, "GET", "/api/devices", "", cookieOf(in)).Code != http.StatusUnauthorized || ask(s, "GET", "/api/devices", "", cookieOf(other)).Code != 200 {
			t.Error("the wrong people are signed in")
		}
	})

	t.Run("a second factor", func(t *testing.T) {
		secret := ot.EnableSecondFactor(t, &ot.Ari, totp)
		first := ask(s, "POST", "/api/sign-in", password(ot.Ari.Email, opentodotest.Password))
		var got struct{ Challenge string }
		if _ = json.Unmarshal(first.Body.Bytes(), &got); got.Challenge == "" || len(first.Result().Cookies()) != 0 {
			t.Fatal(first.Body)
		}
		try := func(code string) *httptest.ResponseRecorder {
			return ask(s, "POST", "/api/sign-in/code", js(map[string]string{"challenge": got.Challenge, "code": code}))
		}
		if w := try("000000"); code(t, w) != "wrong_code" {
			t.Error(w.Body)
		}
		// The code used to switch it on is spent, so the next one is sent; OpenTodo accepts a small drift.
		if w := try(totp(secret, time.Now().Add(30*time.Second))); w.Code != 200 || len(w.Result().Cookies()) != 1 {
			t.Error(w.Body)
		}
	})

	for _, secret := range []string{opentodotest.Password, "otw_", "wrong-password-1"} {
		if strings.Contains(log.String(), secret) {
			t.Errorf("the log holds %q", secret)
		}
	}
}

func totp(secret string, at time.Time) string {
	key, _ := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(strings.TrimRight(secret, "="))
	m := hmac.New(sha1.New, key)
	_ = binary.Write(m, binary.BigEndian, uint64(at.Unix()/30))
	sum := m.Sum(nil)
	at4 := sum[len(sum)-1] & 15
	return fmt.Sprintf("%06d", (binary.BigEndian.Uint32(sum[at4:])&0x7fffffff)%1_000_000)
}

func TestGuessingIsSlowedDown(t *testing.T) {
	asked := 0
	fake := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { asked++; w.WriteHeader(http.StatusUnauthorized) }))
	defer fake.Close()
	s, _ := newServer(t)
	u := *s.PublicURL
	u.Scheme, u.Host = "http", strings.TrimPrefix(fake.URL, "http://")
	s.openTodo = opentodo.New(&u)
	at := now
	s.Now = func() time.Time { return at }
	from := func(address, forwarded string) func(*http.Request) {
		return func(r *http.Request) {
			r.RemoteAddr = address + ":1234"
			r.Header.Set("X-Forwarded-For", forwarded)
		}
	}
	for i := range 12 {
		// The client changes what it claims; what the proxy adds stays the same.
		got := ask(s, "POST", "/api/sign-in", password("a@example.com", "x"), from("172.18.0.2", fmt.Sprintf("1.2.3.%d, 203.0.113.9", i)))
		if want := map[bool]int{true: 401, false: 429}[i < 10]; got.Code != want {
			t.Errorf("attempt %d: %d", i+1, got.Code)
		}
		if i >= 10 && got.Header().Get("Retry-After") != "60" {
			t.Errorf("wait %q", got.Header().Get("Retry-After"))
		}
	}
	if asked != 10 {
		t.Errorf("OpenTodo was asked %d times", asked)
	}
	if got := ask(s, "POST", "/api/sign-in", password("a@example.com", "x"), from("172.18.0.2", "203.0.113.10")); got.Code != 401 {
		t.Error("another address has to wait too")
	}
	if got := ask(s, "POST", "/api/sign-in", password("a@example.com", "x"), from("203.0.113.9", "198.51.100.1")); got.Code != 429 {
		t.Error("an address from the internet was believed about who it is")
	}
	at = at.Add(time.Minute)
	if got := ask(s, "POST", "/api/sign-in", password("a@example.com", "x"), from("172.18.0.2", "203.0.113.9")); got.Code != 401 {
		t.Error("still waiting after a minute")
	}
}

func TestSharedScreenEndsNobodysDevice(t *testing.T) {
	s, _ := newServer(t)
	secret, _, err := s.Store.Create(context.Background(), ari, "Kitchen", now)
	if err != nil {
		t.Fatal(err)
	}
	kitchen := func(r *http.Request) { r.AddCookie(s.cookie(secret)) }
	// A person's own device becomes everyone's, and no request makes it theirs again.
	for _, body := range []string{"{}", `{"shared":false}`} {
		if got := ask(s, "POST", "/api/device/shared", body, kitchen); got.Code != http.StatusOK {
			t.Fatal(got.Body)
		}
		if got := ask(s, "GET", "/api/status", "", kitchen); !strings.Contains(got.Body.String(), `"shared":true`) {
			t.Error(got.Body)
		}
	}
	if got := ask(s, "DELETE", "/api/devices/1", "", kitchen); code(t, got) != "not_here" {
		t.Error(got.Body)
	}
}
