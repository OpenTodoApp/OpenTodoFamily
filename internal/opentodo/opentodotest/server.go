// Package opentodotest starts a throwaway OpenTodo server with a made-up household, for the contract tests.
package opentodotest

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Password is everybody's.
const Password = "correct-horse-battery-9"

// Person is an account of the throwaway server.
type Person struct {
	ID, Name, Email string
	// Session is signed in with the password.
	Session *opentodo.Caller
	cookies []*http.Cookie
}

// Server is a running OpenTodo: Ari owns the workspace, Sam is a member, Kai has an account but is not in it.
type Server struct {
	URL           *url.URL
	Client        *opentodo.Client
	WorkspaceID   string
	Ari, Sam, Kai Person
}

// Start runs the OpenTodo binary named by OTF_TEST_OPENTODO, or skips the test without one.
func Start(t *testing.T) *Server {
	t.Helper()
	s := launch(t, "contract-setup-token")
	s.Ari = s.register(t, "Ari", map[string]string{"setupToken": "contract-setup-token"})
	var workspace struct{ ID string }
	s.Post(t, s.Ari, "/workspaces", map[string]any{"name": "Home"}, &workspace)
	s.WorkspaceID = workspace.ID
	s.Sam = s.register(t, "Sam", map[string]string{"workspaceInvite": s.invite(t)})
	s.Kai = s.register(t, "Kai", map[string]string{"workspaceInvite": s.invite(t)})
	s.call(t, http.MethodPost, s.Kai, "/workspaces/"+s.WorkspaceID+"/leave", map[string]any{}, nil)
	return s
}

// StartEmpty runs an OpenTodo with no accounts yet, which asks for setupToken before its first account.
func StartEmpty(t *testing.T, setupToken string) *Server {
	t.Helper()
	return launch(t, setupToken)
}

func launch(t *testing.T, setupToken string) *Server {
	t.Helper()
	binary := os.Getenv("OTF_TEST_OPENTODO")
	if binary == "" {
		t.Skip("set OTF_TEST_OPENTODO to an OpenTodo binary to run the contract tests")
	}
	free, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	addr := free.Addr().String()
	_ = free.Close()
	var log bytes.Buffer
	cmd := exec.Command(binary)
	cmd.Env = append(os.Environ(), "OPENTODO_ADDR="+addr, "OPENTODO_DATA_DIR="+t.TempDir(),
		"OPENTODO_BASE_URL=https://todo.example.com", "OPENTODO_SETUP_TOKEN="+setupToken, "OPENTODO_CALENDAR_FEEDS=true")
	cmd.Stdout, cmd.Stderr = &log, &log
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_ = cmd.Process.Signal(os.Interrupt)
		_ = cmd.Wait()
		if t.Failed() {
			t.Logf("OpenTodo said:\n%s", tail(log.String(), 2000))
		}
	})
	s := &Server{URL: &url.URL{Scheme: "http", Host: addr}}
	s.Client = opentodo.New(s.URL)
	for deadline := time.Now().Add(20 * time.Second); ; time.Sleep(50 * time.Millisecond) {
		answer, err := http.Get(s.URL.String() + "/api/v1/health")
		if err == nil {
			_ = answer.Body.Close()
			break
		}
		if time.Now().After(deadline) {
			t.Fatal("OpenTodo did not start")
		}
	}
	return s
}

// Join adds another member to the workspace.
func (s *Server) Join(t *testing.T, name string) Person {
	t.Helper()
	return s.register(t, name, map[string]string{"workspaceInvite": s.invite(t)})
}

// Leave takes someone out of the workspace.
func (s *Server) Leave(t *testing.T, p Person) {
	t.Helper()
	s.call(t, http.MethodPost, p, "/workspaces/"+s.WorkspaceID+"/leave", map[string]any{}, nil)
}

// Return lets someone with an account into the workspace.
func (s *Server) Return(t *testing.T, p Person) {
	t.Helper()
	s.call(t, http.MethodPost, p, "/workspace-invites/"+s.invite(t)+"/accept", map[string]any{}, nil)
}

