package mealie_test

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"slices"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/mealie"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/mealie/mealietest"
)

var ctx = context.Background()

func TestParseAddress(t *testing.T) {
	for in, want := range map[string]string{
		" https://mealie.example.com/ ": "https://mealie.example.com",
		"http://192.168.1.5:9925":       "http://192.168.1.5:9925",
		"https://example.com/mealie":    "https://example.com/mealie",
		"mealie.example.com":            "",
		"ftp://example.com":             "",
		"https://me:pw@example.com":     "",
		"https://example.com/?x=1":      "",
	} {
		u, err := mealie.ParseAddress(in)
		if got := ""; err == nil {
			got = u.String()
			if got != want {
				t.Errorf("%q: %q, want %q", in, got, want)
			}
		} else if want != "" {
			t.Errorf("%q: %v", in, err)
		}
	}
}

func TestClient(t *testing.T) {
	m := mealietest.Start(t)
	m.Recipes = []mealietest.Recipe{{Name: "Baked pasta", Slug: "baked-pasta", Ingredients: []string{"400 g pasta"}, Steps: []string{"Boil.", "Oven|Bake."}}}
	m.Plan = []mealietest.Entry{{Date: "2026-12-22", Type: "dinner", Recipe: "baked-pasta"}, {Date: "2026-12-22", Type: "lunch", Title: "Takeaway"}}
	c := mealie.New(m.URL(), mealietest.Key)
	if v, err := c.Version(ctx); err != nil || v != "v3.33.0" {
		t.Fatal(v, err)
	}
	if u, err := c.Self(ctx); err != nil || u.GroupSlug != "home" {
		t.Fatal(u, err)
	}
	if _, err := mealie.New(m.URL(), "wrong").Self(ctx); !errors.Is(err, mealie.ErrRefused) {
		t.Errorf("a wrong key: %v", err)
	}
	list, err := c.Recipes(ctx)
	if err != nil || len(list) != 1 {
		t.Fatal(list, err)
	}
	r, err := c.Recipe(ctx, list[0].Slug)
	if err != nil || r.Name != "Baked pasta" || r.Ingredients[0].Display != "400 g pasta" || r.Instructions[1].Title != "Oven" {
		t.Fatalf("%+v %v", r, err)
	}
	if got := c.RecipeURL("home", "baked-pasta"); got != m.URL().String()+"/g/home/r/baked-pasta" {
		t.Error(got)
	}
	plan, err := c.MealPlan(ctx, "2026-12-21", "2026-12-28")
	if err != nil || len(plan) != 2 || plan[0].Dish() != "Baked pasta" || plan[1].Dish() != "Takeaway" {
		t.Fatalf("%+v %v", plan, err)
	}
	ids, err := c.AddItems(ctx, "l1", []string{"Parmesan", "Basil"})
	if err != nil || len(ids) != 2 {
		t.Fatal(ids, err)
	}
	if err := c.RemoveItems(ctx, ids[:1]); err != nil {
		t.Fatal(err)
	}
	if got := m.Notes("l1"); !slices.Equal(got, []string{"Basil"}) {
		t.Error(got)
	}
}

// A redirect could take the key to another server.
func TestNoRedirect(t *testing.T) {
	asked := false
	elsewhere := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) { asked = true }))
	defer elsewhere.Close()
	moved := httptest.NewServer(http.RedirectHandler(elsewhere.URL+"/api/users/self", http.StatusFound))
	defer moved.Close()
	u, _ := url.Parse(moved.URL)
	if _, err := mealie.New(u, "secret").Self(ctx); !errors.Is(err, mealie.ErrUnreachable) || asked {
		t.Errorf("%v, followed: %v", err, asked)
	}
}

// TestRealMealie runs the client against a real Mealie, when OTF_TEST_MEALIE has its address and OTF_TEST_MEALIE_KEY a
// key of a user who may write to its first shopping list. Only the item it adds is changed, and taken away again.
func TestRealMealie(t *testing.T) {
	address, key := os.Getenv("OTF_TEST_MEALIE"), os.Getenv("OTF_TEST_MEALIE_KEY")
	if address == "" {
		t.Skip("OTF_TEST_MEALIE is not set")
	}
	u, err := mealie.ParseAddress(address)
	if err != nil {
		t.Fatal(err)
	}
	c := mealie.New(u, key)
	if v, err := c.Version(ctx); err != nil || v == "" {
		t.Fatal(v, err)
	}
	me, err := c.Self(ctx)
	if err != nil || me.GroupSlug == "" {
		t.Fatal(me, err)
	}
	list, err := c.Recipes(ctx)
	if err != nil || len(list) == 0 {
		t.Fatal("this test needs a recipe", list, err)
	}
	r, err := c.Recipe(ctx, list[0].Slug)
	if err != nil || r.Name == "" || len(r.Ingredients) == 0 || len(r.Instructions) == 0 || r.Ingredients[0].Display == "" {
		t.Fatalf("this test needs a recipe with ingredients and steps: %+v %v", r, err)
	}
	now := time.Now()
	plan, err := c.MealPlan(ctx, now.Format(time.DateOnly), now.AddDate(0, 0, 28).Format(time.DateOnly))
	if err != nil {
		t.Fatal(err)
	}
	for _, e := range plan {
		if e.Date == "" || e.Type == "" || e.Dish() == "" && e.Recipe == nil {
			t.Errorf("%+v", e)
		}
	}
	lists, err := c.ShoppingLists(ctx)
	if err != nil || len(lists) == 0 {
		t.Fatal("this test needs a shopping list", lists, err)
	}
	ids, err := c.AddItems(ctx, lists[0].ID, []string{"Family contract test"})
	if err != nil || len(ids) != 1 {
		t.Fatal(ids, err)
	}
	one, err := c.ShoppingList(ctx, lists[0].ID)
	if err != nil || !slices.ContainsFunc(one.Items, func(i mealie.Item) bool { return i.ID == ids[0] && i.Display == "Family contract test" }) {
		t.Errorf("%+v %v", one, err)
	}
	if err := c.RemoveItems(ctx, ids); err != nil {
		t.Fatal(err)
	}
}
