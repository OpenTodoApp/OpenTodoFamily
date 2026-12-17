package server

import (
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/hkdf"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/push"
)

// browsers is a push service with the browsers behind it, which read what they get.
type browsers struct {
	*testing.T
	url    string
	status atomic.Int64
	got    chan string // "name: kind"
	texts  chan string
	keys   map[string]*ecdh.PrivateKey
}

const browserAuth = "0123456789abcdef"

func startBrowsers(t *testing.T) *browsers {
	b := &browsers{T: t, got: make(chan string, 20), texts: make(chan string, 20), keys: map[string]*ecdh.PrivateKey{}}
	b.status.Store(http.StatusCreated)
	service := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		status := int(b.status.Load())
		if body, err := io.ReadAll(r.Body); err == nil && status == http.StatusCreated {
			name := strings.TrimPrefix(r.URL.Path, "/")
			text := b.open(b.keys[name], body)
			var n notice
			if err := json.Unmarshal(text, &n); err != nil {
				b.Errorf("%q: %v", text, err)
			}
			b.texts <- string(text)
			b.got <- name + ": " + n.Kind
		}
		w.WriteHeader(status)
	}))
	t.Cleanup(service.Close)
	b.url = service.URL
	return b
}

func (b *browsers) target(name string) push.Target {
	key, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		b.Fatal(err)
	}
	b.keys[name] = key
	enc := base64.RawURLEncoding
	return push.Target{Endpoint: b.url + "/" + name, P256DH: enc.EncodeToString(key.PublicKey().Bytes()), Auth: enc.EncodeToString([]byte(browserAuth))}
}

// open does what a browser does with a message.
func (b *browsers) open(key *ecdh.PrivateKey, body []byte) []byte {
	salt, theirs, sealed := body[:16], body[21:86], body[86:]
	public, err := ecdh.P256().NewPublicKey(theirs)
	if err != nil {
		b.Error(err)
		return nil
	}
	shared, _ := key.ECDH(public)
	secret, _ := hkdf.Key(sha256.New, shared, []byte(browserAuth), "WebPush: info\x00"+string(key.PublicKey().Bytes())+string(theirs), 32)
	contentKey, _ := hkdf.Key(sha256.New, secret, salt, "Content-Encoding: aes128gcm\x00", 16)
	nonce, _ := hkdf.Key(sha256.New, secret, salt, "Content-Encoding: nonce\x00", 12)
	block, _ := aes.NewCipher(contentKey)
	aead, _ := cipher.NewGCM(block)
	text, err := aead.Open(nil, nonce, sealed, nil)
	if err != nil {
		b.Error(err)
		return nil
	}
	return text[:len(text)-1]
}

// expect waits for exactly these messages, in any order, and for none after them.
func (b *browsers) expect(want ...string) {
	b.Helper()
	left := map[string]int{}
	for _, w := range want {
		left[w]++
	}
	quiet := 5 * time.Second
	if len(want) == 0 {
		quiet = 700 * time.Millisecond
	}
	for n := len(want); ; {
		select {
		case got := <-b.got:
			if left[got]--; left[got] < 0 {
				b.Errorf("also told: %s", got)
			}
			if n--; n <= 0 {
				quiet = 700 * time.Millisecond
			}
		case <-time.After(quiet):
			if n > 0 {
				b.Errorf("not all told, missing of %v", left)
			}
			return
		}
	}
}

