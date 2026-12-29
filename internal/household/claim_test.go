package household

import (
	"slices"
	"testing"
)

// Who gets a thing, on Shopping and on the other lists.
func TestAThingIsSomebodys(t *testing.T) {
	f := setUp(t)
	sam, ari := f.sam.ID, f.ari.ID
	tablet := Actor{ID: ari, Caller: f.ari.Caller, Shared: true}
	find := func(by Actor, name string) Item {
		t.Helper()
		h, err := f.home.Read(ctx, by)
		f.ok(err)
		all := slices.Clone(h.Shopping)
		for _, l := range h.Lists {
			all = append(all, l.Items...)
		}
		i := slices.IndexFunc(all, func(i Item) bool { return i.Name == name })
		if i < 0 {
			t.Fatalf("no %s in %+v", name, all)
		}
		return all[i]
	}
	want := func(name, person string) {
		t.Helper()
		got := ""
		if p := find(f.sam, name).PersonID; p != nil {
			got = *p
		}
		if got != person {
			t.Errorf("%s is %q's, want %q", name, got, person)
		}
	}
	add := func(name string) Undo {
		t.Helper()
		return f.must(f.home.AddShopping(ctx, f.sam, f.key(), []Entry{{Name: name}}))
	}
	add("milk")
	milk := find(f.sam, "milk").ID
	want("milk", "")

	// Ari first, and Sam, whose screen did not know, second.
	undo := f.must(f.home.ClaimItem(ctx, f.ari, milk, &ari, nil))
	want("milk", ari)
	if _, err := f.home.ClaimItem(ctx, f.sam, milk, &sam, nil); err != errTaken {
		t.Error(err)
	}
	if _, err := f.home.ClaimItem(ctx, f.sam, milk, nil, &sam); err != errTaken {
		t.Error(err)
	}
	want("milk", ari)
	if find(f.sam, "milk").TickedAt != 0 {
		t.Error("it is ticked")
	}
	// Whoever sees that it is Ari's may change it, and then Ari's undo comes too late.
	given := f.must(f.home.ClaimItem(ctx, tablet, milk, &sam, &ari))
	want("milk", sam)
	f.refuses(errTaken, undo(ctx, f.ari))
	f.ok(given(ctx, tablet))
	want("milk", ari)
	f.must(f.home.ClaimItem(ctx, f.ari, milk, &ari, nil)) // it is so already
	for _, nobody := range []string{f.bo, "nobody"} {
		if _, err := f.home.ClaimItem(ctx, f.sam, milk, &nobody, &ari); err != errMissing {
			t.Error(nobody, err)
		}
	}
	if _, err := f.home.ClaimItem(ctx, f.sam, "nowhere", &sam, nil); err != errMissing {
		t.Error(err)
	}

	// Asked for once more while it is still to get, and ticked by mistake: still Ari's.
	add("milk")
	want("milk", ari)
	f.ok(f.must(f.home.TickItem(ctx, f.sam, milk, true))(ctx, f.sam))
	want("milk", ari)
	// Next week it is nobody's, and Undo knows whose it was.
	f.must(f.home.TickItem(ctx, f.ari, milk, true))
	want("milk", ari)
	again := add("milk")
	want("milk", "")
	f.ok(again(ctx, f.sam))
	want("milk", ari)
	if find(f.sam, "milk").TickedAt == 0 {
		t.Error("it is not ticked again")
	}

	// A list that Sam alone sees, and then everyone.
	f.must(f.home.AddList(ctx, f.sam, f.key(), "Party"))
	h, err := f.home.Read(ctx, f.sam)
	f.ok(err)
	party := h.Lists[0].ID
	f.must(f.home.AddToList(ctx, f.sam, f.key(), party, []Entry{{Name: "Cake"}}))
	cake := find(f.sam, "Cake").ID
	if _, err := f.home.ClaimItem(ctx, f.sam, cake, &ari, nil); err != errMissing {
		t.Error("given to someone who does not see it:", err)
	}
	for _, by := range []Actor{f.ari, tablet} {
		if _, err := f.home.ClaimItem(ctx, by, cake, &ari, nil); err != errMissing {
			t.Error(err)
		}
	}
	f.ok(f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, Sharing{ListID: party, Seers: Seers{With: []string{ari}}}))
	f.must(f.home.ClaimItem(ctx, f.sam, cake, &ari, nil))
	want("Cake", ari)
	f.must(f.home.TickItem(ctx, f.ari, cake, true))
	again = f.must(f.home.AddToList(ctx, f.sam, f.key(), party, []Entry{{Name: "cake"}}))
	want("Cake", "")
	f.ok(again(ctx, f.sam))
	want("Cake", ari)

	// Shared in OpenTodo, which does not say with whom: only oneself.
	f.must(f.home.AddList(ctx, f.sam, f.key(), "Trip"))
	h, err = f.home.Read(ctx, f.sam)
	f.ok(err)
	trip := h.Lists[slices.IndexFunc(h.Lists, func(l List) bool { return l.Name == "Trip" })].ID
	f.must(f.home.AddToList(ctx, f.sam, f.key(), trip, []Entry{{Name: "Tent"}}))
	f.ok(f.ot.Sam.Session.Share(ctx, trip, ari))
	tent := find(f.ari, "Tent").ID
	f.must(f.home.ClaimItem(ctx, f.ari, tent, &ari, nil))
	want("Tent", ari)
}
