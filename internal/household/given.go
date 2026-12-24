package household

import (
	"context"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Stars by hand (OpenSpec change stars-by-hand): what someone did that was on no list is a finished chore with its stars,
// and stars taken back are one with a number below zero. The web app's household/stars.ts has the same rules.

// Taken are stars that someone took back from a person, and why.
type Taken struct {
	ID       string `json:"id"`
	Title    string `json:"title"`
	PersonID string `json:"personId"`
	At       int64  `json:"at"`
	Stars    int    `json:"stars"`
}

// worth is what a finished day of a chore counts: below zero for stars that were taken back, and never 0, as a chore that
// nobody gave stars to is worth one.
func worth(t opentodo.Task, l Lists) int {
	if t.SeriesID == "" && t.Recurrence == "" {
		if n := numberFrom(t, l.Stars, -maxStars, -1); n != 0 {
			return n
		}
	}
	return max(1, starsIn(t, l.Stars))
}

// has are the stars that can be taken back from a person: those left to spend, or all in a home without rewards.
func (v *view) has(personID string) int {
	if v.Rewards != nil {
		return v.Rewards.Left[personID]
	}
	return v.Stars.Total[personID]
}

// GiveStars gives a person stars for something that was on no list, or takes some back when stars is below zero. why is what
// for. key makes sending it again harmless.
func (m *Home) GiveStars(ctx context.Context, by Actor, key, personID string, stars int, why string) (Undo, error) {
	defer m.locks.lock(rewardLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	p := v.person(personID)
	why = strings.Join(strings.Fields(why), " ")
	switch {
	case v.Stars == nil || p == nil || stars == 0 || stars > maxStars || stars < -maxStars:
		return nil, errMissing
	case !v.saysYes(by):
		return nil, errNotYours
	case why == "":
		return nil, errEmpty
	case v.has(personID) < -stars:
		return nil, errFewStars
	}
	// OpenTodo writes down the owner of the token as who did it; anyone else is named.
	who := ""
	if p.ID != by.ID {
		who = p.Name
	}
	now := m.Now()
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), map[string]any{
		"project_id": v.lists.Chores, "title": why, "due": opentodo.Due{Date: now.Format(time.DateOnly)},
		"fields": map[string]any{v.lists.Stars: stars, v.lists.Who: orNull(who)},
	})
	if err != nil {
		return nil, gone(err)
	}
	if _, err := by.Caller.PatchTask(ctx, made.ID, map[string]any{"completed_at": now.UnixMilli()}); err != nil {
		return nil, errors.Join(gone(err), by.Caller.DeleteTask(context.WithoutCancel(ctx), made.ID)) // not a chore to do
	}
	return func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, made.ID)) }, nil
}

// takenFrom keeps those of one person.
func takenFrom(all []Taken, personID string) []Taken {
	return slices.DeleteFunc(slices.Clone(all), func(t Taken) bool { return t.PersonID != personID })
}
