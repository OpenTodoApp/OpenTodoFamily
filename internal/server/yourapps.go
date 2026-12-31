package server

import (
	"context"
	"encoding/json"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// A person's other apps of the family. Their OpenTodo keeps the list (its spec your-apps); this app puts itself on it with
// their token, and keeps the last one it read for when OpenTodo is silent. Nothing here can fail a sign-in or a sign-out.

const (
	appsFresh = 10 * time.Minute // a list read since then is shown as it is
	appsPut   = 24 * time.Hour   // how often the address is said again
	appsWait  = 3 * time.Second  // how long a person waits for this
	appsMost  = 20               // more than OpenTodo ever lists
)

// knownApps is what is kept for a person; it begins empty with each new token.
type knownApps struct {
	Put    string         `json:"put"` // the address OpenTodo was last told
	PutAt  int64          `json:"putAt"`
	ReadAt int64          `json:"readAt"`
	Apps   []opentodo.App `json:"apps"`
}

func (k knownApps) due(now time.Time, own string) bool {
	return own != "" && (k.Put != own || now.Sub(time.Unix(k.PutAt, 0)) >= appsPut)
}

func (s *Server) ownAddress() string {
	if u := s.public.Load(); u != nil {
		if a, ok := (opentodo.App{App: "family", URL: origin(u)}).Clean(); ok {
			return a.URL
		}
	}
	return ""
}

func (s *Server) knownApps(ctx context.Context, p store.Person) (k knownApps, err error) {
	text, err := s.Store.Apps(ctx, p.ID)
	if err == nil && text != "" {
		_ = json.Unmarshal([]byte(text), &k) // a broken one is none
	}
	return k, err
}

// syncApps says where this app is, when that is due, reads the person's list and keeps it. When OpenTodo is silent, what
// was known stays, and nobody waits for it again before long.
func (s *Server) syncApps(ctx context.Context, p store.Person, k knownApps) (knownApps, error) {
	short, cancel := context.WithTimeout(ctx, appsWait)
	defer cancel()
	by, now, own := s.openTodo.WithToken(p.Token), s.Now(), s.ownAddress()
	var list []opentodo.App
	var err error
	put := k.due(now, own)
	if put {
		list, err = by.PutApp(short, opentodo.App{App: "family", URL: own})
	}
	if !put || err != nil && !opentodo.IsStatus(err, http.StatusNotFound) {
		if err != nil {
			s.Log.Debug("saying where this app is", "error", err)
		}
		list, err = by.Apps(short) // when its own place is refused, as in a full list, the others are still there
	}
	switch {
	case opentodo.IsStatus(err, http.StatusNotFound): // an OpenTodo without the list; it may be updated
		k = knownApps{}
	case err != nil:
		s.Log.Debug("reading a person's apps", "error", err)
	default:
		if put {
			k.Put, k.PutAt = own, now.Unix()
		}
		k.Apps = list[:min(len(list), appsMost)]
	}
	k.ReadAt = now.Unix()
	text, err := json.Marshal(k)
	if err != nil {
		return k, err
	}
	return k, s.Store.SetApps(ctx, p, string(text))
}

// tellApps says where this app is for everyone signed in for whom that is due, also when they do not open it.
func (s *Server) tellApps(ctx context.Context) error {
	people, err := s.Store.Tokens(ctx, s.Now())
	if err != nil {
		return err
	}
	for _, p := range people {
		k, err := s.knownApps(ctx, p)
		if err == nil && k.due(s.Now(), s.ownAddress()) {
			_, err = s.syncApps(ctx, p, k)
		}
		if err != nil {
			return err
		}
	}
	return nil
}

// leaveApps takes this app off the lists of those whose token was just forgotten here. When OpenTodo is silent it stays
// there, and the person can remove it.
func (s *Server) leaveApps(ctx context.Context, people ...store.Person) {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), appsWait)
	defer cancel()
	var wg sync.WaitGroup
	for _, p := range people {
		wg.Go(func() {
			if err := s.openTodo.WithToken(p.Token).RemoveApp(ctx); err != nil {
				s.Log.Debug("this app stays on a person's list", "error", err)
			}
		})
	}
	wg.Wait()
}

// appOrder is the family's; another app comes after.
var appOrder = []string{"opentodo", "family", "read", "wall"}

func appPlace(app string) int {
	if i := slices.Index(appOrder, app); i >= 0 {
		return i
	}
	return len(appOrder)
}

// yourApps answers the person's other apps. A screen that the whole home uses has none.
func (s *Server) yourApps(w http.ResponseWriter, r *http.Request, v *visitor) error {
	apps := []opentodo.App{}
	if v.signIn.Shared {
		s.answer(w, http.StatusOK, map[string]any{"apps": apps})
		return nil
	}
	k, err := s.knownApps(r.Context(), *v.person)
	if err != nil {
		return err
	}
	if s.Now().Sub(time.Unix(k.ReadAt, 0)) >= appsFresh {
		if k, err = s.syncApps(r.Context(), *v.person, k); err != nil {
			return err
		}
	}
	home := false
	for _, a := range k.Apps {
		a, ok := a.Clean()
		if !ok || a.App == "family" && (a.URL == s.ownAddress() || a.URL == k.Put) {
			continue
		}
		home = home || a.App == "opentodo"
		apps = append(apps, a)
	}
	// When the list does not say where OpenTodo is, it is where a phone finds it as far as this server knows.
	if a, ok := (opentodo.App{App: "opentodo", URL: s.link(r)}).Clean(); ok && !home {
		apps = append(apps, a)
	}
	slices.SortStableFunc(apps, func(a, b opentodo.App) int {
		if d := appPlace(a.App) - appPlace(b.App); d != 0 {
			return d
		}
		return strings.Compare(a.App+" "+a.URL, b.App+" "+b.URL)
	})
	s.answer(w, http.StatusOK, map[string]any{"apps": apps})
	return nil
}
