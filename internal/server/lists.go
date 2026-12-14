package server

import (
	"net/http"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// shareList says who sees a list, and makes it first when it is new.
func (s *Server) shareList(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		household.Sharing
		proof
	}
	if err := read(r, &in); err != nil {
		return err
	}
	if !v.signIn.Shared && !actionID.MatchString(in.Key) {
		return errUnclear
	}
	return s.withPassword(w, r, v, in.proof, func(session *opentodo.Caller) error {
		return s.asPerson(r.Context(), v, func(by household.Actor) error {
			ctx, cancel := afterwards(r.Context())
			defer cancel()
			if err := s.home.ShareList(ctx, by, session, in.Sharing); err != nil {
				return err
			}
			return s.changed(ctx, w, v, by)
		})
	})
}
