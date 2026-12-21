package server

import (
	"context"
	"errors"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/mealie"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

var (
	errMealieAddress = &failure{http.StatusUnprocessableEntity, "mealie_address", "That is not an address such as https://mealie.example.com."}
	errMealieSilent  = &failure{http.StatusUnprocessableEntity, "mealie_silent", "There is no Mealie at this address, as far as the server can see."}
	errMealieKey     = &failure{http.StatusUnprocessableEntity, "mealie_key", "Mealie does not accept this key."}
	errMealieOff     = &failure{http.StatusConflict, "mealie_off", "This home has no Mealie."}
	errMealieList    = &failure{http.StatusUnprocessableEntity, "mealie_list", "Mealie has no such list."}
)

const (
	// followEvery is how often Mealie's meal plan is read while nobody looks; followAfter how soon again when someone does.
	followEvery = 15 * time.Minute
	followAfter = time.Minute
	// mostLines is more than any recipe's ingredients.
	mostLines = 100
)

// mealieState is what the server knows of the last reading of Mealie's plan. A restart forgets it.
type mealieState struct {
	mu       sync.Mutex
	followed time.Time // when the plan was last read, also without success
	answered time.Time // when Mealie last answered
	leftOut  int
	now      chan struct{} // asks for a reading now
}

func (s *Server) mealieRoutes() {
	s.handle("GET /api/mealie", signedIn, s.readMealie)
	s.handle("PUT /api/mealie", signedIn, s.connectMealie)
	s.handle("DELETE /api/mealie", signedIn, s.endMealie)
	s.handle("PUT /api/mealie/plan", signedIn, s.setMealiePlan)
	s.handle("PUT /api/mealie/list", signedIn, s.setMealieList)
	s.handle("POST /api/mealie/import", signedIn, s.importMealie)
	s.handle("POST /api/mealie/shopping", signedIn, s.mealieShopping)
}

// mealieErr turns what Mealie answered into words for the person.
func mealieErr(err error) error {
	switch {
	case errors.Is(err, mealie.ErrRefused):
		return errMealieKey
	case errors.Is(err, mealie.ErrUnreachable):
		return errMealieSilent
	}
	return err
}

// mealieOf gives the home's Mealie and a client for it, or errMealieOff.
func (s *Server) mealieOf(ctx context.Context) (*store.Mealie, *mealie.Client, error) {
	m, err := s.Store.Mealie(ctx)
	if err != nil {
		return nil, nil, err
	}
	if m == nil {
		return nil, nil, errMealieOff
	}
	u, err := mealie.ParseAddress(m.Address)
	if err != nil {
		return nil, nil, err
	}
	return m, mealie.New(u, m.Key), nil
}

// mayMealie lets through whoever may change the home's settings, on their own device.
func (s *Server) mayMealie(ctx context.Context, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	return s.asPerson(ctx, v, func(by household.Actor) error { return s.home.MayMealie(ctx, by) })
}

// readMealie says where the home's Mealie is, whether it answers, and what it is used for. The key is never in it.
func (s *Server) readMealie(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if err := s.mayMealie(r.Context(), v); err != nil {
		return err
	}
	m, c, err := s.mealieOf(r.Context())
	if errors.Is(err, errMealieOff) {
		s.answer(w, http.StatusOK, map[string]any{"connected": false})
		return nil
	}
	if err != nil {
		return err
	}
	answer := map[string]any{"connected": true, "address": m.Address, "plan": m.Plan, "listId": m.ListID}
	ctx, cancel := context.WithTimeout(r.Context(), versionWait)
	defer cancel()
	if version, err := c.Version(ctx); err == nil {
		answer["version"] = version
		if lists, err := c.ShoppingLists(ctx); err == nil {
			answer["lists"] = lists
		} else if errors.Is(err, mealie.ErrRefused) {
			answer["refused"] = true
		}
	}
	s.mealieState.mu.Lock()
	if !s.mealieState.answered.IsZero() {
		answer["answered"] = s.mealieState.answered.UnixMilli()
	}
	answer["leftOut"] = s.mealieState.leftOut
	s.mealieState.mu.Unlock()
	s.answer(w, http.StatusOK, answer)
	return nil
}

// connectMealie checks an address and a key, and keeps them once Mealie accepts the key.
func (s *Server) connectMealie(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		Address string `json:"address"`
		Key     string `json:"key"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	ctx := r.Context()
	if err := s.mayMealie(ctx, v); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		u, err := mealie.ParseAddress(in.Address)
		if err != nil {
			return errMealieAddress
		}
		in.Key = strings.TrimSpace(in.Key)
		if in.Key == "" {
			return errMealieKey
		}
		if err := opentodo.CheckPlain(ctx, u); err != nil {
			return errPlain // the key would cross the internet unprotected
		}
		c := mealie.New(u, in.Key)
		if _, err := c.Version(ctx); err != nil {
			s.Log.Warn("no Mealie at the address that was given", "error", err)
			return errMealieSilent
		}
		if _, err := c.Self(ctx); err != nil {
			return mealieErr(err)
		}
		if err := s.Store.SetMealie(ctx, &store.Mealie{Address: u.String(), Key: in.Key}); err != nil {
			return err
		}
		s.mealieState.mu.Lock()
		s.mealieState.answered, s.mealieState.leftOut = s.Now(), 0
		s.mealieState.mu.Unlock()
		s.Log.Info("the home is connected to Mealie", "address", u.String(), "person", v.person.Name)
		s.live.tell("")
		return s.readMealie(w, r, v)
	})
}

// endMealie forgets the home's Mealie. What it brought stays in OpenTodo.
func (s *Server) endMealie(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if err := s.mayMealie(r.Context(), v); err != nil {
		return err
	}
	if err := s.Store.SetMealie(r.Context(), nil); err != nil {
		return err
	}
	s.live.tell("")
	s.answer(w, http.StatusOK, map[string]any{"connected": false})
	return nil
}

// changeMealie changes what the home uses Mealie for.
func (s *Server) changeMealie(w http.ResponseWriter, r *http.Request, v *visitor, change func(*store.Mealie, *mealie.Client) error) error {
	ctx := r.Context()
	if err := s.mayMealie(ctx, v); err != nil {
		return err
	}
	m, c, err := s.mealieOf(ctx)
	if err != nil {
		return err
	}
	if err := change(m, c); err != nil {
		return err
	}
	if err := s.Store.SetMealie(ctx, m); err != nil {
		return err
	}
	s.live.tell("")
	return s.readMealie(w, r, v)
}

func (s *Server) setMealiePlan(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		On bool `json:"on"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.changeMealie(w, r, v, func(m *store.Mealie, _ *mealie.Client) error {
		m.Plan = in.On
		if in.On {
			s.followSoon(true)
		}
		return nil
	})
}

// setMealieList chooses where ingredients go: one of Mealie's lists, or with an empty id the home's own Shopping.
func (s *Server) setMealieList(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		ID string `json:"id"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.changeMealie(w, r, v, func(m *store.Mealie, c *mealie.Client) error {
		if in.ID == "" {
			m.ListID, m.ListName = "", ""
			return nil
		}
		lists, err := c.ShoppingLists(r.Context())
		if err != nil {
			return mealieErr(err)
		}
		i := slices.IndexFunc(lists, func(l mealie.ShoppingList) bool { return l.ID == in.ID })
		if i < 0 {
			return errMealieList
		}
		m.ListID, m.ListName = lists[i].ID, lists[i].Name
		return nil
	})
}

// importMealie copies Mealie's recipes into the home's, once for an id, and says what it did. Undo takes them away.
func (s *Server) importMealie(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		ID string `json:"id"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	if !actionID.MatchString(in.ID) {
		return errUnclear
	}
	if v.signIn.Shared {
		return errNotHere
	}
	_, c, err := s.mealieOf(r.Context())
	if err != nil {
		return err
	}
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		ctx, cancel := afterwards(r.Context())
		defer cancel()
		done := household.Imported{Skipped: []household.Skipped{}}
		err := s.undos.once(v.person.ID+" "+in.ID, s.Now(), func() (household.Undo, error) {
			imported, undo, err := s.home.ImportMealie(ctx, by, in.ID, c)
			done = imported
			return undo, mealieErr(err)
		})
		if err != nil {
			return err
		}
		select {
		case s.look <- struct{}{}:
		default:
		}
		s.answer(w, http.StatusOK, done)
		return nil
	})
}

