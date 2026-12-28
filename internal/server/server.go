// Package server answers the browsers of the home.
package server

import (
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"io/fs"
	"log/slog"
	"net/http"
	"net/url"
	"path"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	"unicode/utf8"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/push"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// Config is what a Server needs.
type Config struct {
	// PublicURL is the address people open, or nil when it was not set: then it is the one where the home is connected.
	PublicURL *url.URL
	// LearnedURL is that one, if the home was connected before.
	LearnedURL *url.URL
	// SetupCode replaces the one in the log, if it is not empty.
	SetupCode string
	// OpenTodoURL is the address of the OpenTodo server, or nil when nobody has given it yet.
	OpenTodoURL *url.URL
	// AddressFixed says that the address is in the server's own settings, where the app cannot change it.
	AddressFixed bool
	// OpenTodoLink is where people open OpenTodo, when that is not OpenTodoURL.
	OpenTodoLink *url.URL
	// OpenTodoPort is the port people open OpenTodo at, on the host they opened this app at, when OpenTodoURL is a name
	// only this server knows, as inside a Compose file.
	OpenTodoPort string
	// SetupTokenFile holds the setup token of the OpenTodo this server was started with (install-in-one-step).
	SetupTokenFile string
	Store          *store.Store
	App            fs.FS
	Log            *slog.Logger
	// Now is the clock; nothing else here asks for the time.
	Now func() time.Time
}

// Server is the http.Handler of the app.
type Server struct {
	Config
	public      atomic.Pointer[url.URL]
	mux         *http.ServeMux
	routes      []route
	openTodo    *opentodo.Client
	home        *household.Home
	limit       limiter
	undos       undos
	live        live
	setup       setup
	change      changeCode
	push        *push.Sender // nil until needed
	pushLock    sync.Mutex
	mealieState mealieState

	pollEvery time.Duration
	tellAfter time.Duration
	closing   chan struct{}
	look      chan struct{} // asks for a poll now
	closeOnce sync.Once
}

type route struct {
	pattern string
	policy  policy
}

// policy says who may call a route. The zero value is not a policy, so that one cannot be forgotten.
type policy struct{ kind, reason string }

var signedIn = policy{kind: "signed in"}

// public opens a route to anyone. The reason is for the reader.
func public(reason string) policy { return policy{"public", reason} }

// visitor is who asks, and on which device; nil on a public route without a sign-in.
type visitor struct {
	signIn *store.SignIn
	person *store.Person
}

type handler func(w http.ResponseWriter, r *http.Request, v *visitor) error

// maxBody is far more than any change needs, but for the one that has a picture.
const (
	maxBody    = 64 << 10
	maxPicture = 512 << 10
)

// New makes the server.
func New(c Config) *Server {
	s := &Server{Config: c, mux: http.NewServeMux(), openTodo: opentodo.New(c.OpenTodoURL), pollEvery: pollEvery, tellAfter: tellAfter, closing: make(chan struct{}), look: make(chan struct{}, 1)}
	s.public.Store(cmp.Or(c.PublicURL, c.LearnedURL))
	s.mealieState.now = make(chan struct{}, 1)
	s.home = &household.Home{Store: c.Store, Now: c.Now, Tell: s.tellSoon, Left: func(ctx context.Context, p store.Person) { s.leaveApps(ctx, p) }}
	s.handle("GET /healthz", public("the container's health check"), s.health)
	s.handle("/", public("the app's files hold no data"), s.app)
	s.handle("/api/", signedIn, func(http.ResponseWriter, *http.Request, *visitor) error { return errNotFound })
	s.signInRoutes()
	s.setupRoutes()
	s.householdRoutes()
	s.notifyRoutes()
	s.connectionRoutes()
	s.helperRoutes()
	s.mealieRoutes()
	s.handle("GET /api/apps", signedIn, s.yourApps)
	return s
}

func (s *Server) handle(pattern string, p policy, h handler) {
	if p.kind == "" || (p.kind == "public" && p.reason == "") {
		panic("route without a policy: " + pattern)
	}
	s.routes = append(s.routes, route{pattern, p})
	s.mux.HandleFunc(pattern, func(w http.ResponseWriter, r *http.Request) {
		v, err := s.visitor(r)
		switch {
		case err != nil:
		case v == nil && p.kind == signedIn.kind:
			err = errSignedOut
		case v != nil && v.signIn.Helper != "" && p.kind == signedIn.kind && p != helpersToo:
			err = errHelper
		}
		if err == nil {
			err = h(w, r, v)
		}
		if err != nil {
			s.fail(w, r, err)
		}
	})
}

const policyCSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; " +
	"connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"

// ServeHTTP puts what every answer has in common around the routes.
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	h.Set("Content-Security-Policy", policyCSP)
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("Referrer-Policy", "no-referrer")
	h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
	if s.secure() { // browsers ignore both over http
		h.Set("Cross-Origin-Opener-Policy", "same-origin")
		h.Set("Strict-Transport-Security", "max-age=31536000")
	}
	if strings.HasPrefix(r.URL.Path, "/api/") {
		h.Set("Cache-Control", "no-store")
	}
	defer func() {
		if p := recover(); p != nil {
			if p == http.ErrAbortHandler {
				panic(p)
			}
			s.fail(w, r, errors.New("panic")) // the value may hold data
		}
	}()
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		if err := s.ownOrigin(r); err != nil {
			s.fail(w, r, err)
			return
		}
		limit := int64(maxBody)
		if r.URL.Path == "/api/actions" { // read only after the sign-in was checked
			limit = maxPicture
		}
		r.Body = http.MaxBytesReader(w, r.Body, limit)
	}
	s.mux.ServeHTTP(w, r)
}

