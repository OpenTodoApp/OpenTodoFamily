package household

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Homes are the names of the two homes of people who live in two. A Household has none until someone turns them on.
type Homes struct {
	A string `json:"a"`
	B string `json:"b"`
}

// The two homes, whatever their names are.
const (
	homeA = "a"
	homeB = "b"
)

func (h Homes) name(which string) string {
	switch which {
	case homeA:
		return h.A
	case homeB:
		return h.B
	}
	return ""
}

func (h Homes) which(name string) string {
	switch {
	case same(name, h.A):
		return homeA
	case same(name, h.B):
		return homeB
	}
	return ""
}

func other(which string) string {
	if which == homeA {
		return homeB
	}
	return homeA
}

// Stay is where someone lives: in one home, or in both, on days that come round again.
type Stay struct {
	// Home is empty for someone who goes between the two.
	Home string `json:"home,omitempty"`
	// Runs are how many days they are in First, then in the other one, and so on, from the day From. Without them nobody has
	// said when they are where.
	From  string `json:"from,omitempty"`
	First string `json:"first,omitempty"`
	Runs  []int  `json:"runs,omitempty"`
	// Changes are days on which it is otherwise; the last one that has a day wins.
	Changes []StayChange `json:"changes,omitempty"`
}

// StayChange are some days in one home, both included.
type StayChange struct {
	From string `json:"from"`
	To   string `json:"to"`
	Home string `json:"home"`
}

func (s Stay) empty() bool { return s.Home == "" && len(s.Runs) == 0 && len(s.Changes) == 0 }

func isDay(day string) bool {
	_, err := time.Parse(time.DateOnly, day)
	return err == nil
}

func isHome(which string) bool { return which == homeA || which == homeB }

const (
	maxRuns, maxRun = 28, 60
	maxChanges      = 20
)

func (s Stay) valid() bool {
	if s.Home != "" && (!isHome(s.Home) || len(s.Runs) > 0 || len(s.Changes) > 0) || len(s.Changes) > maxChanges {
		return false
	}
	if n := len(s.Runs); n > 0 && (n%2 != 0 || n > maxRuns || !isDay(s.From) || !isHome(s.First)) {
		return false
	}
	return !slices.ContainsFunc(s.Runs, func(n int) bool { return n < 1 || n > maxRun }) &&
		!slices.ContainsFunc(s.Changes, func(c StayChange) bool {
			return !isDay(c.From) || !isDay(c.To) || c.From > c.To || !isHome(c.Home)
		})
}

// written puts a stay into words that a person can read in OpenTodo: "Mill Lane", or
// "Mill Lane/River Street 7/7 2026-12-21; River Street 2026-12-24 – 2026-12-31".
func (s Stay) written(h Homes) string {
	if s.Home != "" {
		return h.name(s.Home)
	}
	parts := []string{}
	if len(s.Runs) > 0 {
		runs := []string{}
		for _, n := range s.Runs {
			runs = append(runs, strconv.Itoa(n))
		}
		parts = append(parts, fmt.Sprintf("%s/%s %s %s", h.name(s.First), h.name(other(s.First)), strings.Join(runs, "/"), s.From))
	}
	for _, c := range s.Changes {
		parts = append(parts, h.name(c.Home)+" "+Away{c.From, c.To}.String())
	}
	return strings.Join(parts, "; ")
}

var (
	stayRuns   = regexp.MustCompile(`^(.+?)\s*/\s*(.+)\s+(\d+(?:/\d+)+)\s+(\d{4}-\d\d-\d\d)$`)
	stayChange = regexp.MustCompile(`^(.+?)\s+(\d{4}-\d\d-\d\d)\D+(\d{4}-\d\d-\d\d)$`)
)

