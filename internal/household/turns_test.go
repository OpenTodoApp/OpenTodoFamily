package household

import (
	"bytes"
	"cmp"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func TestAwayIn(t *testing.T) {
	for written, want := range map[string]string{
		"2026-03-02 – 2026-03-09": "2026-03-02 – 2026-03-09", " 2026-03-02 to 2026-03-09 ": "2026-03-02 – 2026-03-09",
		"2026-03-01 – 2026-03-04": "", "2026-03-09 – 2026-03-02": "", "2026-13-02 – 2026-13-09": "", "next week": "", "": "",
	} {
		got := ""
		if a := awayIn(written, "2026-03-05"); a != nil {
			got = a.String()
		}
		if got != want {
			t.Errorf("%q: %q, want %q", written, got, want)
		}
	}
}

func (f *fixture) settle() {
	f.Helper()
	f.ok(f.home.Settle(ctx, f.ot.Client))
}

// inOpenTodo says who has a chore there, by assignee or name.
func (f *fixture) inOpenTodo(id string) string {
	f.Helper()
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	task, err := f.ari.Caller.Task(ctx, id)
	f.ok(err)
	if who := text(*task, lists.Who); who != "" {
		return who
	}
	if task.AssigneeID == "" {
		return "anyone"
	}
	return f.who(&task.AssigneeID)
}

func (f *fixture) doneInOpenTodo(id string) {
	f.Helper()
	_, err := f.ari.Caller.PatchTask(ctx, id, map[string]any{"completed_at": time.Now().UnixMilli()})
	f.ok(err)
}

// ticksNewOnes is Ari's OpenTodo, where Ari finishes a task the moment it is made.
func ticksNewOnes(f *fixture) *opentodo.Caller {
	_, token := f.ot.Token(f.T, f.ot.Ari)
	proxy := httputil.NewSingleHostReverseProxy(f.ot.URL)
	proxy.ModifyResponse = func(r *http.Response) error {
		if r.Request.Method != http.MethodPost || r.StatusCode >= 300 {
			return nil
		}
		body, err := io.ReadAll(r.Body)
		r.Body = io.NopCloser(bytes.NewReader(body))
		var made struct {
			ID   string `json:"id"`
			Task struct {
				ID string `json:"id"`
			} `json:"task"`
		}
		_ = json.Unmarshal(body, &made)
		f.doneInOpenTodo(cmp.Or(made.Task.ID, made.ID))
		return err
	}
	s := httptest.NewServer(proxy)
	f.Cleanup(s.Close)
	u, _ := url.Parse(s.URL)
	return opentodo.New(u).WithToken(token.Secret)
}

func TestTurns(t *testing.T) {
	f := setUp(t)
	ari, sam, bo, now := f.ari.ID, f.sam.ID, f.bo, day(0)
	tablet := f.ari
	tablet.Shared = true
	has := func(id, title, state, there string) {
		t.Helper()
		f.want(title, state)
		if got := f.inOpenTodo(id); got != there {
			t.Errorf("%s in OpenTodo: %s, want %s", title, got, there)
		}
	}

	// With accounts only, OpenTodo keeps the turns; with Bo, we do. Nobody can tell from the outside.
	for title, turns := range map[string][]string{"Bins": {ari, sam}, "Cat": {ari, sam, bo}} {
		id := f.add(ChoreInput{Title: title, Repeat: daily, Turns: turns})
		if c := f.find(title); !slices.Equal(c.Turns, turns) {
			t.Fatalf("%v", c.Turns)
		}
		task, _ := f.ari.Caller.Task(ctx, id)
		if native := len(task.Rotation) > 0; native != (title == "Bins") {
			t.Errorf("%s: %v", title, task.Rotation)
		}
		has(id, title, now+" Ari", "Ari")
		undo := f.must(f.home.Tick(ctx, f.ari, id, now, &ari, time.Time{}))
		has(id, title, day(1)+" Sam", "Sam")
		f.wantDone(title, now+" Ari")
		f.ok(undo(ctx, f.ari))
		has(id, title, now+" Ari", "Ari")
		f.must(f.home.Tick(ctx, f.ari, id, now, &ari, time.Time{}))

		// Finished in OpenTodo, with a restart in between.
		f.settle()
		f.open()
		f.doneInOpenTodo(id)
		next := []string{"Ari", "Bo"}[len(turns)-2]
		f.want(title, day(2)+" "+next) // shown right before it is written
		f.settle()
		has(id, title, day(2)+" "+next, next)

		// A date that is moved is nobody's turn.
		_, err := f.ari.Caller.PatchTask(ctx, id, map[string]any{"due": opentodo.Due{Date: day(3)}})
		f.ok(err)
		f.settle()
		has(id, title, day(3)+" "+next, next)
	}

	// Finished in OpenTodo right after it was made, before we had written down whose turn it is.
	early := f.ari
	early.Caller = ticksNewOnes(f)
	f.must(f.home.AddChore(ctx, early, f.key(), ChoreInput{Title: "Early", Day: now, Repeat: daily, Turns: []string{ari, bo, sam}}))
	has(f.find("Early").ID, "Early", day(1)+" Bo", "Bo")

	// Whoever did it had a turn.
	id := f.add(ChoreInput{Title: "Table", Repeat: daily, Turns: []string{bo, sam, ari}, HolderID: &sam})
	has(id, "Table", now+" Sam", "Sam")
	f.must(f.home.GiveBack(ctx, f.sam, id, sam))
	has(id, "Table", now+" Sam, today anyone", "anyone")
	f.must(f.home.Tick(ctx, tablet, id, now, &ari, time.Time{}))
	has(id, "Table", day(1)+" Bo", "Bo")
	f.must(f.home.Tick(ctx, tablet, id, day(1), nil, time.Time{}))
	has(id, "Table", day(2)+" Sam", "Sam")

	// The names follow when one changes, and whoever is gone has no turn.
	f.must(f.home.ChangePerson(ctx, f.ari, bo, PersonInput{Name: "Bobbie"}))
	if c := f.find("Table"); !slices.Equal(c.Turns, []string{bo, sam, ari}) {
		t.Errorf("%v", c.Turns)
	}
	gone := f.must(f.home.RemovePerson(ctx, f.ari, bo))
	if c := f.find("Table"); !slices.Equal(c.Turns, []string{sam, ari}) {
		t.Errorf("%v", c.Turns)
	}
	f.ok(gone(ctx, f.ari))

	// Changed and back.
	undo := f.must(f.home.ChangeChore(ctx, f.ari, id, ChoreInput{Title: "Table", Day: day(2), Repeat: daily, HolderID: &ari}))
	if c := f.find("Table"); c.Turns != nil {
		t.Errorf("%v", c.Turns)
	}
	has(id, "Table", day(2)+" Ari", "Ari")
	f.ok(undo(ctx, f.ari))
	if c := f.find("Table"); !slices.Equal(c.Turns, []string{bo, sam, ari}) {
		t.Errorf("%v", c.Turns)
	}
	has(id, "Table", day(2)+" Sam", "Sam")

	// Set in OpenTodo.
	other := f.add(ChoreInput{Title: "Plants", Repeat: daily, HolderID: &sam})
	_, err := f.sam.Caller.PatchTask(ctx, other, map[string]any{"rotation": []string{sam, ari}})
	f.ok(err)
	if c := f.find("Plants"); !slices.Equal(c.Turns, []string{sam, ari}) {
		t.Errorf("%v", c.Turns)
	}
	if err := f.home.RestoreAll(ctx, f.ari); err != nil {
		t.Error(err)
	}
}

func TestAway(t *testing.T) {
	f := setUp(t)
	ari, sam, bo, now := f.ari.ID, f.sam.ID, f.bo, day(0)
	tablet := f.ari
	tablet.Shared = true
	bins := f.add(ChoreInput{Title: "Bins", Repeat: daily, Turns: []string{sam, ari}})
	cat := f.add(ChoreInput{Title: "Cat", Repeat: daily, Turns: []string{sam, bo, ari}})
	plants := f.add(ChoreInput{Title: "Plants", Repeat: daily, HolderID: &sam})
	parcel := f.add(ChoreInput{Title: "Parcel", HolderID: &sam})
	late := f.add(ChoreInput{Title: "Late", Day: day(-2), HolderID: &sam})
	later := f.add(ChoreInput{Title: "Later", Day: day(9), HolderID: &sam})
	state := func() string {
		t.Helper()
		all := []string{}
		for _, title := range []string{"Bins", "Cat", "Plants", "Parcel", "Late", "Later"} {
			all = append(all, strings.SplitN(f.state(title), " ", 2)[1])
		}
		return strings.Join(all, "; ")
	}
	want := func(want string) {
		t.Helper()
		if got := state(); got != want {
			t.Errorf("%s\nwant %s", got, want)
		}
	}
	there := func(want string) {
		t.Helper()
		all := []string{}
		for _, id := range []string{bins, cat, plants, parcel, late, later} {
			all = append(all, f.inOpenTodo(id))
		}
		if got := strings.Join(all, " "); got != want {
			t.Errorf("in OpenTodo %s, want %s", got, want)
		}
	}
	const usual = "Sam; Sam; Sam; Sam; Sam; Sam"
	const handed = "Sam, today Ari; Sam, today Bo; Sam, today anyone; Sam, today anyone; Sam, today anyone; Sam"
	want(usual)

	week := &Away{now, day(7)}
	for _, c := range []struct {
		by   Actor
		id   string
		away *Away
		err  error
	}{{f.ari, sam, week, errNotYours}, {tablet, ari, week, errNotYours}, {f.ari, "nobody", week, errMissing}, {f.sam, sam, &Away{day(7), now}, errMissing}, {f.sam, sam, &Away{"", now}, errMissing}} {
		_, err := f.home.SetAway(ctx, c.by, c.id, c.away)
		f.refuses(c.err, err)
	}
	undo := f.must(f.home.SetAway(ctx, f.sam, sam, week))
	if a := f.read().person(sam).Away; a == nil || *a != *week {
		t.Errorf("%v", a)
	}
	want(handed)
	there("Ari Bo anyone anyone anyone Sam")
	f.ok(undo(ctx, f.sam))
	want(usual)
	there("Sam Sam Sam Sam Sam Sam")

	// The days go by. Nothing is lost by a restart, and the one who stood in had a turn.
	f.must(f.home.SetAway(ctx, f.sam, sam, week))
	f.must(f.home.Tick(ctx, f.ari, bins, now, &ari, time.Time{}))
	f.want("Bins", day(1)+" Sam, today Ari")
	f.open()
	f.doneInOpenTodo(cat)
	f.settle()
	f.want("Cat", day(1)+" Ari")
	f.must(f.home.Take(ctx, f.ari, plants, ari))
	f.want("Plants", now+" Sam, today Ari")
	f.settle() // what a person decided stays
	f.want("Plants", now+" Sam, today Ari")

	// Back early: what was taken is for today, the rest goes back.
	f.must(f.home.SetAway(ctx, f.sam, sam, nil))
	want("Sam; Ari; Sam, today Ari; Sam; Sam; Sam")
	there("Sam Ari Ari Sam Sam Sam")
	f.must(f.home.Tick(ctx, f.ari, plants, now, &ari, time.Time{}))
	f.want("Plants", day(1)+" Sam")

	// Back on the day, without anyone saying so.
	f.must(f.home.SetAway(ctx, f.sam, sam, &Away{now, day(1)}))
	f.want("Parcel", now+" Sam, today anyone")
	f.home.Now = func() time.Time { return time.Now().AddDate(0, 0, 2) }
	f.settle()
	f.want("Parcel", now+" Sam")
	if got := f.inOpenTodo(parcel); got != "Sam" {
		t.Error(got)
	}
	if f.read().person(sam).Away != nil {
		t.Error("still away")
	}
	f.home.Now = time.Now

	// Bo has no account: anyone says it, also in the kitchen. Nobody left to do it: anyone's.
	f.add(ChoreInput{Title: "Solo", Repeat: daily, Turns: []string{bo, sam}})
	f.must(f.home.SetAway(ctx, f.sam, sam, week))
	f.must(f.home.SetAway(ctx, tablet, bo, week))
	f.want("Solo", now+" Bo, today anyone")

	// Whoever stands in goes away too.
	f.must(f.home.SetAway(ctx, f.sam, sam, nil))
	f.must(f.home.SetAway(ctx, tablet, bo, nil))
	three := f.add(ChoreInput{Title: "Three", Repeat: daily, Turns: []string{sam, bo, ari}})
	f.must(f.home.SetAway(ctx, f.sam, sam, week))
	f.want("Three", now+" Sam, today Bo")
	f.must(f.home.SetAway(ctx, tablet, bo, week))
	f.want("Three", now+" Sam, today Ari")
	if got := f.inOpenTodo(three); got != "Ari" {
		t.Error(got)
	}
}
