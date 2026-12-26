package household

import (
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"slices"
	"strings"
	"testing"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func TestLists(t *testing.T) {
	f := setUp(t)
	ari, sam := f.ari.ID, f.sam.ID
	tablet := f.sam
	tablet.Shared = true
	// seen says how someone sees a list, or "" when they do not.
	seen := func(by Actor, name string) string {
		t.Helper()
		h, err := f.home.Read(ctx, by)
		f.ok(err)
		for _, l := range h.Lists {
			if l.Name != name {
				continue
			}
			s := "made by " + h.person(l.By).Name
			for _, id := range l.With {
				s += ", with " + h.person(id).Name
			}
			if l.With == nil {
				s += ", with who knows"
			}
			if l.Everyone {
				s += ", for everyone"
			}
			for _, i := range l.Items {
				s += "; " + i.Name
				if i.TickedAt != 0 {
					s += " done"
				}
			}
			return s
		}
		return ""
	}
	want := func(by Actor, name, state string) {
		t.Helper()
		if got := seen(by, name); got != state {
			t.Errorf("%s: %q, want %q", name, got, state)
		}
	}
	id := func(name string) string {
		t.Helper()
		h, err := f.home.Read(ctx, f.sam)
		f.ok(err)
		i := slices.IndexFunc(h.Lists, func(l List) bool { return l.Name == name })
		if i < 0 {
			t.Fatalf("no list %s", name)
		}
		return h.Lists[i].ID
	}
	things := func(names ...string) (list []Entry) {
		for _, n := range names {
			list = append(list, Entry{Name: n})
		}
		return list
	}

	// Only me, and every step of it twice.
	key := f.key()
	undoList := f.must(f.home.AddList(ctx, f.sam, key, "  Present  for Ari "))
	f.must(f.home.AddList(ctx, f.sam, key, "Present for Ari"))
	want(f.sam, "Present for Ari", "made by Sam")
	want(f.ari, "Present for Ari", "")
	want(tablet, "Present for Ari", "")
	gift := id("Present for Ari")
	key = f.key()
	undo := f.must(f.home.AddToList(ctx, f.sam, key, gift, things("Book", "Scarf")))
	f.must(f.home.AddToList(ctx, f.sam, key, gift, things("Book", "Scarf")))
	want(f.sam, "Present for Ari", "made by Sam; Book; Scarf")
	f.ok(undo(ctx, f.sam))
	want(f.sam, "Present for Ari", "made by Sam")
	f.must(f.home.AddToList(ctx, f.sam, f.key(), gift, things("Book")))
	h, err := f.home.Read(ctx, f.sam)
	f.ok(err)
	book := h.list(gift).Items[0].ID
	for range 2 {
		undo = f.must(f.home.TickItem(ctx, f.sam, book, true))
	}
	f.ok(undo(ctx, f.sam)) // the second one changed nothing
	want(f.sam, "Present for Ari", "made by Sam; Book done")
	again := f.must(f.home.AddToList(ctx, f.sam, f.key(), gift, things("book")))
	want(f.sam, "Present for Ari", "made by Sam; Book")
	f.ok(again(ctx, f.sam))
	want(f.sam, "Present for Ari", "made by Sam; Book done")
	key = f.key()
	f.must(f.home.AddToList(ctx, f.sam, key, gift, things("Card")))
	for range 2 {
		undo = f.must(f.home.RenameItem(ctx, f.sam, book, "  Cook  book "))
	}
	want(f.sam, "Present for Ari", "made by Sam; Cook book done; Card")
	for name, err := range map[string]error{" ": errEmpty, "cARD": errNameTaken} {
		if _, got := f.home.RenameItem(ctx, f.sam, book, name); got != err {
			t.Errorf("%q: %v", name, got)
		}
	}
	for _, by := range []Actor{f.ari, {ID: tablet.ID, Caller: f.ari.Caller, Shared: true}, tablet} {
		if _, err := f.home.RenameItem(ctx, by, book, "X"); err != errMissing {
			t.Error(err)
		}
	}
	f.ok(undo(ctx, f.sam)) // the second one changed nothing
	want(f.sam, "Present for Ari", "made by Sam; Cook book done; Card")
	f.ok(f.must(f.home.RenameItem(ctx, f.sam, book, "Novel"))(ctx, f.sam))
	want(f.sam, "Present for Ari", "made by Sam; Cook book done; Card")
	f.must(f.home.RenameItem(ctx, f.sam, book, "Book"))
	h, err = f.home.Read(ctx, f.sam)
	f.ok(err)
	f.must(f.home.RemoveItem(ctx, f.sam, h.list(gift).Items[1].ID))
	gone := f.must(f.home.RemoveItem(ctx, f.sam, book))
	want(f.sam, "Present for Ari", "made by Sam")
	f.ok(gone(ctx, f.sam))
	if _, err := f.home.MoveItem(ctx, f.sam, book, "nowhere"); err != errMissing {
		t.Error(err)
	}

	// For Ari, who owns the workspace, it is as if it did not exist.
	for _, list := range []string{gift, "00000000-0000-4000-8000-000000000000"} {
		for _, by := range []Actor{f.ari, {ID: tablet.ID, Caller: f.ari.Caller, Shared: true}, tablet} {
			_, add := f.home.AddToList(ctx, by, f.key(), list, things("X"))
			_, rename := f.home.RenameList(ctx, by, list, "X")
			_, remove := f.home.RemoveList(ctx, by, list)
			share := f.home.ShareList(ctx, by, nil, Sharing{Key: f.key(), ListID: list})
			if add != errMissing || rename != errMissing || remove != errMissing || !by.Shared && share != errMissing {
				t.Error(add, rename, remove, share)
			}
		}
	}

	undo = f.must(f.home.RenameList(ctx, f.sam, gift, "Surprise"))
	want(f.sam, "Surprise", "made by Sam; Book done")
	f.ok(undo(ctx, f.sam))
	undo = f.must(f.home.RemoveList(ctx, f.sam, gift))
	want(f.sam, "Present for Ari", "")
	f.ok(undo(ctx, f.sam))
	want(f.sam, "Present for Ari", "made by Sam; Book done")

	// A new list for everyone, and back.
	everyone, nobody := Seers{Everyone: true}, Seers{}
	bags := Sharing{Key: f.key(), Name: "Suitcase", Seers: everyone}
	if err := f.home.ShareList(ctx, f.sam, nil, bags); err != errPassword {
		t.Error(err)
	}
	want(f.sam, "Suitcase", "")
	for range 2 {
		f.ok(f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, bags))
	}
	for _, by := range []Actor{f.sam, f.ari, tablet} {
		want(by, "Suitcase", "made by Sam, with Ari, for everyone")
	}
	bag := id("Suitcase")
	f.must(f.home.AddToList(ctx, tablet, f.key(), bag, things("Socks")))
	want(f.ari, "Suitcase", "made by Sam, with Ari, for everyone; Socks")
	if _, err := f.home.RemoveList(ctx, f.ari, bag); err != errNotYours {
		t.Error(err)
	}
	if err := f.home.ShareList(ctx, f.sam, nil, Sharing{ListID: bag, Seers: nobody}); err != errPassword {
		t.Error(err)
	}
	f.ok(f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, Sharing{ListID: bag, Seers: Seers{With: []string{ari}}}))
	want(f.ari, "Suitcase", "made by Sam, with Ari; Socks")
	want(tablet, "Suitcase", "")
	f.ok(f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, Sharing{ListID: bag, Seers: nobody}))
	want(f.ari, "Suitcase", "")
	want(f.sam, "Suitcase", "made by Sam; Socks")
	if err := f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, Sharing{ListID: bag, Seers: Seers{With: []string{f.bo}}}); err != errMissing {
		t.Error("shared with someone without an account:", err)
	}

	// What was shared in OpenTodo is not on the shared screen: nobody knows with whom.
	f.ok(f.ot.Sam.Session.Share(ctx, gift, ari))
	want(f.ari, "Present for Ari", "made by Sam, with who knows; Book done")
	want(tablet, "Present for Ari", "")
	f.ok(f.ot.Sam.Session.Unshare(ctx, gift, ari))

	// Someone who was left out in OpenTodo stays out at the next sign-in, and whoever joins gets what is for everyone.
	f.ok(f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, Sharing{ListID: bag, Seers: everyone}))
	f.ok(f.ot.Sam.Session.Unshare(ctx, bag, ari))
	f.ok(f.home.RenewLists(ctx, f.ot.Sam.Session, sam))
	want(f.ari, "Suitcase", "")
	want(tablet, "Suitcase", "")
	f.ok(f.home.ShareList(ctx, f.sam, f.ot.Sam.Session, Sharing{ListID: bag, Seers: everyone}))
	f.ok(f.home.RenewLists(ctx, f.ot.Sam.Session, sam))
	want(tablet, "Suitcase", "made by Sam, with Ari, for everyone; Socks")

	f.ok(undoList(ctx, f.sam))
	want(f.sam, "Present for Ari", "")
}

