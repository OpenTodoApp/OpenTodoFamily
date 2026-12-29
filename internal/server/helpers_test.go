package server

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// helper signs a device in with a link of Ari's for Nonna.
func helper(t *testing.T, s *Server) (link string, device func(*http.Request)) {
	t.Helper()
	as(t, s, ari)
	link, err := s.Store.MakeHelper(context.Background(), store.Helper{PersonID: "nonna", MakerID: ari.ID, Until: now.Add(24 * time.Hour)})
	if err != nil {
		t.Fatal(err)
	}
	opened := ask(s, "POST", "/api/sign-in/link", `{"link":"`+link+`","device":"Nonna’s phone"}`)
	if opened.Code != http.StatusOK {
		t.Fatal(opened.Code, opened.Body)
	}
	cookie := opened.Result().Cookies()[0]
	return link, func(r *http.Request) { r.AddCookie(cookie) }
}

func TestAHelperReachesOnlyTheThingsOfTheDay(t *testing.T) {
	s, log := newServer(t)
	link, nonna := helper(t, s)
	if strings.Contains(log.String(), link) {
		t.Error("the link is in the log")
	}
	var status struct{ Me map[string]any }
	_ = json.Unmarshal(ask(s, "GET", "/api/status", "", nonna).Body.Bytes(), &status)
	if status.Me["id"] != "nonna" || status.Me["helper"] != true || status.Me["shared"] != false {
		t.Errorf("%+v", status.Me)
	}
	for _, r := range s.routes {
		if r.policy.kind == "public" || r.pattern == "POST /api/sign-out" {
			continue
		}
		method, path, found := strings.Cut(r.pattern, " ")
		if !found {
			method, path = "POST", r.pattern
		}
		got := ask(s, method, strings.NewReplacer("{", "", "}", "").Replace(path), "{}", nonna)
		refused := got.Code == http.StatusForbidden && strings.Contains(got.Body.String(), `"helper"`)
		if refused == (r.policy == helpersToo) {
			t.Errorf("%s answers a helper %d %s", r.pattern, got.Code, got.Body)
		}
	}
	for _, a := range []string{"addChore", "changeChore", "removeChore", "addPerson", "setAway", "setMeal", "addCalendar", "removeList", "renameItem", "claimItem"} {
		if _, err := s.do(context.Background(), household.Actor{ID: ari.ID, Shared: true, Helper: "nonna"}, action{Type: a}); err != errHelper {
			t.Errorf("%s: %v", a, err)
		}
	}
	if got := ask(s, "POST", "/api/sign-out", "{}", nonna); got.Code != http.StatusOK {
		t.Error("sign out:", got.Code, got.Body)
	}
	if got := ask(s, "GET", "/api/household", "", nonna); got.Code != http.StatusUnauthorized {
		t.Error("in after signing out:", got.Code)
	}
}

func TestALinkIsMadeOnOnesOwnDevice(t *testing.T) {
	s, _ := newServer(t)
	_, nonna := helper(t, s)
	for _, device := range []func(*http.Request){nonna, func(r *http.Request) {}} {
		if got := ask(s, "POST", "/api/helpers", `{"person":"nonna","days":7}`, device); got.Code == http.StatusOK {
			t.Error("made by", got.Code)
		}
	}
	if got := ask(s, "POST", "/api/helpers", `{"person":"nonna","days":3}`, as(t, s, ari)); got.Code != http.StatusBadRequest {
		t.Error("three days:", got.Code, got.Body)
	}
	if got := ask(s, "POST", "/api/sign-in/link", `{"link":"nothing"}`); got.Code != http.StatusUnauthorized || !strings.Contains(got.Body.String(), "link_over") {
		t.Error(got.Code, got.Body)
	}
}
