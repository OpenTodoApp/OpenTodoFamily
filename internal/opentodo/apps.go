package opentodo

import (
	"context"
	"net/http"
	"regexp"
	"strings"
	"unicode/utf8"
)

// App is one of a person's apps of the family, as their OpenTodo lists them.
type App struct {
	App string `json:"app"`
	URL string `json:"url"`
}

// Apps lists the caller's apps; an OpenTodo without the list refuses with status 404.
func (c *Caller) Apps(ctx context.Context) ([]App, error) {
	var got struct{ Apps []App }
	_, err := c.do(ctx, http.MethodGet, "/apps", nil, nil, &got)
	return got.Apps, err
}

// PutApp puts the app that this token belongs to on the list, or brings its address up to date, and returns the list.
func (c *Caller) PutApp(ctx context.Context, a App) ([]App, error) {
	var got struct{ Apps []App }
	_, err := c.do(ctx, http.MethodPut, "/apps/self", nil, a, &got)
	return got.Apps, err
}

// RemoveApp takes the app that this token belongs to off the list.
func (c *Caller) RemoveApp(ctx context.Context) error {
	_, err := c.do(ctx, http.MethodDelete, "/apps/self", nil, nil, nil)
	return err
}

// The same rules as OpenTodo's internal/sync/apps.go.
var (
	appName = regexp.MustCompile(`^[a-z]{1,32}$`)
	appURL  = regexp.MustCompile(`^(?i:(https?)://([\p{L}\p{N}._-]+|\[[0-9a-f:.]+\])(:[0-9]{1,5})?)(/[^\p{C}\p{Z}?#\\]*)?$`)
)

// Clean is the app with its address as the list has it. An app or an address that the list may not have, such as one that
// begins with javascript:, is not ok and never becomes a link.
func (a App) Clean() (clean App, ok bool) {
	m := appURL.FindStringSubmatchIndex(a.URL)
	if m == nil || utf8.RuneCountInString(a.URL) > 500 || !appName.MatchString(a.App) {
		return App{}, false
	}
	path := len(a.URL)
	if m[8] >= 0 {
		path = m[8]
	}
	return App{a.App, strings.ToLower(a.URL[:path]) + strings.TrimRight(a.URL[path:], "/")}, true
}
