package server

import (
	"bytes"
	"encoding/base64"
	"image"
	"image/jpeg"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func picture(t *testing.T, width, height int) (raw []byte, address string) {
	t.Helper()
	var b bytes.Buffer
	if err := jpeg.Encode(&b, image.NewRGBA(image.Rect(0, 0, width, height)), nil); err != nil {
		t.Fatal(err)
	}
	return b.Bytes(), "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString(b.Bytes())
}

func TestPhotos(t *testing.T) {
	ot := opentodotest.Start(t)
	s, _ := newServerFor(t, ot.URL)
	s.Now, s.home.Now = time.Now, time.Now
	setupCode, err := s.SetupCode(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	var open struct{ Setup string }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "email": ot.Ari.Email, "password": opentodotest.Password})), &open)
	decode(t, ask(s, "POST", "/api/setup/finish", js(map[string]any{"setup": open.Setup, "workspace": ot.WorkspaceID, "lang": "en", "people": []string{ot.Sam.ID}})), &struct{}{})
	aris, sams := onDevice(t, s, ot.Ari, "", false), onDevice(t, s, ot.Sam, "", false)
	tablet := onDevice(t, s, ot.Ari, "", true)
	raw, address := picture(t, 256, 256)
	act := func(who func(*http.Request), id string, body map[string]any) (*household.Household, string) {
		t.Helper()
		body["id"] = "photo-" + id
		got := ask(s, "POST", "/api/actions", js(body), who)
		if got.Code != http.StatusOK {
			return nil, code(t, got)
		}
		var h household.Household
		decode(t, got, &h)
		return &h, ""
	}
	undo := func(id string) household.Household {
		t.Helper()
		var h household.Household
		decode(t, ask(s, "POST", "/api/undo", js(map[string]string{"id": "photo-" + id}), aris), &h)
		return h
	}
	photoOf := func(h household.Household, name string) (id, photo string) {
		for _, p := range h.People {
			if p.Name == name {
				return p.ID, p.Photo
			}
		}
		return "", ""
	}
	change := func(photo string) map[string]any {
		return map[string]any{"type": "changePerson", "person": ot.Ari.ID, "icon": "cat", "hue": "red", "photo": photo}
	}

	t.Run("only a small square picture, and only one's own", func(t *testing.T) {
		_, wide := picture(t, 256, 200)
		_, big := picture(t, 600, 600)
		for i, bad := range []string{wide, big, "data:image/svg+xml;base64,PHN2Zz4=", "data:image/jpeg;base64,AAAA", "https://example.com/a.jpg"} {
			if _, refused := act(aris, "bad-"+string(rune('a'+i)), change(bad)); refused != "photo" {
				t.Errorf("%.40s: %q", bad, refused)
			}
		}
		if _, refused := act(sams, "sam-for-ari", change(address)); refused != "not_yours" {
			t.Error(refused)
		}
		if _, refused := act(tablet, "tablet-for-ari", change(address)); refused != "not_here" {
			t.Error(refused)
		}
	})

	t.Run("everyone signed in sees it, nobody else does, and it is sealed", func(t *testing.T) {
		h, refused := act(aris, "ari-sets-one", change(address))
		if refused != "" {
			t.Fatal(refused)
		}
		_, at := photoOf(*h, "Ari")
		for _, who := range []func(*http.Request){aris, sams, tablet} {
			got := ask(s, "GET", at, "", who)
			if got.Code != http.StatusOK || got.Header().Get("Content-Type") != "image/jpeg" || !bytes.Equal(got.Body.Bytes(), raw) {
				t.Error(got.Code, got.Header())
			}
			if cache := got.Header().Get("Cache-Control"); !strings.HasPrefix(cache, "private") {
				t.Error(cache)
			}
		}
		if got := ask(s, "GET", at, ""); got.Code != http.StatusUnauthorized {
			t.Error("without signing in:", got.Code)
		}
		if got := ask(s, "GET", "/api/photos/"+ot.Sam.ID, "", aris); got.Code != http.StatusNotFound || got.Header().Get("Cache-Control") != "no-store" {
			t.Error(got.Code, got.Header())
		}
		// Changing something else keeps it.
		if h, _ := act(aris, "ari-in-teal", map[string]any{"type": "changePerson", "person": ot.Ari.ID, "icon": "dog", "hue": "teal"}); h != nil {
			if _, now := photoOf(*h, "Ari"); now != at {
				t.Error("the photo went:", now)
			}
		}
		if _, now := photoOf(undo("ari-sets-one"), "Ari"); now != "" {
			t.Error("Undo left it:", now)
		}
	})

	t.Run("it goes with whoever is taken out, and comes back with Undo", func(t *testing.T) {
		h, refused := act(aris, "adds-bo-now", map[string]any{"type": "addPerson", "name": "Bo", "icon": "turtle", "hue": "teal", "photo": address})
		if refused != "" {
			t.Fatal(refused)
		}
		id, at := photoOf(*h, "Bo")
		if at == "" {
			t.Fatal("no photo for someone new")
		}
		if _, refused := act(aris, "takes-bo-out", map[string]any{"type": "removePerson", "person": id}); refused != "" {
			t.Fatal(refused)
		}
		if got := ask(s, "GET", at, "", aris); got.Code != http.StatusNotFound {
			t.Error("still there:", got.Code)
		}
		if _, now := photoOf(undo("takes-bo-out"), "Bo"); now != at {
			t.Errorf("%q, not %q", now, at)
		}
	})

	t.Run("the home has a colour and a picture", func(t *testing.T) {
		large, picture := picture(t, 1600, 900)
		huge := "data:image/jpeg;base64," + strings.Repeat("A", 700_000)
		for id, c := range map[string]struct {
			who  func(*http.Request)
			body map[string]any
			want string
		}{
			"look-of-sam":    {sams, map[string]any{"colour": "sky"}, ""},
			"look-on-tablet": {tablet, map[string]any{"colour": "rose"}, "not_here"},
			"look-unknown":   {aris, map[string]any{"colour": "red; background: url(x)"}, "not_found"},
			"look-too-large": {aris, map[string]any{"picture": huge}, "too_large"},
			"look-no-jpeg":   {aris, map[string]any{"picture": "data:text/html;base64,AAAA"}, "photo"},
		} {
			c.body["type"] = "setLook"
			if _, refused := act(c.who, id, c.body); refused != c.want {
				t.Errorf("%s: %q", id, refused)
			}
		}
		h, refused := act(aris, "look-with-all", map[string]any{"type": "setLook", "colour": "honey", "picture": picture})
		if refused != "" || h.Colour != "honey" || h.Picture == "" {
			t.Fatal(refused, h)
		}
		if got := ask(s, "GET", h.Picture, "", tablet); !bytes.Equal(got.Body.Bytes(), large) {
			t.Error(got.Code)
		}
		if got := ask(s, "GET", h.Picture, ""); got.Code != http.StatusUnauthorized {
			t.Error("without signing in:", got.Code)
		}
		if h, refused := act(aris, "look-plain", map[string]any{"type": "setLook", "plain": true}); refused != "" || !h.Plain || h.Picture == "" || h.Colour != "honey" {
			t.Error(refused, h)
		}
		if _, refused := act(tablet, "look-plain-on-tablet", map[string]any{"type": "setLook", "plain": false}); refused != "not_here" {
			t.Error(refused)
		}
		if now := undo("look-plain"); now.Plain || now.Picture == "" {
			t.Error(now.Plain, now.Picture)
		}
		if now := undo("look-with-all"); now.Colour != "sky" || now.Picture != "" {
			t.Error(now.Colour, now.Picture)
		}
	})
}
