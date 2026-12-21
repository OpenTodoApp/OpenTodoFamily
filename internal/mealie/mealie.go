// Package mealie is the one place that knows Mealie's API: the few calls Family makes to the Mealie a home connects, as
// Mealie v3 answers them.
package mealie

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

var (
	// ErrAddress says that an address has the wrong form.
	ErrAddress = errors.New("must be an address such as https://mealie.example.com")
	// ErrUnreachable says that no usable answer came, or that it was not Mealie's. A change may or may not have happened.
	ErrUnreachable = errors.New("mealie cannot be reached")
	// ErrRefused says that Mealie does not accept the key, or not for this.
	ErrRefused = errors.New("mealie refuses the key")
)

// maxAnswer is far more than the recipes of a large household.
const maxAnswer = 32 << 20

// Client talks to one Mealie with one key, and to no other address.
type Client struct {
	base *url.URL
	key  string
	http *http.Client
}

// ParseAddress reads the address of a Mealie, which may be in a folder of its host.
func ParseAddress(value string) (*url.URL, error) {
	u, err := url.Parse(strings.TrimRight(strings.TrimSpace(value), "/"))
	if err != nil || u.Hostname() == "" || (u.Scheme != "https" && u.Scheme != "http") || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return nil, ErrAddress
	}
	return u, nil
}

// New makes a client for the Mealie at base.
func New(base *url.URL, key string) *Client {
	return &Client{base: base, key: key, http: &http.Client{
		Timeout: 20 * time.Second,
		// A redirect could lead the key to another server, so none is followed.
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}
}

// Base is the address of this Mealie.
func (c *Client) Base() *url.URL { return c.base }

func (c *Client) do(ctx context.Context, method, path string, query url.Values, body, into any) error {
	var payload io.Reader
	if body != nil {
		text, err := json.Marshal(body)
		if err != nil {
			return err
		}
		payload = bytes.NewReader(text)
	}
	u := c.base.JoinPath(path)
	u.RawQuery = query.Encode()
	r, err := http.NewRequestWithContext(ctx, method, u.String(), payload)
	if err != nil {
		return err
	}
	r.Header.Set("Accept", "application/json")
	if body != nil {
		r.Header.Set("Content-Type", "application/json")
	}
	if c.key != "" {
		r.Header.Set("Authorization", "Bearer "+c.key)
	}
	answer, err := c.http.Do(r)
	if err != nil {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		return fmt.Errorf("%w: %s %s: %w", ErrUnreachable, method, path, err)
	}
	defer func() { _ = answer.Body.Close() }()
	content, err := io.ReadAll(io.LimitReader(answer.Body, maxAnswer))
	switch {
	case err != nil:
		return fmt.Errorf("%w: %s %s: %w", ErrUnreachable, method, path, err)
	case answer.StatusCode == http.StatusUnauthorized || answer.StatusCode == http.StatusForbidden:
		return fmt.Errorf("%w: %s %s: status %d", ErrRefused, method, path, answer.StatusCode)
	case answer.StatusCode >= 300:
		return fmt.Errorf("%w: %s %s: status %d", ErrUnreachable, method, path, answer.StatusCode)
	}
	if into != nil {
		if err := json.Unmarshal(content, into); err != nil {
			return fmt.Errorf("%w: %s %s: not the answer of a Mealie", ErrUnreachable, method, path)
		}
	}
	return nil
}

// page is how Mealie answers a list.
type page[T any] struct {
	Items      []T `json:"items"`
	TotalPages int `json:"total_pages"`
}

// all reads every page of a list.
func all[T any](ctx context.Context, c *Client, path string, query url.Values) ([]T, error) {
	var found []T
	for n := 1; ; n++ {
		q := url.Values{"page": {strconv.Itoa(n)}, "perPage": {"100"}}
		for k, v := range query {
			q[k] = v
		}
		var got page[T]
		if err := c.do(ctx, http.MethodGet, path, q, nil, &got); err != nil {
			return nil, err
		}
		found = append(found, got.Items...)
		if n >= got.TotalPages || len(got.Items) == 0 {
			return found, nil
		}
	}
}

// Version asks which Mealie it is, such as "v3.33.0". It needs no key, and fails when the address is not a Mealie's.
func (c *Client) Version(ctx context.Context) (string, error) {
	var about struct {
		Version *string `json:"version"`
	}
	if err := c.do(ctx, http.MethodGet, "/api/app/about", nil, nil, &about); err != nil {
		return "", err
	}
	if about.Version == nil {
		return "", fmt.Errorf("%w: no version in its answer", ErrUnreachable)
	}
	return *about.Version, nil
}

// User is whose key it is, and the group whose recipes it reads.
type User struct {
	Name      string `json:"fullName"`
	GroupSlug string `json:"groupSlug"`
}

// Self says whether the key is accepted, and whose it is.
func (c *Client) Self(ctx context.Context) (*User, error) {
	var u User
	if err := c.do(ctx, http.MethodGet, "/api/users/self", nil, nil, &u); err != nil {
		return nil, err
	}
	return &u, nil
}

// RecipeLink is a recipe in a list: enough to find it again.
type RecipeLink struct {
	ID   string `json:"id"`
	Slug string `json:"slug"`
	Name string `json:"name"`
}

// Recipes lists every recipe the key can see.
func (c *Client) Recipes(ctx context.Context) ([]RecipeLink, error) {
	return all[RecipeLink](ctx, c, "/api/recipes", url.Values{"orderBy": {"name"}, "orderDirection": {"asc"}})
}

// Recipe is one recipe with what it takes and how it is made.
type Recipe struct {
	RecipeLink
	Ingredients []struct {
		Display string `json:"display"`
		Note    string `json:"note"`
	} `json:"recipeIngredient"`
	Instructions []struct {
		Title string `json:"title"`
		Text  string `json:"text"`
	} `json:"recipeInstructions"`
}

// Recipe reads one recipe by its slug.
func (c *Client) Recipe(ctx context.Context, slug string) (*Recipe, error) {
	var r Recipe
	if err := c.do(ctx, http.MethodGet, "/api/recipes/"+url.PathEscape(slug), nil, nil, &r); err != nil {
		return nil, err
	}
	return &r, nil
}

// RecipeURL is where a person opens a recipe in Mealie.
func (c *Client) RecipeURL(groupSlug, slug string) string {
	return c.base.JoinPath("g", groupSlug, "r", slug).String()
}

// PlanEntry is one meal of Mealie's meal plan: a recipe, or a title of its own.
type PlanEntry struct {
	ID       int    `json:"id"`
	Date     string `json:"date"`
	Type     string `json:"entryType"` // breakfast, lunch, dinner, side, snack, drink, dessert
	Title    string `json:"title"`
	Position int    `json:"position"`
	Recipe   *struct {
		Slug string `json:"slug"`
		Name string `json:"name"`
	} `json:"recipe"`
}

// Dish is what the entry says there is to eat.
func (e PlanEntry) Dish() string {
	if e.Recipe != nil && strings.TrimSpace(e.Recipe.Name) != "" {
		return strings.TrimSpace(e.Recipe.Name)
	}
	return strings.TrimSpace(e.Title)
}

// MealPlan lists the household's planned meals from one day to another, both included.
func (c *Client) MealPlan(ctx context.Context, from, to string) ([]PlanEntry, error) {
	return all[PlanEntry](ctx, c, "/api/households/mealplans", url.Values{"start_date": {from}, "end_date": {to}})
}

// ShoppingList is one of the household's lists.
type ShoppingList struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Items []Item `json:"listItems,omitempty"`
}