func origin(u *url.URL) string { return u.Scheme + "://" + u.Host }

func (s *Server) secure() bool {
	u := s.public.Load()
	return u != nil && u.Scheme == "https"
}

// ownOrigin refuses changes that another site asks a browser for. Without a set address, setup may come from anywhere
// until a home is connected: it needs the code, which another site does not have. Connecting then fixes the address.
func (s *Server) ownOrigin(r *http.Request) error {
	from := r.Header.Get("Origin")
	if u := s.public.Load(); u != nil && from == origin(u) {
		return nil
	}
	if s.PublicURL == nil && strings.HasPrefix(r.URL.Path, "/api/setup/") {
		if connected, err := s.connected(r.Context()); err != nil {
			return err
		} else if _, err := opentodo.ParseAddress(from); err == nil && !connected {
			return nil
		}
	}
	return errOrigin
}

// learn keeps the address where the home is being connected, when none was set.
func (s *Server) learn(r *http.Request) error {
	if s.PublicURL != nil {
		return nil
	}
	u, err := opentodo.ParseAddress(r.Header.Get("Origin"))
	if err != nil {
		return errOrigin
	}
	if err := s.Store.SetPublicAddress(r.Context(), u); err != nil {
		return err
	}
	s.public.Store(u)
	s.Log.Info("people open this app here; set OTF_PUBLIC_URL to change it", "address", u.String())
	return nil
}

func (s *Server) cookieName() string {
	if s.secure() {
		return "__Host-family" // the browser takes it only over https and for this host alone
	}
	return "family"
}

func (s *Server) cookie(secret string) *http.Cookie {
	return &http.Cookie{
		Name: s.cookieName(), Value: secret, Path: "/", MaxAge: int(store.Lasts / time.Second),
		HttpOnly: true, Secure: s.secure(), SameSite: http.SameSiteLaxMode,
	}
}

