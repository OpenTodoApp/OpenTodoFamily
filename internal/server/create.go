package server

import (
	"context"
	"errors"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"os"
	"strings"
	"sync"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// The bundle's setup (install-in-one-step): this server holds the setup token of the OpenTodo it was started with, so the
// first person creates their OpenTodo account and the home's workspace here, and nobody else can claim that OpenTodo.

var (
	errCannotCreate = &failure{http.StatusConflict, "cannot_create", "OpenTodo already has accounts: sign in with yours."}
	errNotAccepted  = &failure{http.StatusBadRequest, "not_accepted", "OpenTodo did not accept that email or password."}
)

// createLock makes a double tap create one account and one workspace.
var createLock sync.Mutex

// EnsureSetupToken writes a new setup token to path unless the file holds one, readable by this server's user alone.
func EnsureSetupToken(path string) error {
	if path == "" {
		return nil
	}
	if text, err := os.ReadFile(path); err == nil && strings.TrimSpace(string(text)) != "" {
		return nil
	} else if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	return os.WriteFile(path, []byte(secret()+"\n"), 0o600)
}

// setupToken is the token in the file, or empty when there is none.
func (s *Server) setupToken() string {
	if s.SetupTokenFile == "" {
		return ""
	}
	text, err := os.ReadFile(s.SetupTokenFile)
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(text))
}

// dropSetupToken removes the file once OpenTodo has its owner: the token no longer guards anything.
func (s *Server) dropSetupToken() {
	if s.SetupTokenFile == "" {
		return
	}
	if err := os.Remove(s.SetupTokenFile); err != nil && !errors.Is(err, os.ErrNotExist) {
		s.Log.Warn("could not remove OpenTodo's setup token; remove it by hand", "file", s.SetupTokenFile, "error", err)
	}
}

// canCreate says whether the first person may create OpenTodo's first account here: Family holds a setup token and
// OpenTodo has no accounts. An OpenTodo too old to read the token's file takes the account from this server all the same.
func (s *Server) canCreate(ctx context.Context) bool {
	if s.setupToken() == "" {
		return false
	}
	empty, err := s.openTodo.Empty(ctx)
	if err != nil {
		return false
	}
	if !empty {
		s.dropSetupToken()
	}
	return empty
}

// fromHome says whether a request comes straight from the home network or this machine, to a home address, from this
// app's own page. Forwarded headers are not believed: behind a proxy every request looks local, so a server behind one
// sets OTF_SETUP_CODE or reads the log. The address must be one only a home uses, because Docker can make a request
// from the internet look local, and a page elsewhere can give its own name a home address.
func fromHome(r *http.Request) bool {
	if r.Header.Get("Forwarded") != "" || r.Header.Get("X-Forwarded-For") != "" {
		return false
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return false
	}
	ip, err := netip.ParseAddr(host)
	if err != nil || !homeIP(ip) {
		return false
	}
	if !homeName(hostOnly(r.Host)) {
		return false
	}
	if origin := r.Header.Get("Origin"); origin != "" {
		u, err := url.Parse(origin)
		if err != nil || !strings.EqualFold(u.Host, r.Host) {
			return false
		}
	}
	return true
}

func homeIP(ip netip.Addr) bool {
	ip = ip.Unmap()
	return ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast()
}

func hostOnly(hostport string) string {
	if h, _, err := net.SplitHostPort(hostport); err == nil {
		return h
	}
	return strings.Trim(hostport, "[]")
}

// homeName is an address that only the home network answers: one of its own numbers, this machine, or a name that the
// internet does not have.
func homeName(host string) bool {
	host = strings.TrimSuffix(strings.ToLower(host), ".")
	if ip, err := netip.ParseAddr(host); err == nil {
		return homeIP(ip)
	}
	if host == "" {
		return false
	}
	if !strings.Contains(host, ".") {
		return true
	}
	for _, suffix := range []string{".local", ".lan", ".home", ".home.arpa", ".internal", ".localhost"} {
		if strings.HasSuffix(host, suffix) {
			return true
		}
	}
	return false
}

// setupCreate makes the owner of an empty OpenTodo, signs them in and gives them a workspace for the home; from there the
// setup goes on as after a sign-in. Tapped twice, the second one finds the account and the workspace and goes on.
func (s *Server) setupCreate(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	var in struct {
		SetupCode string `json:"setupCode"`
		Name      string `json:"name"`
		Email     string `json:"email"`
		Password  string `json:"password"`
		Lang      string `json:"lang"`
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
		createLock.Lock()
		defer createLock.Unlock()
		ctx := r.Context()
		email := strings.TrimSpace(in.Email)
		if s.canCreate(ctx) {
			if err := s.openTodo.Register(ctx, strings.TrimSpace(in.Name), email, in.Password, s.setupToken()); err != nil {
				var e *opentodo.Error
				if errors.As(err, &e) && e.Status == http.StatusBadRequest && e.Message != "" {
					return &failure{http.StatusBadRequest, "not_accepted", e.Message}
				}
				return refused(err, errNotAccepted)
			}
			s.dropSetupToken()
		} else if s.setupToken() == "" && !s.madeHere(ctx, email) {
			return errCannotCreate
		}
		got, err := s.openTodo.SignIn(ctx, email, in.Password)
		if err != nil {
			return refused(err, errNoMatch)
		}
		if got.Challenge != "" { // a new account has no second factor; one that had it was not made here
			return errCannotCreate
		}
		list, err := s.owned(ctx, got)
		if err != nil {
			s.closeSession(ctx, got.Session)
			return err
		}
		if len(list) == 0 {
			if _, err := got.Session.CreateWorkspace(ctx, homeTitle(in.Lang)); err != nil {
				s.closeSession(ctx, got.Session)
				return refused(err, errSetupOver)
			}
		}
		return s.setupOpen(w, r, got)
	})
}

// madeHere lets a second tap through: the token is gone because the first one made the account a moment ago.
func (s *Server) madeHere(_ context.Context, email string) bool {
	s.setup.mu.Lock()
	defer s.setup.mu.Unlock()
	for _, o := range s.setup.open {
		if strings.EqualFold(o.signIn.User.Email, email) {
			return true
		}
	}
	return false
}

func homeTitle(lang string) string {
	switch {
	case strings.HasPrefix(lang, "it"):
		return "Casa"
	case strings.HasPrefix(lang, "ru"):
		return "Дом"
	}
	return "Home"
}
