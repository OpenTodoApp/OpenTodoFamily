package household

import (
	"slices"
	"strings"
	"testing"
)

func TestSections(t *testing.T) {
	f := setUp(t)
	tablet := f.sam
	tablet.Shared = true
	f.must(f.home.AddList(ctx, f.sam, f.key(), "Suitcase"))
	h, err := f.home.Read(ctx, f.sam)
	f.ok(err)
	suitcase := h.Lists[0].ID

	for name, list := range map[string]string{"shopping": "", "another list": suitcase} {
		t.Run(name, func(t *testing.T) {
			read := func() ([]Section, []Item) {
				t.Helper()
				h, err := f.home.Read(ctx, f.sam)
				f.ok(err)
				if list == "" {
					return h.Aisles, h.Shopping
				}
				return h.list(list).Sections, h.list(list).Items
			}
			// where says which things are in which section, "-" for none.
			where := func() string {
				t.Helper()
				sections, items := read()
				all := []string{}
				for _, i := range items {
					in := "-"
					for _, s := range sections {
						if s.ID == i.SectionID {
							in = s.Name
						}
					}
					all = append(all, i.Name+" "+in)
				}
				slices.Sort(all)
				return strings.Join(all, ", ")
			}
			want := func(state string) {
				t.Helper()
				if got := where(); got != state {
					t.Errorf("got %q, want %q", got, state)
				}
			}
			section := func(name string) string {
				t.Helper()
				sections, _ := read()
				i := slices.IndexFunc(sections, func(s Section) bool { return s.Name == name })
				if i < 0 {
					t.Fatalf("no section %s in %+v", name, sections)
				}
				return sections[i].ID
			}
			item := func(name string) string {
				t.Helper()
				_, items := read()
				i := slices.IndexFunc(items, func(i Item) bool { return i.Name == name })
				if i < 0 {
					t.Fatalf("no %s", name)
				}
				return items[i].ID
			}
			add := func(names ...string) {
				t.Helper()
				entries := []Entry{}
				for _, n := range names {
					entries = append(entries, Entry{Name: n})
				}
				if list == "" {
					f.must(f.home.AddShopping(ctx, f.sam, f.key(), entries))
				} else {
					f.must(f.home.AddToList(ctx, f.sam, f.key(), list, entries))
				}
			}

			before, _ := read()
			undo := f.must(f.home.AddSection(ctx, f.sam, f.key(), list, "  For the   cat "))
			now, _ := read()
			if len(now) != len(before)+1 || now[len(now)-1].Name != "For the cat" {
				t.Errorf("%+v", now)
			}
			if _, err := f.home.AddSection(ctx, f.sam, f.key(), list, "for the cat"); err != errNameTaken {
				t.Error(err)
			}
			if _, err := f.home.AddSection(ctx, f.sam, f.key(), list, " "); err != errEmpty {
				t.Error(err)
			}
			f.ok(undo(ctx, f.sam))
			if now, _ := read(); len(now) != len(before) {
				t.Errorf("%+v", now)
			}

			f.must(f.home.AddSection(ctx, f.sam, f.key(), list, "Cat"))
			f.must(f.home.AddSection(ctx, f.sam, f.key(), list, "Dog"))
			add("biscuits", "bowl", "lead", "toy")
			want("biscuits -, bowl -, lead -, toy -")
			cat := section("Cat")
			undo = f.must(f.home.MoveItem(ctx, f.sam, item("biscuits"), cat))
			want("biscuits Cat, bowl -, lead -, toy -")
			f.ok(undo(ctx, f.sam))
			want("biscuits -, bowl -, lead -, toy -")
			for _, n := range []string{"biscuits", "bowl", "toy"} {
				f.must(f.home.MoveItem(ctx, f.sam, item(n), cat))
			}

			undo = f.must(f.home.RenameSection(ctx, f.sam, list, cat, "Kitty"))
			want("biscuits Kitty, bowl Kitty, lead -, toy Kitty")
			if _, err := f.home.RenameSection(ctx, f.sam, list, cat, "DOG"); err != errNameTaken {
				t.Error(err)
			}
			f.ok(undo(ctx, f.sam))

			// What was ticked keeps its place; what was moved meanwhile stays where it was put.
			f.must(f.home.TickItem(ctx, f.sam, item("toy"), true))
			undo = f.must(f.home.RemoveSection(ctx, f.sam, list, cat))
			want("biscuits -, bowl -, lead -, toy -")
			f.must(f.home.MoveItem(ctx, f.sam, item("bowl"), section("Dog")))
			f.ok(undo(ctx, f.sam))
			want("biscuits Cat, bowl Dog, lead -, toy Cat")

			// A thing that was ticked in a section that is gone comes back, in none.
			f.must(f.home.RemoveSection(ctx, f.sam, list, cat))
			add("toy")
			want("biscuits -, bowl Dog, lead -, toy -")
			if _, err := f.home.MoveItem(ctx, f.sam, item("toy"), cat); err != errMissing {
				t.Error(err)
			}

			ids := []string{}
			f.must(f.home.AddSection(ctx, f.sam, f.key(), list, "Bird"))
			now, _ = read()
			for _, s := range now {
				ids = append(ids, s.ID)
			}
			order := slices.Clone(ids)
			slices.Reverse(order)
			undo = f.must(f.home.OrderSections(ctx, f.sam, list, order))
			if now, _ := read(); now[0].Name != "Bird" {
				t.Errorf("%+v", now)
			}
			f.ok(undo(ctx, f.sam))
			if now, _ := read(); now[0].ID != ids[0] {
				t.Errorf("%+v", now)
			}
			if _, err := f.home.OrderSections(ctx, f.sam, list, ids[1:]); err != errTaken {
				t.Error("a section can get lost:", err)
			}
		})
	}

	// A section of another list, and a list that someone may not see, are as if they did not exist.
	h, err = f.home.Read(ctx, f.sam)
	f.ok(err)
	dog := h.Lists[0].Sections[0].ID
	for _, by := range []Actor{f.ari, tablet} {
		for _, list := range []string{suitcase, "00000000-0000-4000-8000-000000000000", ""} {
			_, rename := f.home.RenameSection(ctx, by, list, dog, "X")
			_, remove := f.home.RemoveSection(ctx, by, list, dog)
			if rename != errMissing || remove != errMissing {
				t.Error(list, rename, remove)
			}
			if list == "" {
				continue
			}
			_, add := f.home.AddSection(ctx, by, f.key(), list, "X")
			_, order := f.home.OrderSections(ctx, by, list, []string{dog})
			if add != errMissing || order != errMissing {
				t.Error(list, add, order)
			}
		}
	}
}