// Item is a thing on a shopping list.
type Item struct {
	ID      string `json:"id"`
	Display string `json:"display"`
	Note    string `json:"note"`
	Checked bool   `json:"checked"`
}

// ShoppingLists lists the household's shopping lists, without their items.
func (c *Client) ShoppingLists(ctx context.Context) ([]ShoppingList, error) {
	lists, err := all[ShoppingList](ctx, c, "/api/households/shopping/lists", nil)
	for i := range lists {
		lists[i].Items = nil
	}
	return lists, err
}

// ShoppingList reads one list with its items.
func (c *Client) ShoppingList(ctx context.Context, id string) (*ShoppingList, error) {
	var l ShoppingList
	if err := c.do(ctx, http.MethodGet, "/api/households/shopping/lists/"+url.PathEscape(id), nil, nil, &l); err != nil {
		return nil, err
	}
	return &l, nil
}

// AddItems puts lines on a list as notes, and gives the ids of the items it made. Mealie may merge a line into an item
// that is there: that one is not among them.
func (c *Client) AddItems(ctx context.Context, listID string, lines []string) ([]string, error) {
	type create struct {
		ListID   string  `json:"shoppingListId"`
		Note     string  `json:"note"`
		Quantity float64 `json:"quantity"`
	}
	items := []create{}
	for _, l := range lines {
		items = append(items, create{listID, l, 0})
	}
	var got struct {
		Created []Item `json:"createdItems"`
	}
	if err := c.do(ctx, http.MethodPost, "/api/households/shopping/items/create-bulk", nil, items, &got); err != nil {
		return nil, err
	}
	ids := []string{}
	for _, i := range got.Created {
		ids = append(ids, i.ID)
	}
	return ids, nil
}

// RemoveItems deletes items by their ids.
func (c *Client) RemoveItems(ctx context.Context, ids []string) error {
	if len(ids) == 0 {
		return nil
	}
	return c.do(ctx, http.MethodDelete, "/api/households/shopping/items", url.Values{"ids": ids}, nil, nil)
}
