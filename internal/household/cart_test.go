package household

import (
	"slices"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func TestTheCart(t *testing.T) {
	f := setUp(t)
	find := func(name string) *Item {
		for _, i := range f.read().Shopping {
			if i.Name == name {
				return &i
			}
		}
		return nil
	}
	f.must(f.home.AddShopping(ctx, f.ari, f.key(), []Entry{{Name: "milk"}, {Name: "salt"}}))
	if undo := f.must(f.home.EmptyCart(ctx, f.ari)); undo == nil || find("milk") == nil {
		t.Fatal("nothing to empty")
	}
	f.must(f.home.TickItem(ctx, f.ari, find("milk").ID, true))
	undo := f.must(f.home.EmptyCart(ctx, f.sam))
	h := f.read()
	if find("milk") != nil || find("salt") == nil || len(h.Bought) != 1 || h.Bought[0].Name != "milk" {
		t.Fatalf("%+v %+v", h.Shopping, h.Bought)
	}
	f.ok(undo(ctx, f.sam))
	if i := find("milk"); i == nil || i.TickedAt == 0 {
		t.Fatal("Undo did not fill the cart")
	}
	old := f.must(f.home.EmptyCart(ctx, f.ari))
	time.Sleep(2 * time.Millisecond)
	f.must(f.home.AddShopping(ctx, f.ari, f.key(), []Entry{{Name: "milk"}}))
	if i := find("milk"); i == nil || i.TickedAt != 0 {
		t.Fatal("milk did not come back on the list")
	}
	f.must(f.home.TickItem(ctx, f.ari, find("salt").ID, true))
	f.must(f.home.EmptyCart(ctx, f.ari))
	f.ok(old(ctx, f.ari)) // emptied again since
	if find("salt") != nil {
		t.Error("an old Undo filled the cart")
	}
}

// What another app adds has no section. Only what a person put in none stays there.
func TestInNoAisle(t *testing.T) {
	f := setUp(t)
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	made, err := f.ari.Caller.CreateTask(opentodo.WithKey(ctx, f.key()), map[string]any{"title": "milk", "project_id": lists.Shopping})
	f.ok(err)
	item := func() Item { return f.read().Shopping[0] }
	if i := item(); i.SectionID != "" || i.Loose {
		t.Fatalf("%+v", i)
	}
	dairy := ""
	for _, a := range f.read().Aisles {
		if a.Key == "dairy" {
			dairy = a.ID
		}
	}
	undo := f.must(f.home.MoveItem(ctx, f.ari, made.ID, ""))
	if !item().Loose {
		t.Error("it was put in none")
	}
	f.ok(undo(ctx, f.ari))
	if item().Loose {
		t.Error("Undo left it in none")
	}
	f.must(f.home.MoveItem(ctx, f.ari, made.ID, ""))
	f.must(f.home.MoveItem(ctx, f.ari, made.ID, dairy))
	if i := item(); i.Loose || i.SectionID != dairy {
		t.Errorf("%+v", i)
	}
}

func TestReadyMadeNames(t *testing.T) {
	f := setUp(t)
	ready := func(s []Section) (all []string) {
		for _, x := range s {
			all = append(all, x.Ready)
		}
		return all
	}
	f.must(f.home.AddSection(ctx, f.ari, f.key(), mealtimes, "Merenda"))
	f.must(f.home.AddSection(ctx, f.ari, f.key(), mealtimes, "Colazione"))
	f.must(f.home.RenameSection(ctx, f.ari, mealtimes, f.mealtime("Lunch"), "Packed lunch"))
	undo := f.must(f.home.RenameSection(ctx, f.ari, "", f.read().Aisles[0].ID, "Market"))
	h := f.read()
	if got := ready(h.Mealtimes); !slices.Equal(got, []string{"breakfast", "", "dinner", "snack", ""}) {
		t.Error(got)
	}
	if got := ready(h.Aisles); got[0] != "" || got[1] != "bakery" {
		t.Error(got)
	}
	f.ok(undo(ctx, f.ari))
	if got := ready(f.read().Aisles); got[0] != "produce" {
		t.Error(got)
	}
}