// stayIn reads what is written. What cannot be read is left out, and one without anything readable is nil.
func stayIn(written string, h Homes) *Stay {
	var s Stay
	for part := range strings.SplitSeq(written, ";") {
		part = strings.TrimSpace(part)
		if m := stayRuns.FindStringSubmatch(part); m != nil {
			if first := h.which(m[1]); first != "" && h.which(m[2]) == other(first) {
				s.First, s.From = first, m[4]
				for n := range strings.SplitSeq(m[3], "/") {
					days, _ := strconv.Atoi(n)
					s.Runs = append(s.Runs, days)
				}
			}
		} else if m := stayChange.FindStringSubmatch(part); m != nil {
			if home := h.which(m[1]); home != "" {
				s.Changes = append(s.Changes, StayChange{m[2], m[3], home})
			}
		} else if home := h.which(part); home != "" {
			return &Stay{Home: home}
		}
	}
	if s.empty() || !s.valid() {
		return nil
	}
	return &s
}

// homesKept is what the store has: the names stay when the option is turned off.
type homesKept struct {
	Homes
	On bool `json:"on"`
}

func (m *Home) homes(ctx context.Context) (kept homesKept, err error) {
	raw, err := m.Store.Homes(ctx)
	if err != nil || raw == nil {
		return kept, err
	}
	return kept, json.Unmarshal(raw, &kept)
}

func (m *Home) keepHomes(ctx context.Context, kept homesKept) error {
	raw, err := json.Marshal(kept)
	if err != nil {
		return err
	}
	return m.Store.SetHomes(ctx, raw)
}

// addHomes says who lives where, when the option is on.
func (s *source) addHomes(h *Household, l Lists) {
	if !s.homes.On {
		return
	}
	h.Homes = &s.homes.Homes
	if l.Stay == "" {
		return
	}
	for _, t := range s.people {
		for i := range h.People {
			if p := &h.People[i]; p.entry == t.ID {
				p.Stay = stayIn(text(t, l.Stay), s.homes.Homes)
			}
		}
	}
}

// withoutHomes is for a helper: whoever helps now and then need not know who sleeps where.
func (h *Household) withoutHomes() {
	h.Homes = nil
	for i := range h.People {
		h.People[i].Stay = nil
	}
	for i := range h.Areas {
		h.Areas[i].Home = ""
	}
}

// homeOn is the home someone is in on a day, or empty when nobody said. The app does the same; see homes.ts there.
func (s *Stay) homeOn(day string) string {
	if s == nil {
		return ""
	}
	if s.Home != "" {
		return s.Home
	}
	for _, c := range slices.Backward(s.Changes) {
		if c.From <= day && day <= c.To {
			return c.Home
		}
	}
	from, err := time.Parse(time.DateOnly, s.From)
	on, err2 := time.Parse(time.DateOnly, day)
	if err != nil || err2 != nil || len(s.Runs) == 0 {
		return ""
	}
	all := 0
	for _, n := range s.Runs {
		all += n
	}
	left := (int(on.Sub(from).Hours()/24)%all + all) % all
	home := s.First
	for _, n := range s.Runs {
		if left < n {
			break
		}
		left, home = left-n, other(home)
	}
	return home
}

// canDo says whether a person is there on a day for what is to do in one of the homes, or in both when home is empty.
// Only those who go between the two are ever in the wrong one: whoever lives in one and still has a chore in the other
// was given it on purpose.
func (h *Household) canDo(id, day, home string) bool {
	if h.isAway(id, day) {
		return false
	}
	p := h.person(id)
	if home == "" || p == nil || p.Stay == nil || p.Stay.Home != "" {
		return true
	}
	at := p.Stay.homeOn(day)
	return at == "" || at == home
}

func homeName(name string) (string, error) {
	name, err := checkName(name)
	if err == nil && (strings.ContainsAny(name, "/;") || len([]rune(name)) > 40) {
		return "", errName
	}
	return name, err
}

