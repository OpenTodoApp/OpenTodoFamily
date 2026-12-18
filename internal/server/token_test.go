package server

import (
	"context"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

// An account that signs in to OpenTodo with single sign-on has no password; an admin token stands in for it, once.
func TestAnAdminTokenStandsInForThePassword(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	mia := ot.Join(t, "Mia")
	s, log := newServerFor(t, ot.URL)
	s.Now, s.home.Now = time.Now, time.Now
	setupCode, err := s.SetupCode(ctx)
	if err != nil {
		t.Fatal(err)
	}
	gone := func(secret string) bool {
		t.Helper()
		_, err := ot.Client.WithToken(secret).Workspaces(ctx)
		return opentodo.IsStatus(err, http.StatusUnauthorized)
	}
	var pasted []string
	token := func(p opentodotest.Person, scope string) string {
		secret := ot.NewToken(t, p, scope)
		pasted = append(pasted, secret)
		return secret
	}

	full := token(ot.Ari, "full")
	if got := ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "token": full})); code(t, got) != "not_admin" || gone(full) {
		t.Error("a full token was taken for a password, or deleted:", got.Body)
	}
	if got := ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": "wrong", "token": token(ot.Ari, "admin")})); code(t, got) != "setup_code" {
		t.Error("the setup code was not asked for:", got.Body)
	}
	admin := token(ot.Ari, "admin")
	var open struct{ Setup string }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "token": admin})), &open)
	done := ask(s, "POST", "/api/setup/finish", js(map[string]any{"setup": open.Setup, "workspace": ot.WorkspaceID, "lang": "en", "people": []string{ot.Sam.ID}, "device": "Phone"}))
	if done.Code != http.StatusOK {
		t.Fatal(done.Body)
	}
	if !gone(admin) {
		t.Error("the admin token is still there after setup")
	}
	aris := cookieOf(done)
	var h household.Household
	decode(t, ask(s, "GET", "/api/household", "", aris), &h)
	if len(h.People) != 2 || len(h.Outside) != 1 {
		t.Fatalf("%+v", h)
	}

	samsAdmin := token(ot.Sam, "admin")
	if got := ask(s, "POST", "/api/people/admit", js(map[string]any{"people": []string{mia.ID}, "token": samsAdmin}), aris); code(t, got) != "not_admin" || !gone(samsAdmin) {
		t.Error("someone else's admin token was taken, or kept:", got.Body)
	}
	if got := ask(s, "POST", "/api/people/admit", js(map[string]any{"people": []string{mia.ID}, "token": "ot_not-a-token"}), aris); code(t, got) != "not_admin" {
		t.Error(got.Body)
	}
	admin = token(ot.Ari, "admin")
	h = household.Household{}
	decode(t, ask(s, "POST", "/api/people/admit", js(map[string]any{"people": []string{mia.ID}, "token": admin}), aris), &h)
	if len(h.People) != 3 || !gone(admin) {
		t.Errorf("Mia is not in, or the token stayed: %+v", h.People)
	}
	admin = token(ot.Ari, "admin")
	var invited struct{ Link string }
	decode(t, ask(s, "POST", "/api/people/invite", js(map[string]any{"token": admin}), aris), &invited)
	if !strings.Contains(invited.Link, "/invite/w/") || !gone(admin) {
		t.Error("no invite link, or the token stayed:", invited.Link)
	}
	for _, secret := range pasted {
		if strings.Contains(log.String(), secret) {
			t.Error("the log holds a pasted token")
		}
	}
}