func TestNotifications(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	s, log := newServerFor(t, ot.URL)
	var ahead atomic.Int64 // how far the clock is moved
	clock := func() time.Time { return time.Now().Add(time.Duration(ahead.Load())) }
	s.Now, s.home.Now, s.tellAfter = clock, clock, 300*time.Millisecond
	if err := s.Store.SetWorkspace(ctx, ot.WorkspaceID); err != nil {
		t.Fatal(err)
	}
	if err := s.home.Prepare(ctx, ot.Ari.Session, ot.WorkspaceID, "en", nil); err != nil {
		t.Fatal(err)
	}
	sender, err := s.pushes(ctx)
	if err != nil {
		t.Fatal(err)
	}
	known := sender.Allowed
	sender.Allowed = func(u *url.URL) bool { return "http://"+u.Host != "http://192.168.1.1" }
	b := startBrowsers(t)

	enter := func(p opentodotest.Person, shared bool) func(*http.Request) {
		t.Helper()
		return onDevice(t, s, p, "", shared)
	}
	tablet, aris, sams := enter(ot.Ari, true), enter(ot.Ari, false), enter(ot.Sam, false)
	choice := func(target push.Target, zone string, hour int) string {
		return js(map[string]any{"endpoint": target.Endpoint, "p256dh": target.P256DH, "auth": target.Auth, "lang": "en", "zone": zone, "hour": hour})
	}
	n := 0
	act := func(who func(*http.Request), a map[string]any) (id string, h household.Household) {
		t.Helper()
		n++
		id = fmt.Sprintf("notify-%d", n)
		a["id"] = id
		for range 2 { // everything is sent twice, as a phone with a bad connection does
			decode(t, ask(s, "POST", "/api/actions", js(a), who), &h)
		}
		return id, h
	}
	ari, sam := b.target("ari"), b.target("sam")

	t.Run("only where it may be", func(t *testing.T) {
		for _, method := range []string{"GET", "PUT"} {
			if got := ask(s, method, "/api/notifications", choice(ari, "UTC", 8), tablet); code(t, got) != "not_here" {
				t.Error(method, got.Body)
			}
		}
		for body, want := range map[string]string{
			choice(ari, "Nowhere/Town", 8): "unclear", choice(ari, "Local", 8): "unclear", choice(ari, "UTC", 24): "unclear", choice(ari, "UTC", -2): "unclear",
			choice(push.Target{Endpoint: "http://192.168.1.1/x", P256DH: ari.P256DH, Auth: ari.Auth}, "UTC", 8): "push_unknown",
		} {
			if got := ask(s, "PUT", "/api/notifications", body, aris); code(t, got) != want {
				t.Error(body, got.Body)
			}
		}
		allowed := sender.Allowed
		sender.Allowed = known
		if got := ask(s, "PUT", "/api/notifications", choice(ari, "UTC", 8), aris); code(t, got) != "push_unknown" {
			t.Error(got.Body)
		}
		sender.Allowed = allowed
		b.expect()
	})

	t.Run("turned on with a first one, or not at all", func(t *testing.T) {
		b.status.Store(500)
		if got := ask(s, "PUT", "/api/notifications", choice(ari, "UTC", -1), aris); code(t, got) != "push_failed" {
			t.Error(got.Body)
		}
		var now struct {
			On   bool
			Key  string
			Hour int
		}
		decode(t, ask(s, "GET", "/api/notifications", "", aris), &now)
		if now.On || now.Key != sender.PublicKey() {
			t.Errorf("%+v", now)
		}
		b.status.Store(http.StatusCreated)
		decode(t, ask(s, "PUT", "/api/notifications", choice(ari, "UTC", 5), aris), &now)
		decode(t, ask(s, "PUT", "/api/notifications", choice(ari, "UTC", -1), aris), &now) // only the hour
		decode(t, ask(s, "PUT", "/api/notifications", choice(sam, "UTC", -1), sams), &now)
		decode(t, ask(s, "GET", "/api/notifications", "", aris), &now)
		if !now.On || now.Hour != -1 {
			t.Errorf("%+v", now)
		}
		b.expect("ari: hello", "sam: hello")
	})

	_, h := act(aris, map[string]any{"type": "addRooms", "rooms": []map[string]any{{"name": "Planted kitchen"}}})
	kitchen := h.Areas[0].ID
	act(sams, map[string]any{"type": "hold", "area": kitchen, "person": ot.Sam.ID, "on": true})
	_, h = act(aris, map[string]any{"type": "addPerson", "name": "Bo", "icon": "turtle", "hue": "teal"})
	bo := h.People[len(h.People)-1].ID
	pass := func(to string) string {
		id, _ := act(sams, map[string]any{"type": "pass", "area": kitchen, "person": to})
		return id
	}

	t.Run("asked and answered", func(t *testing.T) {
		b.expect() // nothing so far was worth it
		pass(ot.Ari.ID)
		b.expect("ari: asked")
		act(aris, map[string]any{"type": "answer", "area": kitchen, "person": ot.Ari.ID, "on": false})
		b.expect("sam: answered")
		pass(bo)
		b.expect() // has no phone here
		act(tablet, map[string]any{"type": "answer", "area": kitchen, "person": bo, "on": false})
		b.expect("sam: answered")
	})

	t.Run("not what is settled already", func(t *testing.T) {
		if got := ask(s, "POST", "/api/undo", js(map[string]string{"id": pass(ot.Ari.ID)}), sams); got.Code != 200 {
			t.Fatal(got.Body)
		}
		b.expect()
		pass(ot.Ari.ID)
		act(sams, map[string]any{"type": "takeBack", "area": kitchen})
		b.expect()
		pass(ot.Ari.ID)
		act(aris, map[string]any{"type": "answer", "area": kitchen, "person": ot.Ari.ID, "on": false})
		b.expect("sam: answered")
	})

	t.Run("once a day, at the hour of the place", func(t *testing.T) {
		rome, err := time.LoadLocation("Europe/Rome")
		if err != nil {
			t.Skip(err)
		}
		at := func(hour, minute int, days int) {
			d := time.Now().In(rome)
			ahead.Store(int64(time.Until(time.Date(d.Year(), d.Month(), d.Day()+days, hour, minute, 0, 0, rome))))
		}
		at(7, 0, 1)
		day := clock().In(rome).Format(time.DateOnly)
		var on struct{ On bool }
		decode(t, ask(s, "PUT", "/api/notifications", choice(ari, "Europe/Rome", 8), aris), &on)
		decode(t, ask(s, "PUT", "/api/notifications", choice(sam, "Europe/Rome", 8), sams), &on)
		_, h := act(sams, map[string]any{"type": "addChore", "input": map[string]any{"title": "Planted dishes", "day": day, "holderId": ot.Sam.ID}})
		dishes := h.Chores[0].ID
		act(sams, map[string]any{"type": "addChore", "input": map[string]any{"title": "Planted bins", "day": day}}) // anyone's
		s.remind(ctx)
		b.expect()
		at(8, 5, 1)
		s.remind(ctx)
		s.remind(ctx)
		b.expect("sam: daily")
		at(9, 0, 1)
		s.remind(ctx)
		b.expect()
		at(8, 0, 2)
		act(sams, map[string]any{"type": "tick", "chore": dishes, "day": day, "person": ot.Sam.ID})
		s.remind(ctx)
		b.expect()

		at(8, 0, 3)
		act(aris, map[string]any{"type": "addChore", "input": map[string]any{"title": "Planted windows", "day": day, "holderId": ot.Ari.ID}})
		there := s.openTodo
		s.openTodo = opentodo.New(&url.URL{Scheme: "http", Host: "127.0.0.1:1"})
		s.remind(ctx)
		b.expect()
		s.openTodo = there
		s.remind(ctx)
		b.expect("ari: daily")

		// Turned on after the hour: the first one is tomorrow's.
		at(8, 30, 4)
		decode(t, ask(s, "PUT", "/api/notifications", choice(ari, "Europe/Rome", 8), aris), &on)
		s.remind(ctx)
		b.expect()
	})

	t.Run("a birthday a week before, and not one's own", func(t *testing.T) {
		decode(t, ask(s, "PUT", "/api/notifications", choice(sam, "UTC", -1), sams), &struct{ On bool }{})
		decode(t, ask(s, "PUT", "/api/notifications", choice(ari, "UTC", 8), aris), &struct{ On bool }{})
		at := func(hour, days int) {
			d := time.Now().UTC()
			ahead.Store(int64(time.Until(time.Date(d.Year(), d.Month(), d.Day()+days, hour, 1, 0, 0, time.UTC))))
		}
		at(8, 10)
		born := clock().UTC().AddDate(-30, 0, 7).Format(time.DateOnly)
		act(tablet, map[string]any{"type": "addDate", "birthday": true, "day": born, "person": ot.Ari.ID})
		_, h := act(aris, map[string]any{"type": "setAway", "person": ot.Ari.ID, "away": nil})
		for _, c := range h.Chores { // nothing else to tell
			act(aris, map[string]any{"type": "removeChore", "chore": c.ID})
		}
		s.remind(ctx)
		b.expect()
		at(9, 10)
		s.remind(ctx)
		s.remind(ctx)
		b.expect("sam: birthday")
		at(9, 11)
		s.remind(ctx)
		b.expect()
	})

	t.Run("an app reads its inbox", func(t *testing.T) {
		app := enter(ot.Sam, false)
		inbox := func(who ...func(*http.Request)) []string {
			t.Helper()
			var got struct{ Notices []notice }
			decode(t, ask(s, "GET", "/api/notifications/inbox", "", who...), &got)
			var kinds []string
			for _, n := range got.Notices {
				if n.Title == "" || n.Open == "" {
					t.Errorf("%+v", n)
				}
				kinds = append(kinds, n.Kind)
			}
			return kinds
		}
		if got := ask(s, "GET", "/api/notifications/inbox", ""); got.Code != http.StatusUnauthorized {
			t.Error("signed out:", got.Code)
		}
		if got := ask(s, "GET", "/api/notifications/inbox", "", tablet); code(t, got) != "not_here" {
			t.Error(got.Body)
		}
		if got := inbox(sams); len(got) != 0 {
			t.Error("a browser has an inbox:", got)
		}
		box := push.Target{Endpoint: "inbox:planted-0123456789"}
		var on struct{ On bool }
		decode(t, ask(s, "PUT", "/api/notifications", choice(box, "UTC", 8), app), &on)
		b.expect() // nothing went through a push service
		if got := strings.Join(inbox(app), " "); got != "hello" {
			t.Errorf("%q", got)
		}
		if got := inbox(app); len(got) != 0 {
			t.Error("read twice:", got)
		}
		pass(ot.Ari.ID)
		b.expect("ari: asked")
		act(aris, map[string]any{"type": "answer", "area": kitchen, "person": ot.Ari.ID, "on": false})
		b.expect("sam: answered")
		var got []string
		for range 40 {
			if got = inbox(app); len(got) > 0 {
				break
			}
			time.Sleep(50 * time.Millisecond)
		}
		if strings.Join(got, " ") != "answered" {
			t.Errorf("%q", got)
		}
		decode(t, ask(s, "DELETE", "/api/notifications", "", app), &on)
	})

	t.Run("over when turned off, ended by the browser or signed out", func(t *testing.T) {
		b.status.Store(http.StatusGone)
		pass(ot.Ari.ID)
		var now struct{ On bool }
		for range 50 {
			decode(t, ask(s, "GET", "/api/notifications", "", aris), &now)
			if !now.On {
				break
			}
			time.Sleep(50 * time.Millisecond)
		}
		if now.On {
			t.Error("the server keeps an address that is gone")
		}
		b.status.Store(http.StatusCreated)
		decode(t, ask(s, "DELETE", "/api/notifications", "", sams), &now)
		act(aris, map[string]any{"type": "answer", "area": kitchen, "person": ot.Ari.ID, "on": false})
		b.expect()
		decode(t, ask(s, "PUT", "/api/notifications", choice(ari, "UTC", -1), aris), &now)
		b.expect("ari: hello")
		if got := ask(s, "POST", "/api/sign-out", "{}", aris); got.Code != 200 {
			t.Fatal(got.Body)
		}
		pass(ot.Ari.ID)
		b.expect()
	})

	close(b.texts)
	for text := range b.texts {
		for _, secret := range []string{"lanted", "Ari", "Sam", "Bo"} {
			if strings.Contains(text, secret) {
				t.Errorf("a locked screen says %q", text)
			}
		}
	}
	if strings.Contains(log.String(), b.url) {
		t.Error("a browser's address is in the log")
	}
}

func TestEveryNoticeHasWords(t *testing.T) {
	for lang := range titles {
		for _, kind := range []string{hello, household.Asked, household.Answered, daily} {
			if noticeOf(kind, lang).Title == "" {
				t.Error(lang, kind)
			}
		}
	}
}
