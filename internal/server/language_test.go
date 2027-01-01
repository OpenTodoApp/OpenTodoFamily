package server

import (
	"net/http"
	"strings"
	"testing"
)

func TestTheLanguageIsRemembered(t *testing.T) {
	s, _ := newServer(t)
	phone := as(t, s, ari)
	says := func(who func(*http.Request), lang string) {
		t.Helper()
		if got := ask(s, "GET", "/api/status", "", who); !strings.Contains(got.Body.String(), `"lang":"`+lang+`"`) {
			t.Errorf("want %q: %s", lang, got.Body)
		}
	}
	says(phone, "")
	if got := ask(s, "PUT", "/api/language", `{"lang":"de"}`, phone); got.Code != http.StatusOK {
		t.Fatal(got.Body)
	}
	says(phone, "de")
	says(as(t, s, ari), "de") // another sign-in of the same person
	for _, bad := range []string{`{"lang":"xx"}`, `{"lang":""}`, `{}`} {
		if got := ask(s, "PUT", "/api/language", bad, phone); got.Code != http.StatusBadRequest {
			t.Errorf("%s: %d", bad, got.Code)
		}
	}
	if got := ask(s, "PUT", "/api/language", `{"lang":"it"}`); got.Code != http.StatusUnauthorized {
		t.Error(got.Code)
	}
	tablet := as(t, s, ari)
	if got := ask(s, "POST", "/api/device/shared", "{}", tablet); got.Code != http.StatusOK {
		t.Fatal(got.Body)
	}
	if got := ask(s, "PUT", "/api/language", `{"lang":"it"}`, tablet); got.Code != http.StatusForbidden {
		t.Error(got.Code)
	}
	says(phone, "de")
}
