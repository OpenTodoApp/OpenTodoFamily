package server

import (
	"context"
	"errors"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// changeCode proves that whoever changes the connection runs this server. Everyone's tokens go to the address they give,
// so being signed in is not enough.
type changeCode struct {
	mu    sync.Mutex
	code  string
	until time.Time
}

var (
	errAddress  = &failure{http.StatusUnprocessableEntity, "address", "That is not an address such as https://todo.example.com."}
	errPlain    = &failure{http.StatusUnprocessableEntity, "address_plain", "On the internet the address must begin with https."}
	errNobody   = &failure{http.StatusUnprocessableEntity, "address_silent", "There is no OpenTodo at this address, as far as the server can see."}
	errOld      = &failure{http.StatusUnprocessableEntity, "address_old", "This OpenTodo is too old. It must be 1.18 or later."}
	errAnother  = &failure{http.StatusUnprocessableEntity, "address_other", "This home is not in the OpenTodo at that address."}
	errFixed    = &failure{http.StatusConflict, "address_fixed", "The address is set on the server, in OTF_OPENTODO_URL."}
	versionWait = 5 * time.Second
)

func (s *Server) connectionRoutes() {
	s.handle("GET /api/connection", signedIn, s.connection)
	s.handle("POST /api/connection/code", signedIn, s.connectionCode)
	s.handle("POST /api/connection", signedIn, s.changeConnection)
	s.handle("POST /api/connection/end", signedIn, s.endConnection)
}

func (s *Server) address() string {
	if u := s.openTodo.Base(); u != nil {
		return u.String()
	}
	return ""
}

// link is where a phone can open OpenTodo, or empty: inside Docker the server may know it by a name of its own. Then, with
// OpenTodoPort, it is that port on the host this app was opened at.
func (s *Server) link(r *http.Request) string {
	if s.OpenTodoLink != nil {
		return s.OpenTodoLink.String()
	}
	u := s.openTodo.Base()
	if u == nil {
		return ""
	}
	if ip, err := netip.ParseAddr(u.Hostname()); err == nil && ip.IsLoopback() || err != nil && !strings.Contains(u.Hostname(), ".") {
		if s.OpenTodoPort == "" || r == nil {
			return ""
		}
		scheme := "http"
		if r.TLS != nil {
			scheme = "https"
		}
		host := r.Host
		if h, _, err := net.SplitHostPort(r.Host); err == nil {
			host = h
		}
		if host == "" {
			return ""
		}
		return (&url.URL{Scheme: scheme, Host: net.JoinHostPort(strings.Trim(host, "[]"), s.OpenTodoPort)}).String()
	}
	return u.String()
}

// connection says where OpenTodo is and whether it answers, and whose account this is.
func (s *Server) connection(w http.ResponseWriter, r *http.Request, v *visitor) error {
	ctx, cancel := context.WithTimeout(r.Context(), versionWait)
	defer cancel()
	answer := map[string]any{"address": s.address(), "link": s.link(r), "fixed": s.AddressFixed}
	if version, err := s.openTodo.WithToken(v.person.Token).Version(ctx); err == nil {
		answer["version"] = version
	}
	if answer["version"] != nil && !v.signIn.Shared {
		err := s.asPerson(ctx, v, func(by household.Actor) error {
			me, err := by.Caller.Me(ctx)
			if err == nil {
				answer["email"] = me.Email
			}
			return err
		})
		if errors.Is(err, errSignedOut) {
			return err
		}
	}
	s.answer(w, http.StatusOK, answer)
	return nil
}

// connectionCode writes a code in the server's log. Asked again, it writes the same one.
func (s *Server) connectionCode(w http.ResponseWriter, _ *http.Request, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	s.change.mu.Lock()
	defer s.change.mu.Unlock()
	if now := s.Now(); s.change.code == "" || now.After(s.change.until) {
		s.change.code, s.change.until = logCode(), now.Add(setupFor)
	}
	s.Log.Info("someone wants to change the connection to OpenTodo: if it is you, enter this code in the app", "person", v.person.Name, "code", s.change.code)
	s.answer(w, http.StatusOK, map[string]bool{"ok": true})
	return nil
}

// withCode runs a change of the connection once the code is right, and only one at a time. The code is used up when it
// succeeds.
func (s *Server) withCode(w http.ResponseWriter, r *http.Request, v *visitor, code string, do func() error) error {
	if v.signIn.Shared {
		return errNotHere
	}
	return s.limited(w, r, func() error {
		s.change.mu.Lock()
		defer s.change.mu.Unlock()
		chosen := s.Config.SetupCode != "" && sameCode(code, s.Config.SetupCode)
		if !chosen && (s.change.code == "" || s.Now().After(s.change.until) || !sameCode(code, s.change.code)) {
			return errSetupCode
		}
		err := do()
		if err == nil {
			s.change.code = ""
		}
		return err
	})
}

// lookAt finds an OpenTodo at an address, and changes nothing.
func (s *Server) lookAt(ctx context.Context, address string) (*opentodo.Client, error) {
	if s.AddressFixed {
		return nil, errFixed
	}
	u, err := opentodo.ParseAddress(address)
	if err != nil {
		return nil, errAddress
	}
	if err := opentodo.CheckPlain(ctx, u); err != nil {
		return nil, errPlain
	}
	found := opentodo.New(u)
	version, err := found.WithToken("").Version(ctx)
	if err != nil {
		s.Log.Warn("no OpenTodo at the address that was given", "error", err)
		return nil, errNobody
	}
	if opentodo.CheckVersion(version) != nil {
		return nil, errOld
	}
	return found, nil
}

func (s *Server) moveTo(ctx context.Context, found *opentodo.Client) error {
	to := found.Base()
	if err := s.Store.SetOpenTodoAddress(ctx, to); err != nil {
		return err
	}
	s.openTodo.Move(to)
	return nil
}

// changeConnection follows the same OpenTodo to another address. Everyone stays signed in.
func (s *Server) changeConnection(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		Code    string `json:"code"`
		Address string `json:"address"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.withCode(w, r, v, in.Code, func() error {
		ctx := r.Context()
		found, err := s.lookAt(ctx, in.Address)
		if err != nil {
			return err
		}
		workspace, err := s.Store.Workspace(ctx)
		if err != nil {
			return err
		}
		list, err := found.WithToken(v.person.Token).Workspaces(ctx)
		if errors.Is(err, opentodo.ErrUnreachable) {
			return errNobody
		}
		if err != nil || !has(list, workspace) {
			return errAnother
		}
		if err := s.moveTo(ctx, found); err != nil {
			return err
		}
		s.Log.Info("OpenTodo is at another address now", "address", s.address())
		s.live.tell("")
		return s.connection(w, r, v)
	})
}

// endConnection forgets the home, so that setup can connect another. OpenTodo keeps everything.
func (s *Server) endConnection(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		Code string `json:"code"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	return s.withCode(w, r, v, in.Code, func() error {
		ctx, cancel := afterwards(r.Context())
		defer cancel()
		if err := s.asPerson(ctx, v, func(by household.Actor) error { return s.home.RestoreAll(ctx, by) }); err != nil {
			s.Log.Warn("chores taken for one day stay with whoever took them", "error", err)
		}
		people, err := s.Store.Tokens(ctx, s.Now())
		if err != nil {
			return err
		}
		if err := s.Store.Disconnect(context.WithoutCancel(ctx)); err != nil {
			return err
		}
		s.leaveApps(ctx, people...)
		s.undos.forget()
		s.setup.forget()
		s.live.tell("")
		if err := s.LogSetupCode(context.WithoutCancel(ctx)); err != nil {
			return err
		}
		gone := s.cookie("")
		gone.MaxAge = -1
		http.SetCookie(w, gone)
		s.answer(w, http.StatusOK, map[string]bool{"ended": true})
		return nil
	})
}