// Wherever sharing stops, the shared screen shows nothing, the maker is told, and going on finishes it.
func TestSharingCanStopAnywhere(t *testing.T) {
	f := setUp(t)
	third := f.ot.Join(t, "Noor")
	f.ok(f.home.Admit(ctx, f.ari, f.ot.Ari.Session, Admission{People: []string{third.ID}}))
	proxy := httputil.NewSingleHostReverseProxy(f.ot.URL)
	changes, allowed := 0, 0
	front := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && !strings.Contains(r.URL.Path, "/auth/") {
			if changes++; changes == allowed+1 {
				proxy.ServeHTTP(httptest.NewRecorder(), r) // it happens, and the app never hears
				panic(http.ErrAbortHandler)
			}
		}
		proxy.ServeHTTP(w, r)
	}))
	defer front.Close()
	u, _ := url.Parse(front.URL)
	in, err := opentodo.New(u).SignIn(ctx, f.ot.Sam.Email, opentodotest.Password)
	f.ok(err)
	tablet := Actor{ID: f.sam.ID, Caller: f.sam.Caller, Shared: true}
	others := []Actor{f.ari, {ID: third.ID, Caller: third.Session}}
	count := func(by Actor) int {
		h, err := f.home.Read(ctx, by)
		f.ok(err)
		return len(h.Lists)
	}
	sharing := Sharing{Key: f.key(), Name: "Suitcase", Seers: Seers{Everyone: true}}
	stops := 0
	for ; stops < 10; stops++ {
		changes, allowed = 0, stops
		if err := f.home.ShareList(ctx, f.sam, in.Session, sharing); err == nil {
			break
		}
		if n := count(tablet) + count(others[0]) + count(others[1]); n != 0 {
			t.Errorf("stop %d: seen %d times", stops, n)
		}
		if count(f.sam) != 1 {
			t.Errorf("stop %d: Sam has no list", stops)
		}
	}
	if stops != 2 || count(tablet) != 1 || count(others[0]) != 1 || count(others[1]) != 1 || count(f.sam) != 1 {
		t.Errorf("after %d stops", stops)
	}
}
