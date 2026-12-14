package server

import (
	"context"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func TestWhoIsInTheHome(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	mia := ot.Join(t, "Mia")
	s, log := newServerFor(t, ot.URL)
	s.Now, s.home.Now = time.Now, time.Now
	setupCode, err := s.SetupCode(ctx)
	if err != nil {
		t.Fatal(err)
	}
	var open struct{ Setup string }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "email": ot.Ari.Email, "password": opentodotest.Password})), &open)
	in := map[string]any{"setup": open.Setup, "workspace": ot.WorkspaceID, "lang": "en"}
	var plan struct{ People []choice }
	decode(t, ask(s, "POST", "/api/setup/plan", js(in)), &plan)
	names := []string{}
	for _, p := range plan.People {
		names = append(names, p.Name)
	}
	if slices.Sort(names); !slices.Equal(names, []string{"Mia", "Sam"}) {
		t.Fatalf("setup asks about %v", names)
	}
	in["people"] = []string{ot.Sam.ID, ot.Kai.ID} // Kai is not in the workspace
	decode(t, ask(s, "POST", "/api/setup/finish", js(in)), &struct{}{})

	signIn := func(p opentodotest.Person) int {
		return ask(s, "POST", "/api/sign-in", password(p.Email, opentodotest.Password)).Code
	}
	aris, sams := onDevice(t, s, ot.Ari, "", false), onDevice(t, s, ot.Sam, "", false)
	tablet := onDevice(t, s, ot.Ari, "", true)
	if got := signIn(mia); got != http.StatusForbidden {
		t.Error("someone who was unticked is in:", got)
	}
	_, token := ot.Token(t, mia)
	if got := ask(s, "POST", "/api/sign-in/token", js(map[string]string{"token": token.Secret})); code(t, got) != "outside" {
		t.Error(got.Body)
	}

	for _, c := range []struct {
		path, want string
		body       map[string]any
		who        func(*http.Request)
	}{
		{"admit", "password_needed", map[string]any{"people": []string{mia.ID}}, aris},
		{"admit", "no_match", map[string]any{"people": []string{mia.ID}, "password": "wrong-password-1"}, aris},
		{"admit", "not_yours", map[string]any{"people": []string{mia.ID}, "password": opentodotest.Password}, sams},
		{"admit", "not_here", map[string]any{"people": []string{mia.ID}, "password": opentodotest.Password}, tablet},
		{"invite", "password_needed", map[string]any{}, aris},
		{"invite", "not_yours", map[string]any{"password": opentodotest.Password}, sams},
		{"invite", "not_here", map[string]any{"password": opentodotest.Password}, tablet},
	} {
		if got := ask(s, "POST", "/api/people/"+c.path, js(c.body), c.who); code(t, got) != c.want {
			t.Errorf("%s %v: %s", c.path, c.body, got.Body)
		}
	}
	var h household.Household
	decode(t, ask(s, "GET", "/api/household", "", aris), &h)
	if len(h.People) != 2 || len(h.Outside) != 1 || signIn(mia) != http.StatusForbidden {
		t.Fatalf("%+v", h)
	}
	decode(t, ask(s, "POST", "/api/people/admit", js(map[string]any{"people": []string{mia.ID}, "password": opentodotest.Password}), aris), &h)
	if len(h.People) != 3 || signIn(mia) != http.StatusOK {
		t.Errorf("%+v", h.People)
	}
	var invited struct{ Link string }
	decode(t, ask(s, "POST", "/api/people/invite", js(map[string]any{"password": opentodotest.Password}), aris), &invited)
	if !strings.Contains(invited.Link, "/invite/w/") {
		t.Error(invited.Link)
	}

	// Sam moves out, and it was a mistake.
	decode(t, ask(s, "POST", "/api/actions", js(map[string]any{"id": "sam-moves-out", "type": "removePerson", "person": ot.Sam.ID}), aris), &h)
	if got := ask(s, "GET", "/api/household", "", sams); got.Code != http.StatusUnauthorized || signIn(ot.Sam) != http.StatusForbidden {
		t.Error("Sam is still in:", got.Body)
	}
	h = household.Household{}
	decode(t, ask(s, "POST", "/api/undo", `{"id":"sam-moves-out"}`, aris), &h)
	if len(h.People) != 3 || signIn(ot.Sam) != http.StatusOK {
		t.Errorf("%+v", h.People)
	}
	for _, secret := range []string{opentodotest.Password, "otw_", "wrong-password-1"} {
		if strings.Contains(log.String(), secret) {
			t.Errorf("the log holds %q", secret)
		}
	}
}
