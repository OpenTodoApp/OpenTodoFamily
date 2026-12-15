package server

import (
	"net/http"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// proof is a password, or what follows it when the account has a second factor, or an admin token that stands in for the
// password of an account without one. It may be empty.
type proof struct {
	Token     string `json:"token"`
	Password  string `json:"password"`
	Challenge string `json:"challenge"`
	Code      string `json:"code"`
	Recovery  bool   `json:"recovery"`
}

// withPassword runs what an access token may not do, in a session that the person's password opens and that is closed at
// the end, or with an admin token that is deleted at the end. Without a proof, do gets no session and says itself whether
// it needs one. A wrong password changes nothing.
func (s *Server) withPassword(w http.ResponseWriter, r *http.Request, v *visitor, p proof, do func(session *opentodo.Caller) error) error {
	if v.signIn.Shared {
		return errNotHere
	}
	if p.Password == "" && p.Challenge == "" && p.Token == "" {
		return do(nil)
	}
	return s.limited(w, r, func() error {
		got, wrong := (*opentodo.SignIn)(nil), errNoMatch
		var err error
		switch {
		case p.Token != "":
			wrong = errNotAdmin
			got, err = s.openTodo.Lend(r.Context(), strings.TrimSpace(p.Token))
		case p.Challenge != "":
			wrong = errWrongCode
			got, err = s.openTodo.SecondFactor(r.Context(), p.Challenge, strings.TrimSpace(p.Code), p.Recovery)
		default:
			var me *opentodo.User
			if err := s.asPerson(r.Context(), v, func(by household.Actor) (err error) {
				me, err = by.Caller.Me(r.Context())
				return err
			}); err != nil {
				return err
			}
			got, err = s.openTodo.SignIn(r.Context(), me.Email, p.Password)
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
		if err := do(got.Session); err != nil {
			s.Log.Warn("a change with a password did not happen", "route", r.Pattern, "error", err)
			return err
		}
		return nil
	})
}