func tail(s string, n int) string { return s[max(0, len(s)-n):] }

func (s *Server) invite(t *testing.T) string {
	t.Helper()
	var invite struct{ Link string }
	s.Post(t, s.Ari, "/workspaces/"+s.WorkspaceID+"/invites", map[string]any{"role": "member"}, &invite)
	return invite.Link[strings.LastIndex(invite.Link, "/")+1:]
}

func (s *Server) register(t *testing.T, name string, with map[string]string) Person {
	t.Helper()
	p := Person{Name: name, Email: strings.ToLower(name) + "@example.com"}
	body := map[string]string{"name": name, "email": p.Email, "password": Password}
	for k, v := range with {
		body[k] = v
	}
	s.Post(t, p, "/auth/register", body, nil)
	in, err := s.Client.SignIn(context.Background(), p.Email, Password)
	if err != nil {
		t.Fatal(err)
	}
	p.ID, p.Session, p.cookies = in.User.ID, in.Session, in.Session.Cookies()
	return p
}

// Post makes a call the app itself never makes, such as preparing a workspace.
func (s *Server) Post(t *testing.T, as Person, path string, body, into any) {
	t.Helper()
	s.call(t, http.MethodPost, as, path, body, into)
}

func (s *Server) Put(t *testing.T, as Person, path string, body any) {
	t.Helper()
	s.call(t, http.MethodPut, as, path, body, nil)
}

func (s *Server) call(t *testing.T, method string, as Person, path string, body, into any) {
	t.Helper()
	text, _ := json.Marshal(body)
	r, _ := http.NewRequest(method, s.URL.String()+"/api/v1"+path, bytes.NewReader(text))
	r.Header.Set("Content-Type", "application/json")
	for _, c := range as.cookies {
		r.AddCookie(c)
	}
	answer, err := http.DefaultClient.Do(r)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = answer.Body.Close() }()
	content, _ := io.ReadAll(answer.Body)
	if answer.StatusCode >= 300 {
		t.Fatal(fmt.Errorf("%s %s: %d %s", method, path, answer.StatusCode, content))
	}
	if into != nil {
		if err := json.Unmarshal(content, into); err != nil {
			t.Fatal(err)
		}
	}
}

// Token makes a person's token for the workspace and returns a caller that uses it.
func (s *Server) Token(t *testing.T, p Person) (*opentodo.Caller, *opentodo.Token) {
	t.Helper()
	token, err := p.Session.NewToken(context.Background(), "OpenTodo Family", s.WorkspaceID)
	if err != nil {
		t.Fatal(err)
	}
	return s.Client.WithToken(token.Secret), token
}

// NewToken makes a token for the whole account with a scope, as a person does in OpenTodo's settings, and returns its secret.
func (s *Server) NewToken(t *testing.T, p Person, scope string) string {
	t.Helper()
	var got struct{ Secret string }
	s.Post(t, p, "/tokens", map[string]string{"name": "pasted, " + scope, "scope": scope}, &got)
	return got.Secret
}

// Get reads something the app itself never reads.
func (s *Server) Get(t *testing.T, as Person, path string, into any) {
	t.Helper()
	s.call(t, http.MethodGet, as, path, nil, into)
}

// EnableSecondFactor switches a person's second factor on and returns its secret. code computes a code from a secret.
func (s *Server) EnableSecondFactor(t *testing.T, p *Person, code func(secret string, at time.Time) string) string {
	t.Helper()
	var setup struct{ Secret string }
	s.Post(t, *p, "/mfa/totp/enroll", map[string]any{}, &setup)
	s.Post(t, *p, "/mfa/totp/confirm", map[string]string{"code": code(setup.Secret, time.Now())}, nil)
	return setup.Secret
}

// AllowPrivate lets OpenTodo open addresses on this computer, as its owner can.
func (s *Server) AllowPrivate(t *testing.T) {
	t.Helper()
	s.call(t, http.MethodPut, s.Ari, "/settings/webhooks", map[string]bool{"allowPrivate": true}, nil)
}
