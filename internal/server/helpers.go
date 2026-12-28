package server

import (
	"errors"
	"net/http"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// helpersToo is a route that a device opened with a helper's link may use too. Every other route that needs a sign-in
// refuses it.
var helpersToo = policy{kind: "signed in", reason: "also for a helper's link"}

// helperDoes is what a helper may do: the chores and lists of the day, and nothing about the home.
var helperDoes = map[string]bool{"take": true, "giveBack": true, "tick": true, "tickStep": true, "askReward": true, "dropReward": true,
	"addShopping": true, "addToList": true, "tickItem": true, "moveItem": true, "removeItem": true}

// helperDays are how long a link may last.
var helperDays = map[int]bool{1: true, 7: true, 30: true}

// errHelper keeps a helper to the things of the day.
var errHelper = &failure{http.StatusForbidden, "helper", "Someone of the home can do this."}

var errLinkOver = &failure{http.StatusUnauthorized, "link_over", "This link does not work. Ask for a new one."}

func (s *Server) helperRoutes() {
	s.handle("GET /api/helpers", signedIn, s.helpers)
	s.handle("POST /api/helpers", signedIn, s.makeHelper)
	s.handle("DELETE /api/helpers/{person}", signedIn, s.endHelper)
	s.handle("POST /api/sign-in/link", public("the way in with a helper's link; attempts are limited"), s.openHelper)
}

// helpers says until when the links of the home are valid.
func (s *Server) helpers(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	list, err := s.Store.Helpers(r.Context(), s.Now())
	if err != nil {
		return err
	}
	type item struct {
		Person string `json:"person"`
		Until  int64  `json:"until"`
	}
	answer := []item{}
	for _, h := range list {
		answer = append(answer, item{h.PersonID, h.Until.UnixMilli()})
	}
	s.answer(w, http.StatusOK, map[string]any{"helpers": answer})
	return nil
}

// makeHelper answers with a link for someone of the home without an account. It is shown once.
func (s *Server) makeHelper(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		Person string `json:"person"`
		Days   int    `json:"days"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	if v.signIn.Shared {
		return errNotHere
	}
	if !helperDays[in.Days] || s.public.Load() == nil {
		return errUnclear
	}
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		if err := s.home.MayHelp(r.Context(), by, in.Person); err != nil {
			return err
		}
		until := s.Now().Add(time.Duration(in.Days) * 24 * time.Hour)
		secret, err := s.Store.MakeHelper(r.Context(), store.Helper{PersonID: in.Person, MakerID: v.person.ID, Until: until})
		if err != nil {
			return err
		}
		s.live.tell(v.person.ID) // a device of the link before learns that it is out
		s.answer(w, http.StatusOK, map[string]any{"link": origin(s.public.Load()) + "/#/helper/" + secret, "until": until.UnixMilli()})
		return nil
	})
}

// endHelper stops a link, and signs out the devices that opened it.
func (s *Server) endHelper(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		if err := s.home.MayHelp(r.Context(), by, r.PathValue("person")); err != nil && !errors.Is(err, household.ErrNotHelped) {
			return err
		}
		// A maker who was signed in only there is forgotten, as when signing out on a last device.
		gone, err := s.Store.EndHelper(r.Context(), r.PathValue("person"))
		if err != nil {
			return err
		}
		s.leaveApps(r.Context(), gone...)
		s.live.tell(v.person.ID)
		s.answer(w, http.StatusOK, map[string]bool{"ended": true})
		return nil
	})
}

// openHelper signs this device in with a link.
func (s *Server) openHelper(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		Link string `json:"link"`
		device
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		cookie, err := s.Store.OpenHelper(r.Context(), in.Link, in.name(), s.Now())
		if errors.Is(err, store.ErrNotFound) {
			return errLinkOver
		}
		if err != nil {
			return err
		}
		return s.welcome(w, cookie)
	})
}
