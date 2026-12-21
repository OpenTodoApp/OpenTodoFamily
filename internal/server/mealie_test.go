package server

import (
	"context"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/mealie/mealietest"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func TestMealie(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	s, log := newServerFor(t, ot.URL)
	s.Now, s.home.Now = time.Now, time.Now
	setupCode, err := s.SetupCode(ctx)
	if err != nil {
		t.Fatal(err)
	}
	var open struct{ Setup string }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "email": ot.Ari.Email, "password": opentodotest.Password})), &open)
	decode(t, ask(s, "POST", "/api/setup/finish", js(map[string]any{"setup": open.Setup, "workspace": ot.WorkspaceID, "lang": "en", "people": []string{ot.Sam.ID}})), &struct{}{})
	aris, tablet := onDevice(t, s, ot.Ari, "", false), onDevice(t, s, ot.Sam, "", true)
	m := mealietest.Start(t)
	m.Recipes = []mealietest.Recipe{{Name: "Baked pasta", Slug: "baked-pasta", Ingredients: []string{"400 g pasta", "Parmesan"}}}

	var state struct {
		Connected bool
		Address   string
		Version   string
		Plan      bool
		ListID    string
		Lists     []struct{ ID, Name string }
	}
	decode(t, ask(s, "GET", "/api/mealie", "", aris), &state)
	if state.Connected {
		t.Fatalf("%+v", state)
	}
	connect := func(address, key string) string {
		return code(t, ask(s, "PUT", "/api/mealie", js(map[string]string{"address": address, "key": key}), aris))
	}
	for _, c := range []struct{ address, key, want string }{
		{"mealie.lan", mealietest.Key, "mealie_address"},
		{m.URL().String(), "wrong", "mealie_key"},
		{ot.URL.String(), mealietest.Key, "mealie_silent"},
	} {
		if got := connect(c.address, c.key); got != c.want {
			t.Errorf("%s %s: %s", c.address, c.key, got)
		}
	}
	for _, c := range []struct{ method, path, body, want string }{
		{"GET", "/api/mealie", "", "not_here"},
		{"PUT", "/api/mealie", js(map[string]string{"address": m.URL().String(), "key": mealietest.Key}), "not_here"},
		{"POST", "/api/mealie/import", js(map[string]string{"id": "import-0001"}), "not_here"},
		{"PUT", "/api/mealie/plan", `{"on":true}`, "not_here"},
		{"POST", "/api/mealie/shopping", js(map[string]any{"id": "shop-0001", "lines": []string{"Basil"}}), "mealie_off"},
	} {
		if got := ask(s, c.method, c.path, c.body, tablet); code(t, got) != c.want {
			t.Errorf("tablet %s %s: %s", c.method, c.path, got.Body)
		}
		if got := ask(s, c.method, c.path, c.body); code(t, got) != "signed_out" {
			t.Errorf("signed out %s %s: %s", c.method, c.path, got.Body)
		}
	}

	got := ask(s, "PUT", "/api/mealie", js(map[string]string{"address": m.URL().String() + "/", "key": " " + mealietest.Key + " "}), aris)
	decode(t, got, &state)
	if !state.Connected || state.Address != m.URL().String() || state.Version != "v3.33.0" || len(state.Lists) != 1 || strings.Contains(got.Body.String(), mealietest.Key) {
		t.Fatalf("%s", got.Body)
	}
	if strings.Contains(log.String(), mealietest.Key) {
		t.Error("the key is in the log")
	}

	// Import, once for one id, and Undo.
	var done household.Imported
	decode(t, ask(s, "POST", "/api/mealie/import", js(map[string]string{"id": "import-0001"}), aris), &done)
	if done.Added != 1 {
		t.Errorf("%+v", done)
	}
	decode(t, ask(s, "POST", "/api/mealie/import", js(map[string]string{"id": "import-0001"}), aris), &done)
	var h household.Household
	decode(t, ask(s, "GET", "/api/household", "", aris), &h)
	if len(h.Recipes) != 1 || h.Mealie == nil || h.Mealie.Plan {
		t.Fatalf("%+v %+v", h.Recipes, h.Mealie)
	}
	decode(t, ask(s, "POST", "/api/undo", js(map[string]string{"id": "import-0001"}), aris), &h)
	decode(t, ask(s, "GET", "/api/household", "", aris), &h)
	if len(h.Recipes) != 0 {
		t.Errorf("%+v", h.Recipes)
	}

	// Ingredients go to the list the home chose, without what is on it.
	if got := ask(s, "PUT", "/api/mealie/list", js(map[string]string{"id": "nope"}), aris); code(t, got) != "mealie_list" {
		t.Error(got.Body)
	}
	decode(t, ask(s, "PUT", "/api/mealie/list", js(map[string]string{"id": "l1"}), aris), &state)
	decode(t, ask(s, "GET", "/api/household", "", tablet), &h)
	if h.Mealie == nil || h.Mealie.List != "Groceries" {
		t.Fatalf("%+v", h.Mealie)
	}
	m.Lock()
	m.Items = []mealietest.Item{{ID: "x", List: "l1", Note: "parmesan "}, {ID: "y", List: "l1", Note: "Basil", Checked: true}}
	m.Unlock()
	var added struct{ Added, There int }
	decode(t, ask(s, "POST", "/api/mealie/shopping", js(map[string]any{"id": "shop-0001", "lines": []string{"400 g pasta", "Parmesan", "Basil"}}), tablet), &added)
	if added.Added != 2 || added.There != 1 || !slices.Equal(m.Notes("l1"), []string{"parmesan ", "✓Basil", "400 g pasta", "Basil"}) {
		t.Errorf("%+v %v", added, m.Notes("l1"))
	}
	decode(t, ask(s, "POST", "/api/undo", js(map[string]string{"id": "shop-0001"}), tablet), &h)
	if got := m.Notes("l1"); !slices.Equal(got, []string{"parmesan ", "✓Basil"}) {
		t.Errorf("after undo: %v", got)
	}
	m.FailAfter(0)
	if got := ask(s, "POST", "/api/mealie/shopping", js(map[string]any{"id": "shop-0002", "lines": []string{"Rice"}}), tablet); code(t, got) != "mealie_silent" {
		t.Error(got.Body)
	}
	m.FailAfter(-1)

	// The plan, switched on, follows Mealie.
	m.Lock()
	m.Plan = []mealietest.Entry{{Date: time.Now().AddDate(0, 0, 1).Format(time.DateOnly), Type: "dinner", Title: "Takeaway"}}
	m.Unlock()
	decode(t, ask(s, "PUT", "/api/mealie/plan", `{"on":true}`, aris), &state)
	if err := s.followMealie(ctx); err != nil {
		t.Fatal(err)
	}
	decode(t, ask(s, "GET", "/api/household", "", tablet), &h)
	if i := slices.IndexFunc(h.Meals, func(d household.Meal) bool { return d.Dish == "Takeaway" }); i < 0 || !h.Meals[i].Mealie {
		t.Errorf("%+v", h.Meals)
	}

	if got := ask(s, "DELETE", "/api/mealie", "", aris); got.Code != 200 {
		t.Fatal(got.Body)
	}
	var after household.Household
	decode(t, ask(s, "GET", "/api/household", "", tablet), &after)
	if after.Mealie != nil || slices.ContainsFunc(after.Meals, func(d household.Meal) bool { return d.Mealie }) {
		t.Errorf("%+v", after.Mealie)
	}
}