func (s *Server) visitor(r *http.Request) (*visitor, error) {
	c, err := r.Cookie(s.cookieName())
	if err != nil {
		return nil, nil
	}
	signIn, person, err := s.Store.Find(r.Context(), c.Value, s.Now())
	if errors.Is(err, store.ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &visitor{signIn, person}, nil
}

// failure is an error for a person: a short code for the app and a plain sentence.
type failure struct {
	status        int
	Code, Message string
}

func (f *failure) Error() string { return f.Code }

var (
	errSignedOut = &failure{http.StatusUnauthorized, "signed_out", "Sign in first."}
	errNotFound  = &failure{http.StatusNotFound, "not_found", "There is no such thing here."}
	errOrigin    = &failure{http.StatusForbidden, "wrong_address", "Open the app at its own address, or set OTF_PUBLIC_URL to this one."}
	errTooLarge  = &failure{http.StatusRequestEntityTooLarge, "too_large", "That is too much at once."}
	errUnclear   = &failure{http.StatusBadRequest, "unclear", "The request could not be read."}
	errInternal  = &failure{http.StatusInternalServerError, "internal", "Something went wrong. Try again."}
)

// fail answers with a known failure, or logs any other error and says only that something went wrong.
func (s *Server) fail(w http.ResponseWriter, r *http.Request, err error) {
	var f *failure
	var large *http.MaxBytesError
	var refusal *household.Refusal
	switch {
	case errors.As(err, &refusal):
		f = &failure{http.StatusConflict, refusal.Code, refusal.Message}
	case errors.As(err, &f):
	case errors.As(err, &large):
		f = errTooLarge
	case errors.Is(err, context.Canceled):
		return // nobody is listening
	default:
		f = errInternal
		s.Log.Error("request failed", "method", r.Method, "route", r.Pattern, "error", err)
	}
	s.answer(w, f.status, map[string]any{"error": map[string]string{"code": f.Code, "message": f.Message}})
}

func (s *Server) answer(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		s.Log.Debug("answer not sent", "error", err)
	}
}

// read decodes the request's body into what, refusing fields it does not know.
func read(r *http.Request, what any) error {
	d := json.NewDecoder(r.Body)
	d.DisallowUnknownFields()
	err := d.Decode(what)
	var large *http.MaxBytesError
	if err != nil && !errors.As(err, &large) {
		return errUnclear
	}
	return err
}

func (s *Server) health(w http.ResponseWriter, _ *http.Request, _ *visitor) error {
	s.answer(w, http.StatusOK, map[string]bool{"ok": true})
	return nil
}

// app serves the built files. Those in assets/ carry their content in their name and can be kept for ever.
func (s *Server) app(w http.ResponseWriter, r *http.Request, _ *visitor) error {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		return errNotFound
	}
	name := strings.TrimPrefix(path.Clean(r.URL.Path), "/")
	if name == "" {
		name = "index.html"
	}
	info, err := fs.Stat(s.App, name)
	if err != nil || info.IsDir() || strings.HasPrefix(path.Base(name), ".") {
		return errNotFound
	}
	if strings.HasPrefix(name, "assets/") {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}
	if name == "index.html" { // ServeFileFS would redirect index.html to the folder
		page, err := fs.ReadFile(s.App, name)
		if err != nil {
			return err
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, err = w.Write(page)
		return err
	}
	if at := r.URL.Query().Get("at"); name == "manifest.json" && screen.MatchString(at) {
		return s.savedFrom(w, at, r.URL.Query().Get("name"))
	}
	http.ServeFileFS(w, r, s.App, name)
	return nil
}

// screen is a page of the app, as the app writes it after the #.
var screen = regexp.MustCompile(`^(today|lists|cleaning|meals|home)(/[A-Za-z0-9-]{1,64})?$`)

// savedFrom is the manifest of an icon that opens one page of the app. Each has an id of its own, so that a device can
// have several next to each other.
func (s *Server) savedFrom(w http.ResponseWriter, at, name string) error {
	file, err := fs.ReadFile(s.App, "manifest.json")
	if err != nil {
		return err
	}
	m := map[string]any{}
	if err := json.Unmarshal(file, &m); err != nil {
		return err
	}
	m["id"], m["start_url"] = "/?at="+at, "/#/"+at
	if name = strings.TrimSpace(name); name != "" && utf8.RuneCountInString(name) <= 30 {
		m["name"], m["short_name"] = name, name
	}
	w.Header().Set("Content-Type", "application/manifest+json")
	return json.NewEncoder(w).Encode(m)
}
