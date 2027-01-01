package server

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

var (
	errNotSetUp    = &failure{http.StatusConflict, "not_set_up", "This home is not connected yet."}
	errNoMatch     = &failure{http.StatusUnauthorized, "no_match", "The email and the password do not match."}
	errWrongCode   = &failure{http.StatusUnauthorized, "wrong_code", "That code is not right, or it is too old."}
	errOutside     = &failure{http.StatusForbidden, "outside", "This account is not part of this home."}
	errTokenWrong  = &failure{http.StatusUnauthorized, "token_wrong", "OpenTodo does not accept this token."}
	errTokenWide   = &failure{http.StatusUnprocessableEntity, "token_wide", "This token reaches further than this home. Make one limited to the home's workspace."}
	errNotAdmin    = &failure{http.StatusUnauthorized, "not_admin", "OpenTodo does not accept this token, or it does not have admin access."}
	errTokenReads  = &failure{http.StatusUnprocessableEntity, "token_reads", "This token cannot change anything. Make one with full access, limited to the home's workspace."}
	errUnreachable = &failure{http.StatusBadGateway, "unreachable", "OpenTodo does not answer. Try again in a moment."}
	errNoTokens    = &failure{http.StatusForbidden, "no_token", "OpenTodo does not let this account make a token. Open OpenTodo first, it may ask for something."}
)

// tokenName is what people see in OpenTodo's list of tokens.
const tokenName = "OpenTodo Family"

// device is what a sign-in says about the screen it happens on.
type device struct {
	Device string `json:"device"`
}

func (s *Server) signInRoutes() {
	const why = "the way in; attempts are limited"
	s.handle("GET /api/status", public("says only whether the home is set up and who is asking"), s.status)
	s.handle("POST /api/sign-in", public(why), s.signIn)
	s.handle("POST /api/sign-in/code", public(why), s.signInCode)
	s.handle("POST /api/sign-in/token", public(why), s.signInToken)
	s.handle("POST /api/sign-out", helpersToo, s.signOut)
	s.handle("GET /api/devices", signedIn, s.devices)
	s.handle("DELETE /api/devices/{id}", signedIn, s.endDevice)
	s.handle("POST /api/device/shared", signedIn, s.shareDevice)
	s.handle("PUT /api/language", signedIn, s.setLanguage)
}

func (s *Server) status(w http.ResponseWriter, r *http.Request, v *visitor) error {
	workspace, err := s.Store.Workspace(r.Context())
	if err != nil {
		return err
	}
	var lists household.Lists
	if err := s.Store.Lists(r.Context(), &lists); err != nil {
		return err
	}
	answer := map[string]any{"setUp": workspace != "" && lists.Complete()}
	if v == nil && answer["setUp"] == true {
		// Anyone who opens the page reads this, so it is never a name that only this server's network knows.
		if u, err := url.Parse(s.link(r)); err == nil && u.Host != "" {
			answer["openTodo"] = u.Host
		}
	}
	if v != nil {
		lang, err := s.Store.Language(r.Context(), v.person.ID)
		if err != nil {
			return err
		}
		answer["me"] = map[string]any{"id": v.person.ID, "name": v.person.Name, "shared": v.signIn.Shared, "lang": lang}
		if v.signIn.Helper != "" { // the app is theirs, and the name is in the household
			answer["me"] = map[string]any{"id": v.signIn.Helper, "name": "", "shared": false, "helper": true, "until": v.signIn.Until.UnixMilli()}
		}
	}
	s.answer(w, http.StatusOK, answer)
	return nil
}

