package household

import (
	"cmp"
	"context"
	"slices"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Rewards are what the home's stars can be spent on (OpenSpec change rewards). A reward, a wish for one and one that was
// had are tasks of the section "Rewards" of the people project: a wish names who asked, and is ticked off when someone
// else says yes. Each has its price in "Stars", so a new price changes nothing of before.
type Rewards struct {
	List  []Reward `json:"list"`
	Asked []Wish   `json:"asked"`
	// Had are the latest that someone said yes to, the newest first.
	Had []Wish `json:"had"`
	// Left are the stars each person has to spend, also those kept for what they asked. They are counted, not stored.
	Left map[string]int `json:"left"`
}

// Reward is one that the home offers.
type Reward struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Stars int    `json:"stars"`
	// Icon is the name of a drawing, or empty.
	Icon     string `json:"icon,omitempty"`
	position float64
}

// Wish is a reward someone asked for, or had. At is when they had it, or 0.
type Wish struct {
	Reward
	PersonID string `json:"personId"`
	At       int64  `json:"at,omitempty"`
}

// RewardInput is what a person says about a reward.
type RewardInput struct {
	Name  string
	Stars int
	Icon  string
}

const (
	maxPrice   = 999
	hadShown   = 20
	rewardLock = "rewards"
)

// isReward tells a reward from a person in the same project, also when its section is gone.
func isReward(t opentodo.Task, l Lists) bool {
	return l.Rewards != "" && t.SectionID == l.Rewards || numberIn(t, l.Price, maxPrice) > 0
}

// rewards reads them, and works out what each person has to spend: the stars since the home turned rewards on, without
// those that wait for a yes, less what they had. Never below zero, also when finished chores were deleted in OpenTodo.
func (s *source) rewards(h *Household, l Lists, since int64) *Rewards {
	r := &Rewards{List: []Reward{}, Asked: []Wish{}, Had: []Wish{}, Left: map[string]int{}}
	for _, p := range h.People {
		r.Left[p.ID] = 0
	}
	for _, t := range s.chores {
		if by := h.earned(t, l); by != nil && int64(*t.CompletedAt) >= since && text(t, l.Confirm) == "" {
			r.Left[*by] += max(1, starsIn(t, l.Stars))
		}
	}
	for _, t := range s.people {
		name, price := strings.TrimSpace(t.Title), numberIn(t, l.Price, maxPrice)
		if !isReward(t, l) || t.DeletedAt != nil || t.ParentID != "" || name == "" || price == 0 {
			continue
		}
		one := Reward{t.ID, name, price, drawingIn(text(t, l.Drawing)), t.Position}
		who := text(t, l.Claims)
		p := h.named(who)
		switch {
		case who == "" && t.CompletedAt == nil:
			r.List = append(r.List, one)
		case p == nil: // someone who left, or ticked off in OpenTodo
		case t.CompletedAt == nil:
			r.Asked = append(r.Asked, Wish{Reward: one, PersonID: p.ID})
		default:
			r.Left[p.ID] -= price
			r.Had = append(r.Had, Wish{one, p.ID, int64(*t.CompletedAt)})
		}
	}
	for id, n := range r.Left {
		r.Left[id] = max(0, n)
	}
	slices.SortStableFunc(r.List, func(a, b Reward) int {
		return cmp.Or(cmp.Compare(a.Stars, b.Stars), cmp.Compare(a.position, b.position))
	})
	slices.SortStableFunc(r.Asked, func(a, b Wish) int { return cmp.Compare(a.position, b.position) })
	slices.SortStableFunc(r.Had, func(a, b Wish) int { return cmp.Compare(b.At, a.At) })
	r.Had = r.Had[:min(len(r.Had), hadShown)]
	return r
}

// only keeps what is one person's: a helper's link reads its own and nobody else's.
func (r *Rewards) only(personID string) *Rewards {
	if r == nil {
		return nil
	}
	not := func(w Wish) bool { return w.PersonID != personID }
	return &Rewards{r.List, slices.DeleteFunc(slices.Clone(r.Asked), not), slices.DeleteFunc(slices.Clone(r.Had), not), map[string]int{personID: r.Left[personID]}}
}

// free are the stars a person has that no other wish of theirs needs.
func (r *Rewards) free(personID string) int {
	n := r.Left[personID]
	for _, w := range r.Asked {
		if w.PersonID == personID {
			n -= w.Stars
		}
	}
	return n
}

// SetRewards turns rewards on or off for the home. Turned on the first time, everyone's stars to spend begin at zero.
func (m *Home) SetRewards(ctx context.Context, by Actor, on bool) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	switch {
	case by.Shared:
		return nil, errNotYours
	case v.Stars == nil:
		return nil, errMissing
	}
	was := v.Rewards != nil
	if err := m.Store.SetRewards(ctx, on, m.Now()); err != nil {
		return nil, err
	}
	return func(ctx context.Context, _ Actor) error { return m.Store.SetRewards(ctx, was, m.Now()) }, nil
}

// withRewards reads the home for a change of what it offers.
func (m *Home) withRewards(ctx context.Context, by Actor) (*view, error) {
	v, err := m.allowed(ctx, by, mayPeople)
	switch {
	case err != nil:
		return nil, err
	case by.Shared || by.Helper != "":
		return nil, errNotYours
	case v.Rewards == nil || slices.Contains(v.Missing, "people"):
		return nil, errMissing
	}
	return v, nil
}

