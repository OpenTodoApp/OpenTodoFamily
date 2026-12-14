package server

import (
	"net/http"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// shareList says who sees a list, and makes it first when it is new. An access token may not share, so the person gives
// their password, and perhaps a second factor; the session is closed at the end. A wrong password changes nothing.
func (s *Server) shareList(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		household.Sharing
		Password  string `json:"password"`
		Challenge string `json:"challenge"`
		Code      string `json:"code"`
		Recovery  bool   `json:"recovery"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	if v.signIn.Shared {
		return errNotHere
	}
	if !actionID.MatchString(in.Key) {
		return errUnclear
	}
	share := func(session *opentodo.Caller) error {
		return s.asPerson(r.Context(), v, func(by household.Actor) error {
			ctx, cancel := afterwards(r.Context())
			defer cancel()
			if err := s.home.ShareList(ctx, by, session, in.Sharing); err != nil {
				return err
			}
			return s.changed(ctx, w, v, by)
		})
	}
	if in.Password == "" && in.Challenge == "" {
		return share(nil)
	}
	return s.limited(w, r, func() error {
		got, wrong := (*opentodo.SignIn)(nil), errNoMatch
		var err error
		if in.Challenge != "" {
			wrong = errWrongCode
			got, err = s.openTodo.SecondFactor(r.Context(), in.Challenge, strings.TrimSpace(in.Code), in.Recovery)
		} else {
			var me *opentodo.User
			if err := s.asPerson(r.Context(), v, func(by household.Actor) (err error) {
				me, err = by.Caller.Me(r.Context())
				return err
			}); err != nil {
				return err
			}
			got, err = s.openTodo.SignIn(r.Context(), me.Email, in.Password)
		}
		if err != nil {
			return refused(err, wrong)
		}
		if got.Challenge != "" {
			s.answer(w, http.StatusOK, map[string]string{"challenge": got.Challenge})
			return nil
		}
		defer s.closeSession(r.Context(), got.Session)
		if got.User.ID != v.person.ID {
			return wrong
		}
		if err := share(got.Session); err != nil {
			s.Log.Warn("a list was not shared", "error", err)
			return err
		}
		return nil
	})
}
