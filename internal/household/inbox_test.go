package household

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func TestInbox(t *testing.T) {
	f := setUp(t)
	tablet, helper := f.sam, f.sam
	tablet.Shared = true
	helper.Shared, helper.Helper = true, f.bo
	// seen is the Inbox as someone sees it, or "none".
	seen := func(by Actor) string {
		t.Helper()
		h, err := f.home.Read(ctx, by)
		f.ok(err)
		l := h.list(inbox)
		if l == nil {
			return "none"
		}
		if l.By != by.ID || l.With == nil || len(l.With) > 0 || l.Everyone {
			t.Errorf("seen by others: %+v", l)
		}
		names := []string{}
		for _, i := range l.Items {
			if i.TickedAt != 0 {
				i.Name += " done"
			}
			names = append(names, i.Name)
		}
		return strings.Join(names, ", ")
	}
	want := func(by Actor, state string) {
		t.Helper()
		if got := seen(by); got != state {
			t.Errorf("inbox: %q, want %q", got, state)
		}
	}
	add := func(change map[string]any) string {
		t.Helper()
		made, err := f.sam.Caller.CreateTask(ctx, change)
		f.ok(err)
		return made.ID
	}

	want(f.sam, "none")
	bank := add(map[string]any{"title": "Call the bank"})
	add(map[string]any{"title": "Find the number", "parent_id": bank})
	old := add(map[string]any{"title": "Last year"})
	_, err := f.sam.Caller.PatchTask(ctx, old, map[string]any{"completed_at": time.Now().Add(-recent - time.Hour).UnixMilli()})
	f.ok(err)
	// A task of the same person in another workspace stays out.
	f.ot.Post(t, f.ot.Sam, "/tasks", map[string]any{"title": "Of another workspace"}, nil)
	want(f.sam, "Call the bank")
	for _, by := range []Actor{f.ari, tablet, helper} {
		want(by, "none")
	}

	// What can be done with it here, and taken back.
	undo := f.must(f.home.TickItem(ctx, f.sam, bank, true))
	want(f.sam, "Call the bank done")
	f.ok(undo(ctx, f.sam))
	undo = f.must(f.home.RenameItem(ctx, f.sam, bank, "Write to the bank"))
	want(f.sam, "Write to the bank")
	f.ok(undo(ctx, f.sam))
	undo = f.must(f.home.RemoveItem(ctx, f.sam, bank))
	want(f.sam, "none")
	f.ok(undo(ctx, f.sam))
	want(f.sam, "Call the bank")

	// What cannot: it is nobody else's, and no project.
	missing := func(what string, err error) {
		t.Helper()
		if !errors.Is(err, errMissing) {
			t.Errorf("%s: %v", what, err)
		}
	}
	for _, by := range []Actor{f.ari, tablet, helper} {
		_, err = f.home.TickItem(ctx, by, bank, true)
		missing("tick", err)
	}
	_, err = f.home.ClaimItem(ctx, f.sam, bank, &f.ari.ID, nil)
	missing("claim for another", err)
	_, err = f.home.AddToList(ctx, f.sam, f.key(), inbox, []Entry{{Name: "x"}})
	missing("add", err)
	_, err = f.home.RenameList(ctx, f.sam, inbox, "x")
	missing("rename", err)
	_, err = f.home.RemoveList(ctx, f.sam, inbox)
	missing("remove", err)
	_, err = f.home.AddSection(ctx, f.sam, f.key(), inbox, "x")
	missing("section", err)
	missing("share", f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, Sharing{ListID: inbox, Seers: Seers{Everyone: true}}))
	if shared, err := f.home.Store.SharedLists(ctx); err != nil || shared[inbox].Everyone {
		t.Errorf("shared after all: %v %v", shared, err)
	}
}

// What only OpenTodo's own apps can read is not shown as letters and numbers.
func TestInboxSealed(t *testing.T) {
	s := source{inbox: []opentodo.Task{{ID: "1", Title: "enc:v2:oKGio6Sl"}, {ID: "2", Title: "Call the bank"}}}
	if l := s.ownInbox(Actor{ID: "sam"}, time.Now()); l == nil || len(l.Items) != 1 || l.Items[0].ID != "2" {
		t.Errorf("got %+v", l)
	}
}
