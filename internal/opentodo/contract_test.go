package opentodo_test

import (
	"context"
	"errors"
	"net/http"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

// What this app relies on in OpenTodo. When one of these fails, OpenTodo changed and the design must be looked at.
func TestContract(t *testing.T) {
	ctx := context.Background()
	s := opentodotest.Start(t)
	must := func(t *testing.T, err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	ari, ariToken := s.Token(t, s.Ari)
	sam, _ := s.Token(t, s.Sam)
	chores, err := ari.CreateProject(ctx, opentodo.Project{Name: "Chores", WorkspaceID: s.WorkspaceID})
	must(t, err)
	today := time.Now().Format(time.DateOnly)
	add := func(t *testing.T, more map[string]any) *opentodo.Task {
		t.Helper()
		p := map[string]any{"title": "Dishes", "project_id": chores.ID, "due": opentodo.Due{Date: today}}
		for k, v := range more {
			p[k] = v
		}
		task, err := ari.CreateTask(ctx, p)
		must(t, err)
		return task
	}

	t.Run("a wrong password is refused without a session", func(t *testing.T) {
		if _, err := s.Client.SignIn(ctx, s.Ari.Email, "wrong-password-1"); !opentodo.IsStatus(err, http.StatusUnauthorized) {
			t.Fatal(err)
		}
	})
	t.Run("a token outlives the session that made it", func(t *testing.T) {
		in, err := s.Client.SignIn(ctx, s.Sam.Email, opentodotest.Password)
		must(t, err)
		token, err := in.Session.NewToken(ctx, "x", s.WorkspaceID)
		must(t, err)
		must(t, in.Session.SignOut(ctx))
		if _, err := in.Session.Projects(ctx); err == nil {
			t.Error("the session still works")
		}
		_, err = s.Client.WithToken(token.Secret).Projects(ctx)
		must(t, err)
	})
	t.Run("a person from outside gets no token for the workspace", func(t *testing.T) {
		if _, err := s.Kai.Session.NewToken(ctx, "x", s.WorkspaceID); err == nil {
			t.Fatal("got one")
		}
	})
	t.Run("a limited token lists only its workspace, with the members", func(t *testing.T) {
		list, err := sam.Workspaces(ctx)
		must(t, err)
		if len(list) != 1 || list[0].ID != s.WorkspaceID || list[0].Default || list[0].OwnerID != s.Ari.ID || len(list[0].Members) != 2 {
			t.Fatalf("%+v", list)
		}
	})
	t.Run("a token says whose it is", func(t *testing.T) {
		me, err := sam.Me(ctx)
		must(t, err)
		if me.ID != s.Sam.ID || me.Name != "Sam" {
			t.Fatalf("%+v", me)
		}
	})
	t.Run("a project is seen only once it is shared, which a token cannot do", func(t *testing.T) {
		seen, err := sam.Projects(ctx)
		must(t, err)
		if len(seen) != 0 {
			t.Fatalf("%+v", seen)
		}
		if err := ari.Share(ctx, chores.ID, s.Sam.ID); !opentodo.IsStatus(err, http.StatusForbidden) {
			t.Fatal(err)
		}
		must(t, s.Ari.Session.Share(ctx, chores.ID, s.Sam.ID))
		seen, err = sam.Projects(ctx)
		must(t, err)
		if len(seen) != 1 || seen[0].ID != chores.ID || seen[0].WorkspaceID != s.WorkspaceID {
			t.Fatalf("%+v", seen)
		}
	})
	t.Run("a member assigns, and who completes is written down", func(t *testing.T) {
		task := add(t, nil)
		got, err := sam.PatchTask(ctx, task.ID, map[string]any{"assignee_id": s.Sam.ID})
		must(t, err)
		if got.AssigneeID != s.Sam.ID {
			t.Errorf("assigned to %q", got.AssigneeID)
		}
		got, err = sam.PatchTask(ctx, task.ID, map[string]any{"assignee_id": nil, "completed_at": time.Now().UnixMilli()})
		must(t, err)
		if got.AssigneeID != "" || got.CompletedAt == nil || got.CompletedBy != s.Sam.ID {
			t.Errorf("%+v", got)
		}
	})
	t.Run("completing a repeating task moves it on and leaves a record, so twice is two days", func(t *testing.T) {
		field, err := ari.CreateField(ctx, opentodo.Field{ProjectID: chores.ID, Name: "Who", Type: "text"})
		must(t, err)
		task := add(t, map[string]any{"recurrence": "every day", "fields": map[string]any{field.ID: "Bo"}})
		for range 2 {
			got, err := ari.PatchTask(ctx, task.ID, map[string]any{"completed_at": time.Now().UnixMilli()})
			must(t, err)
			if got.CompletedAt != nil {
				t.Error("the series itself is completed")
			}
		}
		got, err := ari.Task(ctx, task.ID)
		must(t, err)
		if want := time.Now().AddDate(0, 0, 2).Format(time.DateOnly); got.Due == nil || got.Due.Date != want {
			t.Errorf("due %+v, want %s", got.Due, want)
		}
		all, err := ari.Tasks(ctx, chores.ID)
		must(t, err)
		days := map[string]bool{}
		for _, r := range all {
			if r.SeriesID == task.ID {
				days[r.OccurrenceDate] = true
				if r.CompletedBy != s.Ari.ID || r.CompletedAt == nil || r.Fields[field.ID] != "Bo" {
					t.Errorf("record %+v", r)
				}
			}
		}
		if len(days) != 2 || !days[today] {
			t.Errorf("records for %v", days)
		}
	})
	t.Run("a reusable list brings a ticked item back", func(t *testing.T) {
		shopping, err := ari.CreateProject(ctx, opentodo.Project{Name: "Shopping", WorkspaceID: s.WorkspaceID, Reusable: true})
		must(t, err)
		milk, err := ari.CreateTask(ctx, map[string]any{"title": "milk", "project_id": shopping.ID})
		must(t, err)
		_, err = ari.PatchTask(ctx, milk.ID, map[string]any{"completed_at": time.Now().UnixMilli()})
		must(t, err)
		again, err := ari.CreateTask(ctx, map[string]any{"title": " Milk", "project_id": shopping.ID, "reuse": true})
		must(t, err)
		if again.ID != milk.ID || again.CompletedAt != nil {
			t.Errorf("%+v", again)
		}
	})
	t.Run("a revoked token is refused as signed out", func(t *testing.T) {
		must(t, s.Ari.Session.RevokeToken(ctx, ariToken.ID))
		_, err := ari.Projects(ctx)
		if !opentodo.IsStatus(err, http.StatusUnauthorized) || errors.Is(err, opentodo.ErrUnreachable) {
			t.Fatal(err)
		}
	})
}
