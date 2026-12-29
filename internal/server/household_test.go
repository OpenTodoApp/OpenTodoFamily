package server

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func decode(t *testing.T, w *httptest.ResponseRecorder, into any) {
	t.Helper()
	if w.Code != 200 {
		t.Fatalf("%d %s", w.Code, w.Body)
	}
	if err := json.Unmarshal(w.Body.Bytes(), into); err != nil {
		t.Fatal(err)
	}
}

func TestFromSetupToTheThread(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	s, log := newServerFor(t, ot.URL)
	s.Now, s.home.Now = time.Now, time.Now
	s.pollEvery = 200 * time.Millisecond
	setupCode, err := s.SetupCode(ctx)
	if err != nil || len(setupCode) != 14 {
		t.Fatal(setupCode, err)
	}
	start := func(code string, p opentodotest.Person) *httptest.ResponseRecorder {
		return ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": code, "email": p.Email, "password": opentodotest.Password}))
	}

	t.Run("setup", func(t *testing.T) {
		if got := start("AAAA-BBBB-CCCC", ot.Ari); code(t, got) != "setup_code" {
			t.Error(got.Body)
		}
		if got := ask(s, "POST", "/api/setup/plan", js(map[string]string{"setup": "x", "workspace": ot.WorkspaceID})); code(t, got) != "setup_over" {
			t.Error(got.Body)
		}
		var none, some struct {
			Setup      string
			Workspaces []choice
		}
		decode(t, start(setupCode, ot.Sam), &none)
		if len(none.Workspaces) != 0 {
			t.Errorf("Sam owns %+v", none.Workspaces)
		}
		if got := ask(s, "POST", "/api/setup/finish", js(map[string]string{"setup": none.Setup, "workspace": ot.WorkspaceID})); code(t, got) != "not_owner" {
			t.Error(got.Body)
		}
		decode(t, start(strings.ToLower(setupCode), ot.Ari), &some)
		if len(some.Workspaces) != 1 || some.Workspaces[0].ID != ot.WorkspaceID {
			t.Fatalf("%+v", some)
		}
		own, err := ot.Ari.Session.CreateProject(ctx, opentodo.Project{Name: "shopping", WorkspaceID: ot.WorkspaceID})
		if err != nil {
			t.Fatal(err)
		}
		in := map[string]any{"setup": some.Setup, "workspace": ot.WorkspaceID, "lang": "en"}
		var plan struct{ Lists []household.Planned }
		decode(t, ask(s, "POST", "/api/setup/plan", js(in)), &plan)
		if len(plan.Lists) != 4 || plan.Lists[2].Existing != own.ID || plan.Lists[0].Existing != "" {
			t.Fatalf("%+v", plan)
		}
		in["use"], in["device"] = map[string]string{"shopping": own.ID}, "Phone"
		done := ask(s, "POST", "/api/setup/finish", js(in))
		if done.Code != 200 || len(done.Result().Cookies()) != 1 {
			t.Fatal(done.Body)
		}
		var h household.Household
		decode(t, ask(s, "GET", "/api/household", "", cookieOf(done)), &h)
		if len(h.Aisles) != 9 || len(h.People) != 2 || len(h.Missing) != 0 {
			t.Errorf("%+v", h)
		}
		if c, err := s.SetupCode(ctx); c != "" || err != nil {
			t.Error("there is still a code", c, err)
		}
		if got := start("", ot.Sam); code(t, got) != "not_owner" {
			t.Error(got.Body)
		}
		if got := start("", ot.Ari); got.Code != 200 {
			t.Error("the owner cannot repair it:", got.Body)
		}
	})

	enter := func(t *testing.T, p opentodotest.Person, shared bool) func(*http.Request) {
		t.Helper()
		return onDevice(t, s, p, "", shared)
	}
	tablet, phone := enter(t, ot.Ari, true), enter(t, ot.Sam, false)
	n := 0
	act := func(who func(*http.Request), a map[string]any) *httptest.ResponseRecorder {
		n++
		if a["id"] == nil {
			a["id"] = fmt.Sprintf("action-%d", n)
		}
		return ask(s, "POST", "/api/actions", js(a), who)
	}
	today := time.Now().Format(time.DateOnly)

	t.Run("actions and undo", func(t *testing.T) {
		var h household.Household
		add := map[string]any{"id": "same-action", "type": "addChore", "input": map[string]any{"title": "Dishes", "day": today, "repeat": map[string]any{"days": 1, "from": "fixed"}}}
		decode(t, act(phone, add), &h)
		decode(t, act(phone, add), &h) // sent again
		if len(h.Chores) != 1 {
			t.Fatalf("%+v", h.Chores)
		}
		dishes := h.Chores[0].ID
		decode(t, act(phone, map[string]any{"id": "tick-dishes", "type": "tick", "chore": dishes, "day": today, "person": ot.Sam.ID}), &h)
		if len(h.Completions) != 1 || *h.Completions[0].PersonID != ot.Sam.ID {
			t.Fatalf("%+v", h.Completions)
		}
		if got := ask(s, "POST", "/api/undo", `{"id":"tick-dishes"}`, tablet); code(t, got) != "too_late" {
			t.Error("someone else undid it:", got.Body)
		}
		h = household.Household{}
		decode(t, ask(s, "POST", "/api/undo", `{"id":"tick-dishes"}`, phone), &h)
		if len(h.Completions) != 0 || h.Chores[0].Day != today {
			t.Errorf("%+v", h)
		}
		if got := ask(s, "POST", "/api/undo", `{"id":"tick-dishes"}`, phone); code(t, got) != "too_late" {
			t.Error(got.Body)
		}
		for body, want := range map[string]string{
			`{"id":"x","type":"tick"}`:                      "unclear",
			`{"id":"unknown-type","type":"drop"}`:           "unclear",
			`{"id":"no-such-chore","type":"removeChore"}`:   "not_found",
			`{"id":"no-name-here","type":"addPerson"}`:      "empty",
			`{"id":"own-words-1","type":"take","secret":1}`: "unclear",
		} {
			if got := ask(s, "POST", "/api/actions", body, phone); code(t, got) != want {
				t.Errorf("%s: %s", body, got.Body)
			}
		}
	})

	t.Run("the shared screen changes neither people nor areas", func(t *testing.T) {
		for _, kind := range []string{"addRooms", "changeArea", "removeArea", "hold", "pass", "takeBack", "addPerson", "changePerson", "removePerson", "addRole", "changeRole", "removeRole", "giveRole", "setLook"} {
			if got := act(tablet, map[string]any{"type": kind, "name": "X"}); code(t, got) != "not_here" {
				t.Errorf("%s: %s", kind, got.Body)
			}
		}
	})

	t.Run("signing in on a second device leaves the first one in", func(t *testing.T) {
		ctx, leave := context.WithCancel(ctx)
		running := make(chan struct{})
		go func() { defer close(running); s.Run(ctx) }()
		defer func() { leave(); <-running }()
		open := httptest.NewServer(s)
		defer open.Close()
		r, _ := http.NewRequestWithContext(ctx, "GET", open.URL+"/api/events", nil)
		phone(r)
		r.Host = s.PublicURL.Host
		stream, err := http.DefaultClient.Do(r)
		if err != nil || stream.StatusCode != 200 {
			t.Fatal(stream, err)
		}
		defer func() { _ = stream.Body.Close() }()
		second := enter(t, ot.Sam, false) // replaces the token that the open stream began with
		time.Sleep(5 * s.pollEvery)
		for name, who := range map[string]func(*http.Request){"first": phone, "second": second} {
			if got := ask(s, "GET", "/api/household", "", who); got.Code != 200 {
				t.Errorf("the %s device is out: %s", name, got.Body)
			}
		}
	})

	t.Run("the tablet follows", func(t *testing.T) {
		running, stop := context.WithCancel(ctx)
		defer stop()
		go s.Run(running)
		front := httptest.NewServer(s)
		defer front.Close()
		defer s.Close()
		r, _ := http.NewRequestWithContext(running, "GET", front.URL+"/api/events", nil)
		tablet(r)
		answer, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		defer func() { _ = answer.Body.Close() }()
		lines := make(chan string, 10)
		go func() {
			for scan := bufio.NewScanner(answer.Body); scan.Scan(); {
				if scan.Text() != "" {
					lines <- scan.Text()
				}
			}
			close(lines)
		}()
		wait := func(what string) {
			t.Helper()
			select {
			case line := <-lines:
				if line != "data: changed" {
					t.Errorf("%s: %q", what, line)
				}
			case <-time.After(2 * time.Second):
				t.Errorf("%s: no news", what)
			}
		}
		wait("on opening")
		var h household.Household
		decode(t, ask(s, "GET", "/api/household", "", tablet), &h)
		decode(t, ask(s, "GET", "/api/household", "", phone), &h)
		chore := h.Chores[0].ID
		decode(t, act(phone, map[string]any{"type": "take", "chore": chore, "person": ot.Sam.ID}), &h)
		wait("a chore taken on the phone")
		time.Sleep(500 * time.Millisecond) // a poll has seen the household as it is
		for len(lines) > 0 {
			<-lines
		}
		sam, _ := ot.Token(t, ot.Sam)
		if task, err := sam.PatchTask(ctx, chore, map[string]any{"completed_at": time.Now().UnixMilli()}); err != nil || task.ID == "" {
			t.Fatal(err)
		}
		wait("the chore ticked in OpenTodo")
		decode(t, ask(s, "GET", "/api/household", "", tablet), &h)
		if len(h.Completions) != 1 || *h.Completions[0].PersonID != ot.Sam.ID {
			t.Errorf("%+v", h.Completions)
		}
		if n := len(s.live.looking()); n != 1 {
			t.Errorf("%d people looking", n)
		}
		s.Close()
		for range lines {
		}
		for i := 0; len(s.live.looking()) > 0; i++ {
			if i > 100 {
				t.Fatal("it still polls for nobody")
			}
			time.Sleep(10 * time.Millisecond)
		}
	})

	t.Run("a surprise", func(t *testing.T) {
		aris := enter(t, ot.Ari, false)
		share := func(who func(*http.Request), path string, in map[string]any) *httptest.ResponseRecorder {
			return ask(s, "POST", path, js(in), who)
		}
		lists := func(who func(*http.Request)) string {
			var h household.Household
			decode(t, ask(s, "GET", "/api/household", "", who), &h)
			names := []string{}
			for _, l := range h.Lists {
				names = append(names, l.Name)
			}
			return strings.Join(names, ", ")
		}
		// What Ari's devices were shown last; they are woken only when it changes.
		s.live.devices = map[chan struct{}]*visitor{}
		news := map[string]chan struct{}{}
		for name, who := range map[string]func(*http.Request){"ari": aris, "sam": phone, "tablet": tablet} {
			r := httptest.NewRequest("GET", "/", nil)
			who(r)
			c, _ := r.Cookie(s.cookieName())
			signIn, person, err := s.Store.Find(ctx, c.Value, s.Now())
			if err != nil {
				t.Fatal(err)
			}
			channel, leave := s.live.join(&visitor{signIn, person})
			defer leave()
			news[name] = channel
			lists(who)
		}
		woken := func() string {
			s.poll(ctx)
			names := []string{}
			for _, name := range []string{"ari", "sam", "tablet"} {
				select {
				case <-news[name]:
					names = append(names, name)
				default:
				}
			}
			return strings.Join(names, " ")
		}
		woken()

		var h household.Household
		decode(t, act(phone, map[string]any{"type": "addList", "name": "Present for Ari", "with": []string{}, "everyone": false}), &h)
		id := h.Lists[0].ID
		if got := woken(); got != "sam" {
			t.Errorf("a new list woke %q", got)
		}
		decode(t, act(phone, map[string]any{"type": "addToList", "list": id, "entries": []map[string]string{{"name": "Book"}}}), &h)
		item := h.Lists[0].Items[0].ID
		decode(t, act(phone, map[string]any{"type": "tickItem", "item": item, "on": true}), &h)
		if got := woken(); got != "sam" {
			t.Errorf("a tick woke %q", got)
		}
		for name, who := range map[string]func(*http.Request){"ari": aris, "tablet": tablet} {
			if got := ask(s, "GET", "/api/household", "", who); strings.Contains(got.Body.String(), "Present") || strings.Contains(got.Body.String(), id) {
				t.Errorf("%s sees it: %s", name, got.Body)
			}
			for _, a := range []map[string]any{
				{"type": "addToList", "entries": []map[string]string{{"name": "X"}}}, {"type": "tickItem", "item": item}, {"type": "claimItem", "item": item}, {"type": "removeItem", "item": item},
				{"type": "renameItem", "item": item, "name": "X"},
			} {
				answers := []string{}
				for _, list := range []string{id, "00000000-0000-4000-8000-000000000000"} {
					a["id"], a["list"] = nil, list
					if a["item"] != nil && list != id {
						a["item"] = list
					}
					answers = append(answers, act(who, a).Body.String())
				}
				if answers[0] != answers[1] || !strings.Contains(answers[0], "not_found") {
					t.Errorf("%s, %s: %v", name, a["type"], answers)
				}
			}
		}

		in := map[string]any{"id": "share-list-1", "list": id, "everyone": true}
		if got := share(phone, "/api/lists/share", in); code(t, got) != "password_needed" {
			t.Error(got.Body)
		}
		in["password"] = "wrong-password-1"
		if got := share(phone, "/api/lists/share", in); got.Code != 401 || code(t, got) != "no_match" || lists(aris) != "" {
			t.Error(got.Body)
		}
		in["password"] = opentodotest.Password
		if got := share(tablet, "/api/lists/share", in); code(t, got) != "not_here" {
			t.Error(got.Body)
		}
		if got := share(aris, "/api/lists/share", in); code(t, got) != "not_found" {
			t.Error(got.Body)
		}
		sam := ot.Sam
		secret := ot.EnableSecondFactor(t, &sam, totp)
		var asked struct{ Challenge string }
		decode(t, share(phone, "/api/lists/share", in), &asked)
		if asked.Challenge == "" || lists(aris) != "" {
			t.Fatal("shared without the second factor")
		}
		in["password"], in["challenge"], in["code"] = "", asked.Challenge, totp(secret, time.Now().Add(30*time.Second))
		decode(t, share(phone, "/api/lists/share", in), &h)
		if lists(aris) != "Present for Ari" || lists(tablet) != "Present for Ari" || !h.Lists[0].Everyone {
			t.Errorf("%+v", h.Lists)
		}
		if got := act(tablet, map[string]any{"type": "removeList", "list": id}); code(t, got) != "not_here" {
			t.Error(got.Body)
		}
		if got := act(aris, map[string]any{"type": "removeList", "list": id}); code(t, got) != "not_yours" {
			t.Error(got.Body)
		}
		decode(t, act(phone, map[string]any{"type": "removeList", "list": id}), &h)
	})

	t.Run("OpenTodo is down", func(t *testing.T) {
		works := s.openTodo
		defer func() { s.openTodo = works }()
		s.openTodo = opentodo.New(&url.URL{Scheme: "http", Host: "127.0.0.1:1"})
		for _, got := range []*httptest.ResponseRecorder{
			ask(s, "GET", "/api/household", "", phone), act(phone, map[string]any{"type": "tickItem", "item": "x", "on": true}),
		} {
			if got.Code != http.StatusBadGateway || code(t, got) != "unreachable" || strings.Contains(got.Body.String(), "127.0.0.1") {
				t.Error(got.Code, got.Body)
			}
		}
	})

	for _, planted := range []string{opentodotest.Password, "otw_", setupCode} {
		if strings.Contains(log.String(), planted) {
			t.Errorf("the log holds %q", planted)
		}
	}
}

// onDevice signs a person in, and makes the device a screen for the whole home when shared.
func onDevice(t *testing.T, s *Server, p opentodotest.Person, name string, shared bool) func(*http.Request) {
	t.Helper()
	got := ask(s, "POST", "/api/sign-in", js(map[string]any{"email": p.Email, "password": opentodotest.Password, "device": name}))
	if got.Code != http.StatusOK {
		t.Fatal(got.Body)
	}
	who := cookieOf(got)
	if shared {
		if got := ask(s, "POST", "/api/device/shared", "{}", who); got.Code != http.StatusOK {
			t.Fatal(got.Body)
		}
	}
	return who
}