// SetHomes turns two homes on, gives them other names, or with nil turns them off. What is known of where people live stays
// in OpenTodo, and is there again when it is turned on again.
func (m *Home) SetHomes(ctx context.Context, by Actor, homes *Homes) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	if by.Shared {
		return nil, errNotYours
	}
	was, err := m.homes(ctx)
	if err != nil {
		return nil, err
	}
	now := was
	if now.On = homes != nil; now.On {
		if now.A, err = homeName(homes.A); err != nil {
			return nil, err
		}
		if now.B, err = homeName(homes.B); err != nil {
			return nil, err
		}
		if same(now.A, now.B) {
			return nil, errNameTaken
		}
	}
	if err := m.renameHomes(ctx, by, v, was, now); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(peopleLock)()
		v, err := m.view(ctx, by)
		if err != nil {
			return err
		}
		return m.renameHomes(ctx, by, v, now, was)
	}, nil
}

// renameHomes writes the new names where people live and where rooms are. The caller holds the lock of the people.
func (m *Home) renameHomes(ctx context.Context, by Actor, v *view, from, to homesKept) error {
	if from.Homes != to.Homes && from.A != "" && to.A != "" {
		var errs []error
		put := func(id, field, value string) {
			_, err := by.Caller.PatchTask(ctx, id, map[string]any{"fields": map[string]any{field: value}})
			errs = append(errs, gone(err))
		}
		for _, t := range v.src.people {
			if s := stayIn(text(t, v.lists.Stay), from.Homes); s != nil && t.DeletedAt == nil && v.lists.Stay != "" {
				put(t.ID, v.lists.Stay, s.written(to.Homes))
			}
		}
		for _, t := range v.src.chores {
			if which := from.which(text(t, v.lists.Home)); which != "" && t.DeletedAt == nil && v.lists.Home != "" {
				put(t.ID, v.lists.Home, to.name(which))
			}
		}
		if err := errors.Join(errs...); err != nil {
			return err
		}
	}
	if err := m.keepHomes(ctx, to); err != nil {
		return err
	}
	return m.settleSoon(ctx, by)
}

// settleSoon gives chores to whoever is there now. What does not work now is done by the next look.
func (m *Home) settleSoon(ctx context.Context, by Actor) error {
	if err := m.settleAll(ctx, by); err != nil && !errors.Is(err, opentodo.ErrUnreachable) {
		return err
	}
	return nil
}

// SetStay says where someone lives. Everyone may say it of themselves.
func (m *Home) SetStay(ctx context.Context, by Actor, id string, stay Stay) (Undo, error) {
	defer m.locks.lock(peopleLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	p := v.person(id)
	switch {
	case p == nil || v.Homes == nil || slices.Contains(v.Missing, "people") || !stay.valid():
		return nil, errMissing
	case by.Shared || id != by.ID && !v.may(by, mayPeople):
		return nil, errNotYours
	}
	if err := m.field(ctx, by, v, &v.lists.Stay, v.lists.People, say(v.lists.Lang).stay); err != nil {
		return nil, err
	}
	// Those that are long over are of no use to anyone.
	over := m.Now().AddDate(0, 0, -past).Format(time.DateOnly)
	stay.Changes = slices.DeleteFunc(slices.Clone(stay.Changes), func(c StayChange) bool { return c.To < over })
	change := map[string]any{"fields": map[string]any{v.lists.Stay: orNull(stay.written(*v.Homes))}}
	if p.entry == "" {
		change["project_id"], change["assignee_id"], change["title"] = v.lists.People, p.ID, p.Name
		_, err = by.Caller.CreateTask(ctx, change)
	} else {
		_, err = by.Caller.PatchTask(ctx, p.entry, change)
	}
	if err != nil {
		return nil, gone(err)
	}
	if err := m.settleSoon(ctx, by); err != nil {
		return nil, err
	}
	was := Stay{}
	if p.Stay != nil {
		was = *p.Stay
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.SetStay(ctx, by, id, was)
		return err
	}, nil
}
