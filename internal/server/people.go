package server

import (
	"net/http"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// admit brings members of the workspace into the home.
func (s *Server) admit(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		household.Admission
		proof
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.withPassword(w, r, v, in.proof, func(session *opentodo.Caller) error {
		return s.asPerson(r.Context(), v, func(by household.Actor) error {
			ctx, cancel := afterwards(r.Context())
			defer cancel()
			if err := s.home.Admit(ctx, by, session, in.Admission); err != nil {
				return err
			}
			if session != nil {
				if err := s.home.RenewLists(ctx, session, by.ID); err != nil {
					s.Log.Warn("the lists this person shared could not be brought up to date", "error", err)
				}
			}
			return s.changed(ctx, w, v, by)
		})
	})
}

// invite answers with a link that lets one person into the workspace.
func (s *Server) invite(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in proof
	if err := read(r, &in); err != nil {
		return err
	}
	return s.withPassword(w, r, v, in, func(session *opentodo.Caller) error {
		return s.asPerson(r.Context(), v, func(by household.Actor) error {
			link, err := s.home.Invite(r.Context(), by, session)
			if err == nil {
				s.answer(w, http.StatusOK, map[string]string{"link": link})
			}
			return err
		})
	})
}