// setLanguage remembers what a person reads the app in, for a browser that forgets it. What a shared screen speaks is
// nobody's own choice, and stays on that screen.
func (s *Server) setLanguage(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		Lang string `json:"lang"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	if titles[in.Lang] == nil {
		return errUnclear
	}
	if v.signIn.Shared {
		return errNotHere
	}
	if err := s.Store.SetLanguage(r.Context(), v.person.ID, in.Lang); err != nil {
		return err
	}
	s.answer(w, http.StatusOK, map[string]any{})
	return nil
}

// limited runs a sign-in attempt, which counts against the address unless it returns no failure of its own.
func (s *Server) limited(w http.ResponseWriter, r *http.Request, attempt func() error) error {
	forgive, wait := s.limit.try(clientAddress(r), s.Now())
	if forgive == nil {
		seconds := int((wait + time.Second - 1) / time.Second)
		w.Header().Set("Retry-After", strconv.Itoa(seconds))
		return &failure{http.StatusTooManyRequests, "wait", fmt.Sprintf("Too many attempts. Try again in %d seconds.", seconds)}
	}
	err := attempt()
	var f *failure
	if err == nil || errors.As(err, &f) && f.status != http.StatusUnauthorized {
		forgive()
	}
	return err
}

func (s *Server) signIn(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		Email    string `json:"email"`
		Password string `json:"password"`
		device
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		got, err := s.openTodo.SignIn(r.Context(), strings.TrimSpace(in.Email), in.Password)
		if err != nil {
			return refused(err, errNoMatch)
		}
		if got.Challenge != "" {
			s.answer(w, http.StatusOK, map[string]string{"challenge": got.Challenge})
			return nil
		}
		return s.enter(w, r, got, in.device)
	})
}

func (s *Server) signInCode(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		Challenge string `json:"challenge"`
		Code      string `json:"code"`
		Recovery  bool   `json:"recovery"`
		device
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		got, err := s.openTodo.SecondFactor(r.Context(), in.Challenge, strings.TrimSpace(in.Code), in.Recovery)
		if err != nil {
			return refused(err, errWrongCode)
		}
		return s.enter(w, r, got, in.device)
	})
}

// refused turns what OpenTodo said to a sign-in into what the person reads.
func refused(err error, otherwise *failure) error {
	var e *opentodo.Error
	switch {
	case errors.Is(err, opentodo.ErrUnreachable):
		return errUnreachable
	case errors.Is(err, opentodo.ErrNotAdmin):
		return errNotAdmin
	case errors.As(err, &e) && e.Status == http.StatusTooManyRequests:
		return &failure{http.StatusTooManyRequests, "wait", "OpenTodo asks to wait a minute before trying again."}
	case errors.As(err, &e):
		return otherwise
	}
	return err
}

// enter turns a password session into a token for this home, and closes the session whatever happens.
func (s *Server) enter(w http.ResponseWriter, r *http.Request, got *opentodo.SignIn, d device) error {
	ctx := r.Context()
	defer s.closeSession(ctx, got.Session)
	workspace, err := s.Store.Workspace(ctx)
	if err != nil {
		return err
	}
	if workspace == "" {
		return errNotSetUp
	}
	list, err := got.Session.Workspaces(ctx)
	if err != nil {
		return refused(err, errNoTokens)
	}
	i := slices.IndexFunc(list, func(w opentodo.Workspace) bool { return w.ID == workspace })
	if i < 0 {
		return errOutside
	}
	if in, err := s.home.IsIn(ctx, list[i], got.User.ID); err != nil {
		return err
	} else if !in {
		return errOutside
	}
	if list[i].OwnerID == got.User.ID {
		// Sharing lists with whoever joined since needs a password session, which is open here.
		if err := s.home.Renew(ctx, got.Session, workspace); err != nil {
			s.Log.Warn("the lists could not be brought up to date", "error", err)
		}
	}
	if err := s.home.RenewLists(ctx, got.Session, got.User.ID); err != nil {
		s.Log.Warn("the lists this person shared could not be brought up to date", "error", err)
	}
	return s.giveToken(w, r, got, workspace, d)
}

// afterwards is for what must be cleaned up in OpenTodo even when the person has closed the page.
func afterwards(ctx context.Context) (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.WithoutCancel(ctx), 20*time.Second)
}

func (s *Server) closeSession(ctx context.Context, session *opentodo.Caller) {
	ctx, cancel := afterwards(ctx)
	defer cancel()
	if err := session.SignOut(ctx); err != nil {
		if session.Lent() {
			s.Log.Warn("an admin token given instead of a password stays in OpenTodo: delete it there", "error", err)
			return
		}
		s.Log.Warn("a session stays open in OpenTodo until it expires", "error", err)
	}
}

// giveToken makes the person's token and signs this device in.
func (s *Server) giveToken(w http.ResponseWriter, r *http.Request, got *opentodo.SignIn, workspace string, d device) error {
	ctx := r.Context()
	token, err := got.Session.NewToken(ctx, tokenName, workspace)
	if err != nil {
		return refused(err, errNoTokens)
	}
	secret, old, err := s.Store.Create(ctx, store.Person{ID: got.User.ID, Name: got.User.Name, Token: token.Secret, TokenID: token.ID}, d.name(), s.Now())
	unused := ""
	if err != nil {
		unused = token.ID
	} else if old != nil {
		unused = old.TokenID
	}
	if unused != "" {
		after, cancel := afterwards(ctx)
		defer cancel()
		if err := got.Session.RevokeToken(after, unused); err != nil && !opentodo.IsStatus(err, http.StatusNotFound) {
			s.Log.Warn("an unused token stays in OpenTodo", "error", err)
		}
	}
	if err != nil {
		return err
	}
	return s.welcome(w, secret)
}

func has(list []opentodo.Workspace, id string) bool {
	for _, w := range list {
		if w.ID == id {
			return true
		}
	}
	return false
}

func (d device) name() string {
	name := strings.TrimSpace(d.Device)
	if name == "" {
		return "?"
	}
	for utf8.RuneCountInString(name) > 60 {
		_, size := utf8.DecodeLastRuneInString(name)
		name = name[:len(name)-size]
	}
	return name
}

func (s *Server) welcome(w http.ResponseWriter, secret string) error {
	http.SetCookie(w, s.cookie(secret))
	s.answer(w, http.StatusOK, map[string]bool{"signedIn": true})
	return nil
}

func (s *Server) signInToken(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		Token string `json:"token"`
		device
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		ctx := r.Context()
		workspace, err := s.Store.Workspace(ctx)
		if err != nil {
			return err
		}
		if workspace == "" {
			return errNotSetUp
		}
		secret := strings.TrimSpace(in.Token)
		if secret == "" || strings.ContainsFunc(secret, func(r rune) bool { return r <= ' ' || r > '~' }) {
			return errTokenWrong
		}
		caller := s.openTodo.WithToken(secret)
		me, err := caller.Me(ctx)
		if err != nil {
			return refused(err, errTokenWrong)
		}
		list, err := caller.Workspaces(ctx)
		if err != nil {
			return refused(err, errTokenWrong)
		}
		switch {
		case len(list) > 1 || len(list) == 1 && list[0].Default:
			return errTokenWide
		case !has(list, workspace):
			return errOutside
		}
		if in, err := s.home.IsIn(ctx, list[0], me.ID); err != nil {
			return err
		} else if !in {
			return errOutside
		}
		writes, err := caller.Writes(ctx)
		if err != nil {
			return refused(err, errTokenWrong)
		}
		if !writes {
			return errTokenReads
		}
		cookie, _, err := s.Store.Create(ctx, store.Person{ID: me.ID, Name: me.Name, Token: secret}, in.name(), s.Now())
		if err != nil {
			return err
		}
		return s.welcome(w, cookie)
	})
}

func (s *Server) signOut(w http.ResponseWriter, r *http.Request, v *visitor) error {
	last, err := s.Store.End(r.Context(), v.person.ID, v.signIn.ID)
	if err != nil && !errors.Is(err, store.ErrNotFound) {
		return err
	}
	if last != nil {
		s.leaveApps(r.Context(), *last)
	}
	gone := s.cookie("")
	gone.MaxAge = -1
	http.SetCookie(w, gone)
	s.answer(w, http.StatusOK, map[string]bool{"signedIn": false})
	return nil
}

func (s *Server) devices(w http.ResponseWriter, r *http.Request, v *visitor) error {
	list, err := s.Store.List(r.Context(), v.person.ID, s.Now())
	if err != nil {
		return err
	}
	type item struct {
		ID     int64  `json:"id"`
		Device string `json:"device"`
		Shared bool   `json:"shared"`
		UsedAt int64  `json:"usedAt"`
		This   bool   `json:"this"`
	}
	devices := make([]item, 0, len(list))
	for _, d := range list {
		devices = append(devices, item{d.ID, d.Device, d.Shared, d.UsedAt.UnixMilli(), d.ID == v.signIn.ID})
	}
	s.answer(w, http.StatusOK, map[string]any{"devices": devices})
	return nil
}

func (s *Server) endDevice(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		return errNotFound
	}
	last, err := s.Store.End(r.Context(), v.person.ID, id)
	if errors.Is(err, store.ErrNotFound) {
		return errNotFound
	} else if err != nil {
		return err
	}
	if last != nil {
		s.leaveApps(r.Context(), *last)
	}
	s.live.tell(v.person.ID) // the device asks for something, and learns that it is out
	s.answer(w, http.StatusOK, map[string]bool{"ended": true})
	return nil
}

// shareDevice makes this device a screen for the whole home. There is no way back but to sign in: whoever stands in the
// kitchen must not get at the lists of the person who set it up.
func (s *Server) shareDevice(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if err := s.Store.ShareDevice(r.Context(), v.signIn.ID); err != nil {
		return err
	}
	s.answer(w, http.StatusOK, map[string]bool{"shared": true})
	return nil
}

// errNotHere keeps whoever stands in the kitchen from signing out someone's phone.
var errNotHere = &failure{http.StatusForbidden, "not_here", "Do this on your own phone, not on the shared screen."}
