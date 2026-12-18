package server

import (
	"cmp"
	"context"
	"crypto/subtle"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// setup connects the home to a workspace. It works inside the session that the owner's password opened, or with an admin
// token the owner gave instead, because a token limited to the workspace cannot share lists; the session is closed and
// the admin token deleted at the end, and neither is stored.
type setup struct {
	mu   sync.Mutex
	code string
	open map[string]*setupSession
}

type setupSession struct {
	signIn *opentodo.SignIn
	until  time.Time
}

const setupFor = 15 * time.Minute

var (
	errSetupCode = &failure{http.StatusUnauthorized, "setup_code", "That is not the code of this server."}
	errSetupOver = &failure{http.StatusGone, "setup_over", "This took too long. Start again."}
	errNotOwner  = &failure{http.StatusForbidden, "not_owner", "Only the owner of the workspace can do this."}
)

func (s *Server) setupRoutes() {
	const why = "there is no household to protect yet, and it needs the code from the log or the owner's password"
	s.handle("POST /api/setup/start", public(why), s.setupStart)
	s.handle("POST /api/setup/code", public(why), s.setupCode)
	s.handle("POST /api/setup/create", public("an empty OpenTodo has no account to protect, and only this server has its token"), s.setupCreate)
	s.handle("POST /api/setup/address", public("there is no household yet, and it needs the code from the log"), s.setupAddress)
	s.handle("POST /api/setup/plan", public("needs the secret that start gave"), s.setupPlan)
	s.handle("POST /api/setup/finish", public("needs the secret that start gave"), s.setupFinish)
}

// SetupCode is what the first person types to prove that they run the server: the one they chose, or a new one at each
// start. It is empty once the home is connected.
func (s *Server) SetupCode(ctx context.Context) (string, error) {
	connected, err := s.connected(ctx)
	if err != nil || connected {
		return "", err
	}
	s.setup.mu.Lock()
	defer s.setup.mu.Unlock()
	if s.setup.code == "" {
		s.setup.code = cmp.Or(s.Config.SetupCode, logCode())
	}
	return s.setup.code, nil
}

// LogSetupCode writes the code where whoever runs this server finds it, unless they chose it themselves.
func (s *Server) LogSetupCode(ctx context.Context) error {
	code, err := s.SetupCode(ctx)
	if err != nil || code == "" {
		return err
	}
	if s.Config.SetupCode != "" {
		s.Log.Info("this home is not connected yet: open the address and enter the code you set in OTF_SETUP_CODE")
		return nil
	}
	s.Log.Info("this home is not connected yet: open the address from the home network, or enter this code", "code", code)
	return nil
}

// logCode is made to be read in a log and typed.
func logCode() string {
	text := secret()
	return text[:4] + "-" + text[4:8] + "-" + text[8:12]
}

func sameCode(a, b string) bool {
	plain := func(c string) []byte {
		return []byte(strings.ToUpper(strings.NewReplacer("-", "", " ", "").Replace(c)))
	}
	return subtle.ConstantTimeCompare(plain(a), plain(b)) == 1
}

func (s *Server) connected(ctx context.Context) (bool, error) {
	workspace, err := s.Store.Workspace(ctx)
	return workspace != "", err
}

// checkCode lets in whoever has the code, anyone on the home network, or anyone once the home is connected: then only its
// owner gets further.
func (s *Server) checkCode(r *http.Request, code string) error {
	want, err := s.SetupCode(r.Context())
	if err != nil {
		return err
	}
	if want != "" && !fromHome(r) && !sameCode(code, want) {
		return errSetupCode
	}
	return nil
}

func (s *Server) setupStart(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		SetupCode string `json:"setupCode"`
		Email     string `json:"email"`
		Password  string `json:"password"`
		// Token is an admin token, for an owner who signs in to OpenTodo without a password.
		Token string `json:"token"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		if err := s.checkCode(r, in.SetupCode); err != nil {
			return err
		}
		if in.Token != "" {
			got, err := s.openTodo.Lend(r.Context(), strings.TrimSpace(in.Token))
			if err != nil {
				return refused(err, errNotAdmin)
			}
			return s.setupOpen(w, r, got)
		}
		if in.Email == "" { // asks about the code alone
			answer := map[string]any{"ok": true}
			if connected, err := s.connected(r.Context()); err != nil {
				return err
			} else if !connected { // a stranger learns nothing about a home that is there
				answer["fixed"], answer["address"] = s.AddressFixed, s.address()
				answer["create"] = s.canCreate(r.Context())
			}
			s.answer(w, http.StatusOK, answer)
			return nil
		}
		got, err := s.openTodo.SignIn(r.Context(), strings.TrimSpace(in.Email), in.Password)
		if err != nil {
			return refused(err, errNoMatch)
		}
		if got.Challenge != "" {
			s.answer(w, http.StatusOK, map[string]string{"challenge": got.Challenge})
			return nil
		}
		return s.setupOpen(w, r, got)
	})
}

func (s *Server) setupCode(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		SetupCode string `json:"setupCode"`
		Challenge string `json:"challenge"`
		Code      string `json:"code"`
		Recovery  bool   `json:"recovery"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		if err := s.checkCode(r, in.SetupCode); err != nil {
			return err
		}
		got, err := s.openTodo.SecondFactor(r.Context(), in.Challenge, strings.TrimSpace(in.Code), in.Recovery)
		if err != nil {
			return refused(err, errWrongCode)
		}
		return s.setupOpen(w, r, got)
	})
}

