package household

import (
	"fmt"
	"testing"
	"time"
)

func TestRewards(t *testing.T) {
	f := setUp(t)
	ari, sam, bo := f.ari.ID, f.sam.ID, f.bo
	tablet := f.ari
	tablet.Shared = true
	helper := f.ari
	helper.Helper = bo
	five := 5
	earn := func(person string) {
		f.Helper()
		f.must(f.home.Tick(ctx, f.ari, f.add(ChoreInput{Title: f.key(), Stars: &five}), day(0), &person, time.Time{}))
	}
	want := func(want string) {
		f.Helper()
		r := f.read().Rewards
		if got := fmt.Sprintf("Bo %d, Ari %d, %d offered, %d asked, %d had", r.Left[bo], r.Left[ari], len(r.List), len(r.Asked), len(r.Had)); got != want {
			f.Errorf("%s, want %s", got, want)
		}
	}
	refused := func(what string, want error, err error) {
		f.Helper()
		if err != want {
			f.Errorf("%s: %v, want %v", what, err, want)
		}
	}
	ice := RewardInput{Name: "Ice  cream", Stars: 8, Icon: "icecream"}

	_, err := f.home.SetRewards(ctx, f.ari, true)
	refused("without stars", errMissing, err)
	f.must(f.home.SetStars(ctx, f.ari, true))
	earn(bo) // before rewards: not to spend
	time.Sleep(5 * time.Millisecond)
	f.must(f.home.SetRewards(ctx, f.ari, true))
	want("Bo 0, Ari 0, 0 offered, 0 asked, 0 had")
	people := len(f.read().People)

	_, err = f.home.AddReward(ctx, tablet, f.key(), ice)
	refused("offered on the tablet", errNotYours, err)
	_, err = f.home.AddReward(ctx, f.ari, f.key(), RewardInput{Name: "Free", Stars: 0})
	refused("for nothing", errMissing, err)
	f.must(f.home.AddReward(ctx, f.ari, f.key(), ice))
	f.must(f.home.AddReward(ctx, f.ari, f.key(), RewardInput{Name: "A stone", Stars: 2}))
	list := f.read().Rewards.List
	if len(list) != 2 || list[0].Name != "A stone" || list[1].Name != "Ice cream" || list[1].Icon != "icecream" {
		f.Fatalf("%+v", list)
	}
	cream := list[1].ID

	earn(bo)
	_, err = f.home.AskReward(ctx, tablet, f.key(), cream, bo)
	refused("too few", errFewStars, err)
	earn(bo)
	_, err = f.home.AskReward(ctx, f.sam, f.key(), cream, bo)
	refused("for someone else", errNotYours, err)
	key := f.key()
	f.must(f.home.AskReward(ctx, tablet, key, cream, bo))
	want("Bo 10, Ari 0, 2 offered, 1 asked, 0 had")
	_, err = f.home.AskReward(ctx, helper, f.key(), cream, bo)
	refused("those stars are kept", errFewStars, err)
	f.must(f.home.AskReward(ctx, helper, f.key(), list[0].ID, bo)) // two are left
	stone := f.read().Rewards.Asked[1].ID
	_, err = f.home.DropReward(ctx, f.sam, stone, bo)
	refused("someone else's wish", errNotYours, err)
	f.must(f.home.DropReward(ctx, helper, stone, bo))

	// Nobody says yes where nobody knows who it is, nor to themselves.
	wish := f.read().Rewards.Asked[0].ID
	for name, by := range map[string]Actor{"tablet": tablet, "helper": helper} {
		_, err = f.home.AnswerReward(ctx, by, wish, true)
		refused(name, errNotYours, err)
	}
	f.must(f.home.SetStarsWait(ctx, f.ari, []string{sam}))
	_, err = f.home.AnswerReward(ctx, f.sam, wish, true)
	refused("one whose own stars wait", errNotYours, err)
	f.must(f.home.SetStarsWait(ctx, f.ari, nil))

	// A new price is for the next one.
	undo := f.must(f.home.ChangeReward(ctx, f.ari, cream, RewardInput{Name: "Two ice creams", Stars: 9}))
	f.must(f.home.AnswerReward(ctx, f.sam, wish, true))
	want("Bo 2, Ari 0, 2 offered, 0 asked, 1 had")
	if had := f.read().Rewards.Had[0]; had.Name != "Ice cream" || had.Stars != 8 || had.PersonID != bo || had.At == 0 {
		f.Errorf("%+v", had)
	}
	_, err = f.home.AnswerReward(ctx, f.ari, wish, true)
	refused("twice", errMissing, err)
	f.ok(undo(ctx, f.ari))

	// Not now spends nothing; Undo of a yes gives the stars back.
	earn(ari)
	f.must(f.home.AskReward(ctx, f.ari, f.key(), list[0].ID, ari))
	wish = f.read().Rewards.Asked[0].ID
	_, err = f.home.AnswerReward(ctx, f.ari, wish, true)
	refused("oneself", errNotYours, err)
	undo = f.must(f.home.AnswerReward(ctx, f.sam, wish, true))
	want("Bo 2, Ari 3, 2 offered, 0 asked, 2 had")
	f.ok(undo(ctx, f.sam))
	want("Bo 2, Ari 5, 2 offered, 1 asked, 1 had")
	f.must(f.home.AnswerReward(ctx, f.sam, wish, false))
	want("Bo 2, Ari 5, 2 offered, 0 asked, 1 had")

	// What is gone from the offer was still had; a new name keeps it; nothing of it is a person.
	f.must(f.home.RemoveReward(ctx, f.ari, cream))
	f.must(f.home.ChangePerson(ctx, f.ari, bo, PersonInput{Name: "Bobo", Icon: "turtle", Hue: "teal"}))
	want("Bo 2, Ari 5, 1 offered, 0 asked, 1 had")
	if n := len(f.read().People); n != people {
		f.Errorf("%d people, want %d", n, people)
	}
	if h, err := f.home.Read(ctx, helper); err != nil || len(h.Rewards.Left) != 1 || len(h.Rewards.Had) != 1 {
		f.Errorf("helper: %+v %v", h.Rewards, err)
	}

	// Off and on again: the same.
	f.must(f.home.SetRewards(ctx, f.ari, false))
	if f.read().Rewards != nil {
		f.Error("still on")
	}
	f.must(f.home.SetRewards(ctx, f.ari, true))
	want("Bo 2, Ari 5, 1 offered, 0 asked, 1 had")
}
