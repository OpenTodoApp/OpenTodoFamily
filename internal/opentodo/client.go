// Package opentodo is the one place that knows OpenTodo's API: the few calls this app uses, as OpenTodo describes them
// in its docs/openapi.json.
package opentodo

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"sync/atomic"
	"time"
)

// Client talks to one OpenTodo server and to no other address.
type Client struct {
	base atomic.Pointer[url.URL]
	http *http.Client
}

// maxAnswer is far more than the largest household's lists.
const maxAnswer = 64 << 20

// New makes a client for the server at base, which is nil when it is not known yet.
func New(base *url.URL) *Client {
	c := &Client{http: &http.Client{
		Timeout: 15 * time.Second,
		// A redirect could lead a password or a token to another server, so none is followed.
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}
	c.base.Store(base)
	return c
}

// Base is the address of the server, or nil.
func (c *Client) Base() *url.URL { return c.base.Load() }

// Move makes this client, and everyone who uses it, talk to another address.
func (c *Client) Move(base *url.URL) { c.base.Store(base) }

// Error is a refusal by OpenTodo.
type Error struct {
	Status int
	// Code is OpenTodo's own, such as "invalid_credentials"; Message is for a log.
	Code, Message string
}

func (e *Error) Error() string {
	return fmt.Sprintf("opentodo answered %d %s: %s", e.Status, e.Code, e.Message)
}

// ErrUnreachable says that no usable answer came. A change may or may not have happened.
var ErrUnreachable = errors.New("opentodo cannot be reached")

// IsStatus says whether err is a refusal with that status.
func IsStatus(err error, status int) bool {
	var e *Error
	return errors.As(err, &e) && e.Status == status
}

// Caller is one person's way in: a password session or a token.
type Caller struct {
	client  *Client
	token   string
	cookies []*http.Cookie
	// once is the id of a token lent for one task, which SignOut deletes.
	once string
}

// WithToken makes a caller that uses an access token.
func (c *Client) WithToken(token string) *Caller { return &Caller{client: c, token: token} }

type keyed struct{}

type matching struct{}

// WithKey makes the next creation safe to send again: OpenTodo answers the same key with what it made the first time.
func WithKey(ctx context.Context, key string) context.Context {
	return context.WithValue(ctx, keyed{}, key)
}

func (c *Caller) do(ctx context.Context, method, path string, query url.Values, body, into any) (*http.Response, error) {
	var payload io.Reader
	if body != nil {
		text, err := json.Marshal(body)
		if err != nil {
			return nil, err
		}
		payload = bytes.NewReader(text)
	}
	base := c.client.Base()
	if base == nil {
		return nil, fmt.Errorf("%w: its address is not known", ErrUnreachable)
	}
	u := base.JoinPath("/api/v1", path)
	u.RawQuery = query.Encode()
	r, err := http.NewRequestWithContext(ctx, method, u.String(), payload)
	if err != nil {
		return nil, err
	}
	// On every call: OpenTodo takes a change by cookie without an Origin only when it says it is JSON.
	r.Header.Set("Content-Type", "application/json")
	if key, ok := ctx.Value(keyed{}).(string); ok && method == http.MethodPost {
		r.Header.Set("Idempotency-Key", key)
	}
	if version, ok := ctx.Value(matching{}).(string); ok {
		r.Header.Set("If-Match", `"`+version+`"`)
	}
	if c.token != "" {
		r.Header.Set("Authorization", "Bearer "+c.token)
	}
	for _, cookie := range c.cookies {
		r.AddCookie(cookie)
	}
	answer, err := c.client.http.Do(r)
	if err != nil {
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		return nil, fmt.Errorf("%w: %s %s: %w", ErrUnreachable, method, path, err)
	}
	defer func() { _ = answer.Body.Close() }()
	content, err := io.ReadAll(io.LimitReader(answer.Body, maxAnswer))
	switch {
	case err != nil:
		return nil, fmt.Errorf("%w: %s %s: %w", ErrUnreachable, method, path, err)
	case answer.StatusCode >= 500:
		return nil, fmt.Errorf("%w: %s %s: status %d", ErrUnreachable, method, path, answer.StatusCode)
	case answer.StatusCode >= 300:
		var refusal struct {
			Error struct{ Code, Message string }
		}
		_ = json.Unmarshal(content, &refusal) // the status says enough when there is no code
		return nil, &Error{answer.StatusCode, refusal.Error.Code, refusal.Error.Message}
	}
	if into != nil {
		if err := json.Unmarshal(content, into); err != nil {
			return nil, fmt.Errorf("%w: %s %s: not the answer of an OpenTodo server", ErrUnreachable, method, path)
		}
	}
	return answer, nil
}

// User is an OpenTodo account.
type User struct{ ID, Name, Email string }

// SignIn is the result of a right password: a session, or a challenge when a second factor is needed.
type SignIn struct {
	User      User
	Session   *Caller
	Challenge string
}

// SignIn opens a session with a password.
func (c *Client) SignIn(ctx context.Context, email, password string) (*SignIn, error) {
	return c.enter(ctx, "/auth/login", map[string]string{"email": email, "password": password})
}

// SecondFactor finishes a sign-in with the code of an authenticator app, or a recovery code.
func (c *Client) SecondFactor(ctx context.Context, challenge, code string, recovery bool) (*SignIn, error) {
	name := "code"
	if recovery {
		name = "recoveryCode"
	}
	return c.enter(ctx, "/auth/mfa", map[string]string{"challenge": challenge, name: code})
}

func (c *Client) enter(ctx context.Context, path string, body any) (*SignIn, error) {
	var got struct {
		User        User
		MFARequired bool
		Challenge   string
	}
	answer, err := (&Caller{client: c}).do(ctx, http.MethodPost, path, nil, body, &got)
	if err != nil {
		return nil, err
	}
	if got.MFARequired {
		return &SignIn{Challenge: got.Challenge}, nil
	}
	return &SignIn{User: got.User, Session: &Caller{client: c, cookies: answer.Cookies()}}, nil
}

// SignOut closes a session opened with a password, or deletes a token that Lend took.
func (c *Caller) SignOut(ctx context.Context) error {
	if c.once != "" {
		return c.RevokeToken(ctx, c.once)
	}
	_, err := c.do(ctx, http.MethodPost, "/auth/logout", nil, struct{}{}, nil)
	return err
}

// Lent says whether this is a token that Lend took, which SignOut deletes.
func (c *Caller) Lent() bool { return c.once != "" }

// ErrNotAdmin is a token that cannot stand in for a password: it is not an API token with admin access.
var ErrNotAdmin = errors.New("not an admin token")

// Lend takes an admin token instead of a password, for an account that has none, such as one that signs in to OpenTodo
// with single sign-on. Like a password session it can make tokens and share lists; SignOut deletes it.
func (c *Client) Lend(ctx context.Context, token string) (*SignIn, error) {
	caller := &Caller{client: c, token: token}
	var got struct {
		User User
		Auth struct {
			Method, Scope string
			TokenID       string `json:"token_id"`
		}
	}
	if _, err := caller.do(ctx, http.MethodGet, "/me", nil, nil, &got); err != nil {
		return nil, err
	}
	if got.Auth.Method != "token" || got.Auth.Scope != "admin" || got.Auth.TokenID == "" || got.User.ID == "" {
		return nil, ErrNotAdmin
	}
	caller.once = got.Auth.TokenID
	return &SignIn{User: got.User, Session: caller}, nil
}

// Token is an access token. The secret is shown once, by NewToken.
type Token struct{ ID, Secret string }

// NewToken makes a token that reads and writes in one workspace only. It needs a password session or an admin token.
func (c *Caller) NewToken(ctx context.Context, name, workspaceID string) (*Token, error) {
	var got struct {
		Secret string
		Token  struct{ ID string }
	}
	_, err := c.do(ctx, http.MethodPost, "/tokens", nil, map[string]any{"name": name, "scope": "full", "workspaces": []string{workspaceID}}, &got)
	if err != nil {
		return nil, err
	}
	return &Token{got.Token.ID, got.Secret}, nil
}

// RevokeToken ends a token. It needs a password session, a full or admin token, or the token itself.
func (c *Caller) RevokeToken(ctx context.Context, id string) error {
	_, err := c.do(ctx, http.MethodDelete, "/tokens/"+url.PathEscape(id), nil, nil, nil)
	return err
}

// Workspace is one the caller belongs to, as far as the token reaches.
type Workspace struct {
	ID, Name, OwnerID, Role string
	// Default is the personal workspace.
	Default bool
	Members []Member
}

// Member is a person of a workspace. Kind is empty for a person and names anything else, such as an agent.
type Member struct{ UserID, Name, Role, Kind string }

// Workspaces lists the caller's workspaces with their members.
func (c *Caller) Workspaces(ctx context.Context) ([]Workspace, error) {
	var got struct{ Workspaces []Workspace }
	_, err := c.do(ctx, http.MethodGet, "/workspaces", nil, nil, &got)
	return got.Workspaces, err
}

// Invite makes a link that lets one person into a workspace, with or without an account. It needs a password session of
// someone who may invite.
func (c *Caller) Invite(ctx context.Context, workspaceID string) (link string, err error) {
	var got struct{ Link string }
	_, err = c.do(ctx, http.MethodPost, "/workspaces/"+url.PathEscape(workspaceID)+"/invites", nil, map[string]string{"role": "member"}, &got)
	return got.Link, err
}

// Project is a list.
type Project struct {
	ID          string  `json:"id,omitempty"`
	Name        string  `json:"name,omitempty"`
	Description string  `json:"description,omitempty"`
	WorkspaceID string  `json:"workspace_id,omitempty"`
	Icon        string  `json:"icon,omitempty"`
	Reusable    bool    `json:"reusable,omitempty"`
	Archived    bool    `json:"archived,omitempty"`
	DeletedAt   *Millis `json:"deleted_at,omitempty"`
	Position    float64 `json:"position,omitempty"`
	// OwnerID is empty for a project that was never shared: then only its owner sees it.
	OwnerID string `json:"owner_id,omitempty"`
}

// Projects lists the projects the caller can see.
func (c *Caller) Projects(ctx context.Context) ([]Project, error) {
	var got struct{ Projects []Project }
	_, err := c.do(ctx, http.MethodGet, "/projects", nil, nil, &got)
	return got.Projects, err
}

// CreateProject adds a project.
func (c *Caller) CreateProject(ctx context.Context, p Project) (*Project, error) {
	return send[Project](ctx, c, http.MethodPost, "/projects", p)
}

// PatchProject changes the given properties of a project.
func (c *Caller) PatchProject(ctx context.Context, id string, change map[string]any) error {
	_, err := c.do(ctx, http.MethodPatch, "/projects/"+url.PathEscape(id), nil, change, nil)
	return err
}

// ProjectMembers lists the ids of those who can see a project, its owner included.
func (c *Caller) ProjectMembers(ctx context.Context, id string) ([]string, error) {
	var got struct {
		OwnerID string
		Members []struct{ UserID string }
	}
	_, err := c.do(ctx, http.MethodGet, "/projects/"+url.PathEscape(id)+"/members", nil, nil, &got)
	ids := []string{got.OwnerID}
	for _, m := range got.Members {
		ids = append(ids, m.UserID)
	}
	return ids, err
}

// Share lets a member of the workspace edit a project. It needs a password session.
func (c *Caller) Share(ctx context.Context, projectID, userID string) error {
	_, err := c.do(ctx, http.MethodPost, "/projects/"+url.PathEscape(projectID)+"/members", nil, map[string]string{"userId": userID, "role": "editor"}, nil)
	return err
}

// Unshare takes a project away from someone. It needs a password session.
func (c *Caller) Unshare(ctx context.Context, projectID, userID string) error {
	_, err := c.do(ctx, http.MethodDelete, "/projects/"+url.PathEscape(projectID)+"/members/"+url.PathEscape(userID), nil, nil, nil)
	return err
}

// DeleteProject moves a project with its tasks to OpenTodo's trash.
func (c *Caller) DeleteProject(ctx context.Context, id string) error {
	_, err := c.do(ctx, http.MethodDelete, "/projects/"+url.PathEscape(id), nil, nil, nil)
	return err
}

// Section is a named part of a project.
type Section struct {
	ID        string  `json:"id,omitempty"`
	ProjectID string  `json:"project_id,omitempty"`
	Name      string  `json:"name,omitempty"`
	Aisle     string  `json:"aisle,omitempty"`
	Position  float64 `json:"position,omitempty"`
	DeletedAt *Millis `json:"deleted_at,omitempty"`
}

// Sections lists the sections of every project the caller can see.
func (c *Caller) Sections(ctx context.Context) ([]Section, error) {
	var got struct{ Sections []Section }
	_, err := c.do(ctx, http.MethodGet, "/sections", nil, nil, &got)
	return got.Sections, err
}

// CreateSection adds a section.
func (c *Caller) CreateSection(ctx context.Context, s Section) (*Section, error) {
	return send[Section](ctx, c, http.MethodPost, "/sections", s)
}

// PatchSection changes the given properties of a section.
func (c *Caller) PatchSection(ctx context.Context, id string, change map[string]any) (*Section, error) {
	return send[Section](ctx, c, http.MethodPatch, "/sections/"+url.PathEscape(id), change)
}

// DeleteSection removes a section.
func (c *Caller) DeleteSection(ctx context.Context, id string) error {
	_, err := c.do(ctx, http.MethodDelete, "/sections/"+url.PathEscape(id), nil, nil, nil)
	return err
}

// Field is a custom field of a project.
type Field struct {
	ID        string `json:"id,omitempty"`
	ProjectID string `json:"project_id,omitempty"`
	Name      string `json:"name,omitempty"`
	Type      string `json:"type,omitempty"`
}

// Fields lists the custom fields the caller can see.
func (c *Caller) Fields(ctx context.Context) ([]Field, error) {
	var got struct{ Fields []Field }
	_, err := c.do(ctx, http.MethodGet, "/fields", nil, nil, &got)
	return got.Fields, err
}

// CreateField adds a custom field to a project.
func (c *Caller) CreateField(ctx context.Context, f Field) (*Field, error) {
	return send[Field](ctx, c, http.MethodPost, "/fields", f)
}

// Millis is a moment in milliseconds. OpenTodo sends it as a JSON number, which may have a fraction or an exponent.
type Millis int64

// UnmarshalJSON reads any JSON number.
func (m *Millis) UnmarshalJSON(text []byte) error {
	if string(text) == "null" {
		return nil
	}
	f, err := strconv.ParseFloat(string(text), 64)
	*m = Millis(f)
	return err
}

// Time is the moment as a time.Time.
func (m Millis) Time() time.Time { return time.UnixMilli(int64(m)) }

// Due is the day a task is due, and sometimes the time.
type Due struct {
	Date string `json:"date"`
	Time string `json:"time,omitempty"`
	TZ   string `json:"tz,omitempty"`
}

// Task is an entry of a project.
type Task struct {
	ID          string `json:"id"`
	ProjectID   string `json:"project_id"`
	SectionID   string `json:"section_id"`
	ParentID    string `json:"parent_id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	AssigneeID  string `json:"assignee_id"`
	Due         *Due   `json:"due"`
	Recurrence  string `json:"recurrence"`
	// Rotation are the accounts that take turns on a repeating task, in order.
	Rotation    []string `json:"rotation"`
	CompletedAt *Millis  `json:"completed_at"`
	CompletedBy string   `json:"completed_by"`
	CreatedAt   *Millis  `json:"created_at"`
	// CreatedBy is the account that made the task; empty when this OpenTodo does not say it, or for older tasks.
	CreatedBy string         `json:"created_by"`
	Skipped   bool           `json:"skipped"`
	DeletedAt *Millis        `json:"deleted_at"`
	Position  float64        `json:"position"`
	Fields    map[string]any `json:"fields"`
	// SeriesID and OccurrenceDate are set on the record of one finished day of a repeating task.
	SeriesID       string `json:"series_id"`
	OccurrenceDate string `json:"occurrence_date"`
	// Reused is how a creation with "reuse" ended: "reopened", "open", or empty for a new task.
	Reused string `json:"reused"`
}

// Tasks lists a project's tasks, open and completed, or with an empty projectID all that the caller can see.
func (c *Caller) Tasks(ctx context.Context, projectID string) ([]Task, error) {
	var got struct{ Tasks []Task }
	query := url.Values{}
	if projectID != "" {
		query.Set("project_id", projectID)
	}
	_, err := c.do(ctx, http.MethodGet, "/tasks", query, nil, &got)
	return got.Tasks, err
}

// Task reads one task.
func (c *Caller) Task(ctx context.Context, id string) (*Task, error) {
	return send[Task](ctx, c, http.MethodGet, "/tasks/"+url.PathEscape(id), nil)
}

// CreateTask adds a task with the given properties. With "reuse" true in a reusable list, a title that is already there
// gives that task, and opens it again when it was ticked.
func (c *Caller) CreateTask(ctx context.Context, properties map[string]any) (*Task, error) {
	return send[Task](ctx, c, http.MethodPost, "/tasks", properties)
}

// PatchTask changes the given properties of a task. Completing one that repeats completes its current day.
func (c *Caller) PatchTask(ctx context.Context, id string, change map[string]any) (*Task, error) {
	return send[Task](ctx, c, http.MethodPatch, "/tasks/"+url.PathEscape(id), change)
}

// Me tells whose token this is.
func (c *Caller) Me(ctx context.Context) (*User, error) {
	var got struct{ User *User }
	if _, err := c.do(ctx, http.MethodGet, "/auth/status", nil, nil, &got); err != nil {
		return nil, err
	}
	if got.User == nil {
		return nil, &Error{http.StatusUnauthorized, "unauthorized", "nobody is signed in"}
	}
	return got.User, nil
}

// Writes says whether the token may change things. It asks for a change to a project that does not exist: a token that
// only reads, or one for an AI assistant, is refused before OpenTodo looks for the project.
func (c *Caller) Writes(ctx context.Context) (bool, error) {
	_, err := c.do(ctx, http.MethodPost, "/projects/00000000-0000-4000-8000-000000000000/members", nil, struct{}{}, nil)
	var e *Error
	if !errors.As(err, &e) {
		return false, err
	}
	return e.Code != "insufficient_scope", nil
}

// DeleteTask moves a task to OpenTodo's trash.
func (c *Caller) DeleteTask(ctx context.Context, id string) error {
	_, err := c.do(ctx, http.MethodDelete, "/tasks/"+url.PathEscape(id), nil, nil, nil)
	return err
}

func send[T any](ctx context.Context, c *Caller, method, path string, body any) (*T, error) {
	var got T
	if _, err := c.do(ctx, method, path, nil, body, &got); err != nil {
		return nil, err
	}
	return &got, nil
}

// Cookies are those of a password session.
func (c *Caller) Cookies() []*http.Cookie { return c.cookies }
