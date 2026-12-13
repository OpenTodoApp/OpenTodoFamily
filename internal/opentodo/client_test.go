package opentodo

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
)

func clientFor(t *testing.T, h http.HandlerFunc) *Client {
	t.Helper()
	s := httptest.NewServer(h)
	t.Cleanup(s.Close)
	u, _ := url.Parse(s.URL)
	return New(u)
}

func TestRedirectIsNotFollowed(t *testing.T) {
	reached := false
	elsewhere := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) { reached = true }))
	defer elsewhere.Close()
	c := clientFor(t, func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, elsewhere.URL, http.StatusTemporaryRedirect)
	})
	if _, err := c.WithToken("otw_x").Projects(context.Background()); err == nil {
		t.Error("a redirect passed for an answer")
	}
	if _, err := c.SignIn(context.Background(), "a@example.com", "password"); err == nil {
		t.Error("a redirect passed for a sign-in")
	}
	if reached {
		t.Error("the other server was asked")
	}
}

func TestRefusalAndSilenceAreDifferent(t *testing.T) {
	for _, c := range []struct {
		status      int
		body        string
		unreachable bool
	}{
		{403, `{"error":{"code":"token_restricted","message":"no"}}`, false},
		{404, `not json`, false},
		{502, `<html>`, true},
		{200, `<html>a proxy's page`, true},
	} {
		_, err := clientFor(t, func(w http.ResponseWriter, _ *http.Request) {
			w.WriteHeader(c.status)
			_, _ = w.Write([]byte(c.body))
		}).WithToken("otw_secret").Projects(context.Background())
		if err == nil || errors.Is(err, ErrUnreachable) != c.unreachable || (!c.unreachable && !IsStatus(err, c.status)) {
			t.Errorf("%d: %v", c.status, err)
		}
		if strings.Contains(err.Error(), "otw_secret") {
			t.Errorf("the error holds the token: %v", err)
		}
	}
	gone := httptest.NewServer(nil)
	u, _ := url.Parse(gone.URL)
	gone.Close()
	if _, err := New(u).WithToken("x").Projects(context.Background()); !errors.Is(err, ErrUnreachable) {
		t.Errorf("a server that is down: %v", err)
	}
}
