package opentodo

import (
	"context"
	"net/http"
	"net/url"
	"strings"
)

// Note is a page of writing in a project.
type Note struct {
	ID          string  `json:"id"`
	ProjectID   string  `json:"project_id"`
	Title       string  `json:"title"`
	Description string  `json:"description"` // Markdown
	DeletedAt   *Millis `json:"deleted_at"`
	ShelvedAt   *Millis `json:"shelved_at"`
	Template    bool    `json:"template"`
	// Version changes whenever the text does.
	Version string `json:"body_version"`
	// Appends were added at the end and are not in Description yet.
	Appends []struct{ Text string } `json:"appends"`
}

// Added is what stands after Description.
func (n Note) Added() string {
	var all strings.Builder
	for _, a := range n.Appends {
		all.WriteString("\n\n" + a.Text)
	}
	return all.String()
}

// Text is the note as a person sees it.
func (n Note) Text() string { return strings.TrimSpace(n.Description + n.Added()) }

// Notes lists the notes that the caller can see.
func (c *Caller) Notes(ctx context.Context) ([]Note, error) {
	var got struct{ Notes []Note }
	_, err := c.do(ctx, http.MethodGet, "/notes", nil, nil, &got)
	return got.Notes, err
}

// CreateNote adds a note with the given properties.
func (c *Caller) CreateNote(ctx context.Context, properties map[string]any) (*Note, error) {
	return send[Note](ctx, c, http.MethodPost, "/notes", properties)
}

// PatchNote changes the given properties of a note. With a version it is refused with 409 when the text changed since.
func (c *Caller) PatchNote(ctx context.Context, id, version string, change map[string]any) (*Note, error) {
	if version != "" {
		ctx = context.WithValue(ctx, matching{}, version)
	}
	return send[Note](ctx, c, http.MethodPatch, "/notes/"+url.PathEscape(id), change)
}

// DeleteNote moves a note to the trash.
func (c *Caller) DeleteNote(ctx context.Context, id string) error {
	_, err := c.do(ctx, http.MethodDelete, "/notes/"+url.PathEscape(id), nil, nil, nil)
	return err
}