// mealieShopping puts lines on the home's Mealie list, but for those that are on it and not ticked. Undo deletes exactly
// the items it made. Anyone in the home may, also on the shared screen, as with the home's own Shopping.
func (s *Server) mealieShopping(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		ID    string   `json:"id"`
		Lines []string `json:"lines"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	if !actionID.MatchString(in.ID) || len(in.Lines) == 0 || len(in.Lines) > mostLines {
		return errUnclear
	}
	m, c, err := s.mealieOf(r.Context())
	if err != nil {
		return err
	}
	if m.ListID == "" {
		return errMealieList
	}
	ctx, cancel := afterwards(r.Context())
	defer cancel()
	added, there := 0, 0
	err = s.undos.once(v.person.ID+" "+in.ID, s.Now(), func() (household.Undo, error) {
		list, err := c.ShoppingList(ctx, m.ListID)
		if err != nil {
			return nil, mealieErr(err)
		}
		on := map[string]bool{}
		for _, i := range list.Items {
			if !i.Checked {
				on[plain(i.Note)], on[plain(i.Display)] = true, true
			}
		}
		lines := []string{}
		for _, l := range in.Lines {
			l = strings.Join(strings.Fields(l), " ")
			switch {
			case l == "":
			case on[plain(l)]:
				there++
			default:
				on[plain(l)] = true
				lines = append(lines, l)
			}
		}
		if len(lines) == 0 {
			return func(context.Context, household.Actor) error { return nil }, nil
		}
		ids, err := c.AddItems(ctx, m.ListID, lines)
		if err != nil {
			return nil, mealieErr(err)
		}
		added = len(ids)
		return func(ctx context.Context, _ household.Actor) error { return mealieErr(c.RemoveItems(ctx, ids)) }, nil
	})
	if err != nil {
		return err
	}
	s.answer(w, http.StatusOK, map[string]any{"added": added, "there": there, "list": m.ListName})
	return nil
}

// plain is a line as two lines are compared: without case and without spaces.
func plain(line string) string { return strings.ToLower(strings.Join(strings.Fields(line), "")) }

// followSoon asks for a reading of Mealie's plan, now or once a minute has passed since the last one.
func (s *Server) followSoon(now bool) {
	s.mealieState.mu.Lock()
	due := now || s.Now().Sub(s.mealieState.followed) >= followAfter
	s.mealieState.mu.Unlock()
	if due {
		select {
		case s.mealieState.now <- struct{}{}:
		default: // a reading was asked for already
		}
	}
}

// followMealie reads Mealie's plan into the home's meals, when the home wants that.
func (s *Server) followMealie(ctx context.Context) error {
	m, c, err := s.mealieOf(ctx)
	if errors.Is(err, errMealieOff) || err == nil && !m.Plan {
		return nil
	}
	if err != nil {
		return err
	}
	s.mealieState.mu.Lock()
	s.mealieState.followed = s.Now()
	s.mealieState.mu.Unlock()
	leftOut, err := s.home.FollowMealie(ctx, s.openTodo, c)
	if errors.Is(err, mealie.ErrRefused) || errors.Is(err, mealie.ErrUnreachable) {
		s.Log.Warn("Mealie's meal plan could not be read; the meals stay as they are", "error", err)
		return nil
	}
	if err != nil {
		return err
	}
	s.mealieState.mu.Lock()
	s.mealieState.answered, s.mealieState.leftOut = s.Now(), leftOut
	s.mealieState.mu.Unlock()
	select {
	case s.look <- struct{}{}:
	default:
	}
	return nil
}
