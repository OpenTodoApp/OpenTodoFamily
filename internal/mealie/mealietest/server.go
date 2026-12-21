// Package mealietest is a small Mealie for tests: the few routes Family uses, with the shapes Mealie v3 answers.
package mealietest

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"slices"
	"strings"
	"sync"
	"testing"
)

// Key is the one key this Mealie accepts.
const Key = "mealie-test-key"

// Recipe is one recipe, as a person writes it in Mealie.
type Recipe struct {
	Name, Slug  string
	Ingredients []string
	// Steps are "title|text", or only the text.
	Steps []string
}

// Entry is a planned meal: a recipe by its slug, or a title of its own.
type Entry struct {
	Date, Type, Recipe, Title string
}

// Item is a thing on a shopping list.
type Item struct {
	ID, List, Note string
	Checked        bool
}

// Server is the fake Mealie. Lock it to change what it has.
type Server struct {
	*httptest.Server
	sync.Mutex
	Recipes []Recipe
	Plan    []Entry
	Lists   map[string]string // name by id
	Items   []Item
	down    int // calls that are answered still, or -1 for all

	made int
}

// Start runs a Mealie until the test ends.
func Start(t *testing.T) *Server {
	s := &Server{Lists: map[string]string{"l1": "Groceries"}, down: -1}
	s.Server = httptest.NewServer(http.HandlerFunc(s.serve))
	t.Cleanup(s.Close)
	return s
}

// URL is the address of this Mealie.
func (s *Server) URL() *url.URL {
	u, _ := url.Parse(s.Server.URL)
	return u
}

func (s *Server) serve(w http.ResponseWriter, r *http.Request) {
	s.Lock()
	defer s.Unlock()
	if s.down == 0 {
		http.Error(w, "down", http.StatusBadGateway)
		return
	}
	if s.down > 0 {
		s.down--
	}
	answer := func(v any) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(v)
	}
	pageOf := func(items any) map[string]any {
		return map[string]any{"page": 1, "per_page": -1, "total_pages": 1, "items": items}
	}
	if r.URL.Path == "/api/app/about" {
		answer(map[string]any{"version": "v3.33.0", "production": true})
		return
	}
	if r.Header.Get("Authorization") != "Bearer "+Key {
		http.Error(w, `{"detail":"Could not validate credentials"}`, http.StatusUnauthorized)
		return
	}
	path := r.URL.Path
	switch {
	case path == "/api/users/self":
		answer(map[string]any{"fullName": "Change Me", "groupSlug": "home"})
	case path == "/api/recipes":
		items := []map[string]any{}
		for i, c := range s.Recipes {
			items = append(items, map[string]any{"id": fmt.Sprint("r", i), "slug": c.Slug, "name": c.Name})
		}
		answer(pageOf(items))
	case strings.HasPrefix(path, "/api/recipes/"):
		i := slices.IndexFunc(s.Recipes, func(c Recipe) bool { return c.Slug == strings.TrimPrefix(path, "/api/recipes/") })
		if i < 0 {
			http.NotFound(w, r)
			return
		}
		c := s.Recipes[i]
		ingredients, steps := []map[string]any{}, []map[string]any{}
		for _, line := range c.Ingredients {
			ingredients = append(ingredients, map[string]any{"note": line, "display": line, "quantity": 0})
		}
		for _, step := range c.Steps {
			title, text, ok := strings.Cut(step, "|")
			if !ok {
				title, text = "", step
			}
			steps = append(steps, map[string]any{"title": title, "text": text})
		}
		answer(map[string]any{"id": fmt.Sprint("r", i), "slug": c.Slug, "name": c.Name, "recipeIngredient": ingredients, "recipeInstructions": steps})
	case path == "/api/households/mealplans":
		from, to := r.URL.Query().Get("start_date"), r.URL.Query().Get("end_date")
		items := []map[string]any{}
		for i, e := range s.Plan {
			if e.Date < from || e.Date > to {
				continue
			}
			entry := map[string]any{"id": i + 1, "date": e.Date, "entryType": e.Type, "title": e.Title, "text": "", "position": i, "recipe": nil}
			if j := slices.IndexFunc(s.Recipes, func(c Recipe) bool { return c.Slug == e.Recipe }); j >= 0 {
				entry["recipe"] = map[string]any{"slug": e.Recipe, "name": s.Recipes[j].Name}
			}
			items = append(items, entry)
		}
		answer(pageOf(items))
	case path == "/api/households/shopping/lists":
		items := []map[string]any{}
		for id, name := range s.Lists {
			items = append(items, map[string]any{"id": id, "name": name, "listItems": []any{}})
		}
		answer(pageOf(items))
	case strings.HasPrefix(path, "/api/households/shopping/lists/"):
		id := strings.TrimPrefix(path, "/api/households/shopping/lists/")
		if _, ok := s.Lists[id]; !ok {
			http.NotFound(w, r)
			return
		}
		items := []map[string]any{}
		for _, i := range s.Items {
			if i.List == id {
				items = append(items, map[string]any{"id": i.ID, "note": i.Note, "display": i.Note, "checked": i.Checked})
			}
		}
		answer(map[string]any{"id": id, "name": s.Lists[id], "listItems": items})
	case path == "/api/households/shopping/items/create-bulk" && r.Method == http.MethodPost:
		var in []struct {
			List string `json:"shoppingListId"`
			Note string `json:"note"`
		}
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			http.Error(w, err.Error(), http.StatusUnprocessableEntity)
			return
		}
		created := []map[string]any{}
		for _, i := range in {
			s.made++
			item := Item{ID: fmt.Sprint("i", s.made), List: i.List, Note: i.Note}
			s.Items = append(s.Items, item)
			created = append(created, map[string]any{"id": item.ID, "note": item.Note, "display": item.Note})
		}
		answer(map[string]any{"createdItems": created, "updatedItems": []any{}, "deletedItems": []any{}})
	case path == "/api/households/shopping/items" && r.Method == http.MethodDelete:
		ids := r.URL.Query()["ids"]
		s.Items = slices.DeleteFunc(s.Items, func(i Item) bool { return slices.Contains(ids, i.ID) })
		answer(map[string]any{"message": "", "error": false})
	default:
		http.NotFound(w, r)
	}
}

// FailAfter answers n more calls and then none, or with -1 every call again.
func (s *Server) FailAfter(n int) {
	s.Lock()
	defer s.Unlock()
	s.down = n
}

// Notes are the lines on a list, the ticked ones with a tick.
func (s *Server) Notes(list string) []string {
	s.Lock()
	defer s.Unlock()
	all := []string{}
	for _, i := range s.Items {
		if i.List == list {
			if i.Checked {
				all = append(all, "✓"+i.Note)
			} else {
				all = append(all, i.Note)
			}
		}
	}
	return all
}