// setupAddress says where OpenTodo is, before anyone signs in to it.
func (s *Server) setupAddress(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		SetupCode string `json:"setupCode"`
		Address   string `json:"address"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.limited(w, r, func() error {
		if connected, err := s.connected(r.Context()); err != nil {
			return err
		} else if connected {
			return errSetupOver
		}
		if err := s.checkCode(r, in.SetupCode); err != nil {
			return err
		}
		found, err := s.lookAt(r.Context(), in.Address)
		if err != nil {
			return err
		}
		if err := s.moveTo(r.Context(), found); err != nil {
			return err
		}
		s.answer(w, http.StatusOK, map[string]bool{"ok": true})
		return nil
	})
}

type choice struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// owned lists the workspaces a person can connect: theirs, never the personal one, and only the connected one if any.
func (s *Server) owned(ctx context.Context, got *opentodo.SignIn) ([]choice, error) {
	connected, err := s.Store.Workspace(ctx)
	if err != nil {
		return nil, err
	}
	all, err := got.Session.Workspaces(ctx)
	if err != nil {
		return nil, refused(err, errNotOwner)
	}
	list := []choice{}
	for _, w := range all {
		if w.OwnerID == got.User.ID && !w.Default && (connected == "" || connected == w.ID) {
			list = append(list, choice{w.ID, w.Name})
		}
	}
	if connected != "" && len(list) == 0 {
		return nil, errNotOwner
	}
	return list, nil
}

func (s *Server) setupOpen(w http.ResponseWriter, r *http.Request, got *opentodo.SignIn) error {
	list, err := s.owned(r.Context(), got)
	if err != nil {
		s.closeSession(r.Context(), got.Session)
		return err
	}
	id := secret()
	s.setup.mu.Lock()
	if s.setup.open == nil {
		s.setup.open = map[string]*setupSession{}
	}
	s.setup.open[id] = &setupSession{got, s.Now().Add(setupFor)}
	s.setup.mu.Unlock()
	s.answer(w, http.StatusOK, map[string]any{"setup": id, "workspaces": list})
	return nil
}

// forget makes the next setup need a new code, and those that are under way end soon.
func (p *setup) forget() {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.code = ""
	for _, o := range p.open {
		o.until = time.Time{}
	}
}

// endSetups closes the sessions of those who began and did not finish in time.
func (s *Server) endSetups(ctx context.Context) {
	s.setup.mu.Lock()
	var old []*opentodo.Caller
	for id, o := range s.setup.open {
		if s.Now().After(o.until) {
			old = append(old, o.signIn.Session)
			delete(s.setup.open, id)
		}
	}
	s.setup.mu.Unlock()
	for _, session := range old {
		s.closeSession(ctx, session)
	}
}

type setupInput struct {
	Setup     string            `json:"setup"`
	Workspace string            `json:"workspace"`
	Lang      string            `json:"lang"`
	Use       map[string]string `json:"use"`
	// People are the members who are in the home, besides the owner; everyone when it is missing.
	People []string `json:"people"`
	device
}

// resume finds the session of an earlier step and checks the workspace again.
func (s *Server) resume(ctx context.Context, in setupInput) (*opentodo.SignIn, error) {
	s.setup.mu.Lock()
	open := s.setup.open[in.Setup]
	s.setup.mu.Unlock()
	if open == nil || s.Now().After(open.until) {
		return nil, errSetupOver
	}
	list, err := s.owned(ctx, open.signIn)
	if err != nil {
		return nil, err
	}
	for _, w := range list {
		if w.ID == in.Workspace {
			return open.signIn, nil
		}
	}
	return nil, errNotOwner
}

func workspaceOf(ctx context.Context, got *opentodo.SignIn, id string) (*opentodo.Workspace, error) {
	all, err := got.Session.Workspaces(ctx)
	if err != nil {
		return nil, refused(err, errSetupOver)
	}
	for _, w := range all {
		if w.ID == id {
			return &w, nil
		}
	}
	return nil, errNotOwner
}

func (s *Server) setupPlan(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in setupInput
	if err := read(r, &in); err != nil {
		return err
	}
	got, err := s.resume(r.Context(), in)
	if err != nil {
		return err
	}
	plan, err := s.home.Plan(r.Context(), got.Session, in.Workspace, in.Lang)
	if err != nil {
		return refused(err, errSetupOver)
	}
	answer := map[string]any{"lists": plan}
	connected, err := s.connected(r.Context())
	if err != nil {
		return err
	}
	if !connected { // later, people come and go on the Home screen
		home, err := workspaceOf(r.Context(), got, in.Workspace)
		if err != nil {
			return err
		}
		people := []choice{}
		for _, m := range household.Others(*home) {
			people = append(people, choice{m.UserID, m.Name})
		}
		answer["people"] = people
	}
	s.answer(w, http.StatusOK, answer)
	return nil
}

func (s *Server) setupFinish(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in setupInput
	if err := read(r, &in); err != nil {
		return err
	}
	got, err := s.resume(r.Context(), in)
	if err != nil {
		return err
	}
	if connected, err := s.connected(r.Context()); err != nil {
		return err
	} else if !connected {
		home, err := workspaceOf(r.Context(), got, in.Workspace)
		if err != nil {
			return err
		}
		if err := s.home.Choose(r.Context(), *home, in.People); err != nil {
			return err
		}
	}
	if err := s.home.Prepare(r.Context(), got.Session, in.Workspace, in.Lang, in.Use); err != nil {
		s.Log.Warn("setup did not finish; run again, it goes on from here", "error", err)
		return refused(err, errSetupOver)
	}
	if connected, err := s.connected(r.Context()); err != nil {
		return err
	} else if !connected {
		if err := s.learn(r); err != nil {
			return err
		}
	}
	if err := s.Store.SetWorkspace(r.Context(), in.Workspace); err != nil {
		return err
	}
	if err := s.giveToken(w, r, got, in.Workspace, in.device); err != nil {
		return err
	}
	s.setup.mu.Lock()
	delete(s.setup.open, in.Setup)
	s.setup.mu.Unlock()
	s.closeSession(r.Context(), got.Session)
	s.live.tell("")
	return nil
}