func (m *Home) rewardProperties(ctx context.Context, by Actor, v *view, in RewardInput) (map[string]any, error) {
	name := strings.Join(strings.Fields(in.Name), " ")
	if name == "" {
		return nil, errEmpty
	}
	if in.Stars < 1 || in.Stars > maxPrice || in.Icon != drawingIn(in.Icon) {
		return nil, errMissing
	}
	w := say(v.lists.Lang)
	if err := m.peopleSection(ctx, by, v, &v.lists.Rewards, w.rewards); err != nil {
		return nil, err
	}
	if err := m.fieldOf(ctx, by, v, &v.lists.Price, v.lists.People, w.stars, "number"); err != nil {
		return nil, err
	}
	return map[string]any{"title": name, "section_id": v.lists.Rewards,
		"fields": map[string]any{v.lists.Price: in.Stars, v.lists.Drawing: orNull(in.Icon)}}, nil
}

// AddReward adds one to what the home offers.
func (m *Home) AddReward(ctx context.Context, by Actor, key string, in RewardInput) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.withRewards(ctx, by)
	if err != nil {
		return nil, err
	}
	p, err := m.rewardProperties(ctx, by, v, in)
	if err != nil {
		return nil, err
	}
	return m.newReward(ctx, by, v, key, p)
}

func (m *Home) newReward(ctx context.Context, by Actor, v *view, key string, p map[string]any) (Undo, error) {
	p["project_id"] = v.lists.People
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
	if err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, made.ID)) }, nil
}

func (r *Rewards) find(id string) *Reward {
	i := slices.IndexFunc(r.List, func(o Reward) bool { return o.ID == id })
	if i < 0 {
		return nil
	}
	return &r.List[i]
}

func (r *Rewards) asked(id string) *Wish {
	i := slices.IndexFunc(r.Asked, func(w Wish) bool { return w.ID == id })
	if i < 0 {
		return nil
	}
	return &r.Asked[i]
}

// ChangeReward replaces what a reward says. Whoever asked for it before pays the price of then.
func (m *Home) ChangeReward(ctx context.Context, by Actor, id string, in RewardInput) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.withRewards(ctx, by)
	if err != nil {
		return nil, err
	}
	was := v.Rewards.find(id)
	if was == nil {
		return nil, errMissing
	}
	p, err := m.rewardProperties(ctx, by, v, in)
	if err != nil {
		return nil, err
	}
	if _, err := by.Caller.PatchTask(ctx, id, p); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.ChangeReward(ctx, by, id, RewardInput{was.Name, was.Stars, was.Icon})
		return err
	}, nil
}

// RemoveReward takes one off what the home offers. What someone asked for or had stays.
func (m *Home) RemoveReward(ctx context.Context, by Actor, id string) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.withRewards(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.Rewards.find(id) == nil {
		return nil, errMissing
	}
	return m.dropTask(ctx, by, id)
}

func (m *Home) dropTask(ctx context.Context, by Actor, id string) (Undo, error) {
	if err := by.Caller.DeleteTask(ctx, id); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, id, map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}

// speaksFor tells whether someone may ask for a person: for oneself, or for anyone on a shared screen.
func speaksFor(by Actor, personID string) bool {
	if by.Helper != "" {
		return personID == by.Helper
	}
	return by.Shared || personID == by.ID
}

// AskReward asks for a reward with the stars of a person. Nothing is spent until someone else says yes.
func (m *Home) AskReward(ctx context.Context, by Actor, key, id, personID string) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.Rewards == nil {
		return nil, errMissing
	}
	r, p := v.Rewards.find(id), v.person(personID)
	switch {
	case r == nil || p == nil:
		return nil, errMissing
	case !speaksFor(by, personID):
		return nil, errNotYours
	case v.Rewards.free(personID) < r.Stars:
		return nil, errFewStars
	}
	if err := m.field(ctx, by, v, &v.lists.Claims, v.lists.People, say(v.lists.Lang).askedBy); err != nil {
		return nil, err
	}
	fields := map[string]any{v.lists.Price: r.Stars, v.lists.Drawing: orNull(r.Icon), v.lists.Claims: p.Name}
	return m.newReward(ctx, by, v, key, map[string]any{"title": r.Name, "section_id": v.lists.Rewards, "fields": fields})
}

// DropReward takes a person's own wish back.
func (m *Home) DropReward(ctx context.Context, by Actor, id, personID string) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.Rewards == nil {
		return nil, errMissing
	}
	w := v.Rewards.asked(id)
	switch {
	case w == nil || w.PersonID != personID:
		return nil, errMissing
	case !speaksFor(by, personID):
		return nil, errNotYours
	}
	return m.dropTask(ctx, by, id)
}

// AnswerReward says yes to what someone else asked for, which spends their stars, or "not now", which spends none.
func (m *Home) AnswerReward(ctx context.Context, by Actor, id string, yes bool) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.Rewards == nil {
		return nil, errMissing
	}
	w := v.Rewards.asked(id)
	switch {
	case w == nil:
		return nil, errMissing
	case !v.saysYes(by) || w.PersonID == by.ID:
		return nil, errNotYours
	case !yes:
		return m.dropTask(ctx, by, id)
	case v.Rewards.Left[w.PersonID] < w.Stars:
		return nil, errFewStars // stars that were there were taken back
	}
	if _, err := by.Caller.PatchTask(ctx, id, map[string]any{"completed_at": m.Now().UnixMilli()}); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, id, map[string]any{"completed_at": nil})
		return gone(err)
	}, nil
}
