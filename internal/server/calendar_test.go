package server

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func TestTheCalendarOverHTTP(t *testing.T) {
	ot := opentodotest.Start(t)
	s, _ := newServerFor(t, ot.URL)
	s.Now, s.home.Now = time.Now, time.Now
	setupCode, err := s.SetupCode(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	var open struct{ Setup string }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "email": ot.Ari.Email, "password": opentodotest.Password})), &open)
	decode(t, ask(s, "POST", "/api/setup/finish", js(map[string]any{"setup": open.Setup, "workspace": ot.WorkspaceID, "lang": "en", "people": []string{}})), &struct{}{})
	tablet := onDevice(t, s, ot.Ari, "", true)
	act := func(id string, change ...func(*http.Request)) *httptest.ResponseRecorder {
		return ask(s, "POST", "/api/actions", js(map[string]any{"id": id, "type": "addAppointment", "appointment": map[string]any{
			"title": "Boiler check", "day": time.Now().AddDate(0, 0, 3).Format(time.DateOnly), "time": "09:00", "people": []string{},
		}}), change...)
	}

	if got := act("boiler-check-1"); got.Code != http.StatusUnauthorized {
		t.Errorf("signed out: %d %s", got.Code, got.Body)
	}
	for range 2 { // the second is the same tap, sent again
		var h household.Household
		decode(t, act("boiler-check-2", tablet), &h)
		if len(h.Appointments) != 1 {
			t.Errorf("appointments: %+v", h.Appointments)
		}
	}

	month := "/api/calendar/" + time.Now().Format(time.DateOnly)
	if got := ask(s, "GET", month, ""); got.Code != http.StatusUnauthorized {
		t.Errorf("a stranger: %d %s", got.Code, got.Body)
	}
	if got := ask(s, "GET", month, "", tablet); got.Code != http.StatusOK {
		t.Errorf("the tablet: %d %s", got.Code, got.Body)
	}
	if got := ask(s, "GET", "/api/calendar/2026-02-30", "", tablet); got.Code != http.StatusBadRequest {
		t.Errorf("no such day: %d %s", got.Code, got.Body)
	}
}
