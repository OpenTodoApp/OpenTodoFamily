package server

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/push"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

const (
	// tellAfter leaves time to think again before someone else's phone rings.
	tellAfter = 10 * time.Second
	// remindEvery is how often the server looks whose hour it is.
	remindEvery = time.Minute

	hello = "hello"
	daily = "daily"
	// birthday is told some days before, at the daily hour or else at this one.
	birthday     = "birthday"
	birthdayAt   = 9
	birthdayDays = 7
)

// notice is all that a phone is told. It names nobody and nothing, because it is read on a locked screen.
type notice struct {
	Kind  string `json:"kind"`
	Title string `json:"title"`
	Open  string `json:"open"`
}

var titles = map[string]map[string]string{
	"en": {
		hello:              "Notifications will arrive here.",
		household.Asked:    "Someone at home is asking you something.",
		household.Answered: "There is an answer for you.",
		daily:              "There is something for you today.",
		birthday:           "There is a birthday in a week.",
	},
	"it": {
		hello:              "Le notifiche arriveranno qui.",
		household.Asked:    "Qualcuno in casa ti chiede una cosa.",
		household.Answered: "C’è una risposta per te.",
		daily:              "Oggi c’è qualcosa per te.",
		birthday:           "Tra una settimana c’è un compleanno.",
	},
	"de": {
		hello:              "Mitteilungen kommen hier an.",
		household.Asked:    "Jemand zu Hause fragt dich etwas.",
		household.Answered: "Es gibt eine Antwort für dich.",
		daily:              "Heute gibt es etwas für dich.",
		birthday:           "In einer Woche ist ein Geburtstag.",
	},
	"ru": {
		hello:              "Уведомления будут приходить сюда.",
		household.Asked:    "Кто-то из дома тебя о чём-то просит.",
		household.Answered: "Для тебя есть ответ.",
		daily:              "На сегодня для тебя кое-что есть.",
		birthday:           "Через неделю день рождения.",
	},
}

func noticeOf(kind, lang string) notice {
	n := notice{Kind: kind, Title: titles[lang][kind], Open: "/#/today"}
	if kind == household.Answered {
		n.Open = "/#/cleaning"
	}
	return n
}

var (
	errPush    = &failure{http.StatusBadGateway, "push_failed", "The notification did not get through. Try again later."}
	errBrowser = &failure{http.StatusUnprocessableEntity, "push_unknown", "Notifications do not work with this browser."}
)

func (s *Server) notifyRoutes() {
	s.handle("GET /api/notifications", signedIn, s.notifications)
	s.handle("PUT /api/notifications", signedIn, s.setNotifications)
	s.handle("DELETE /api/notifications", signedIn, s.endNotifications)
	s.handle("GET /api/notifications/inbox", signedIn, s.inbox)
}

// inbox gives an app what it would have been sent since it last looked, in its language, and empties it.
func (s *Server) inbox(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	n, err := s.Store.Notice(r.Context(), v.signIn.ID)
	if errors.Is(err, store.ErrNotFound) || err == nil && !push.IsInbox(n.Target) {
		s.answer(w, http.StatusOK, map[string]any{"notices": []notice{}})
		return nil
	} else if err != nil {
		return err
	}
	kinds, err := s.Store.Take(r.Context(), v.signIn.ID, s.Now())
	if err != nil {
		return err
	}
	all := make([]notice, 0, len(kinds))
	for _, kind := range kinds {
		if titles[n.Lang][kind] != "" {
			all = append(all, noticeOf(kind, n.Lang))
		}
	}
	s.answer(w, http.StatusOK, map[string]any{"notices": all})
	return nil
}

// pushes gives the sender, with the key made at the first use.
func (s *Server) pushes(ctx context.Context) (*push.Sender, error) {
	s.pushLock.Lock()
	defer s.pushLock.Unlock()
	if s.push != nil {
		return s.push, nil
	}
	key, err := s.Store.PushKey(ctx)
	if err != nil {
		return nil, err
	}
	s.push, err = push.NewSender(key, s.Now)
	return s.push, err
}

// notifications says whether this device is told things, when, and with which key it can ask for it.
func (s *Server) notifications(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	sender, err := s.pushes(r.Context())
	if err != nil {
		return err
	}
	answer := map[string]any{"key": sender.PublicKey(), "on": false}
	n, err := s.Store.Notice(r.Context(), v.signIn.ID)
	if err == nil {
		answer["on"], answer["hour"] = true, n.Hour
	} else if !errors.Is(err, store.ErrNotFound) {
		return err
	}
	s.answer(w, http.StatusOK, answer)
	return nil
}

// setNotifications turns them on for this device, or changes the language and the hour. A browser that is new here gets
// a first one at once, and is not kept when that fails.
func (s *Server) setNotifications(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if v.signIn.Shared {
		return errNotHere
	}
	var in struct {
		push.Target
		Lang string `json:"lang"`
		Zone string `json:"zone"`
		Hour int    `json:"hour"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	where, err := time.LoadLocation(in.Zone)
	if err != nil || in.Zone == "Local" || titles[in.Lang] == nil || in.Hour < store.Never || in.Hour > 23 {
		return errUnclear
	}
	n := store.Notice{SignInID: v.signIn.ID, PersonID: v.person.ID, Target: in.Target, Lang: in.Lang, Zone: in.Zone, Hour: in.Hour}
	if here := s.Now().In(where); here.Hour() >= in.Hour {
		n.ToldOn = here.Format(time.DateOnly) // the first one is tomorrow's
	}
	ctx, cancel := afterwards(r.Context())
	defer cancel()
	before, err := s.Store.Notice(ctx, v.signIn.ID)
	if err != nil && !errors.Is(err, store.ErrNotFound) {
		return err
	}
	if before == nil || before.Target != n.Target {
		if err := s.send(ctx, n, hello, time.Minute); errors.Is(err, push.ErrTarget) {
			return errBrowser
		} else if err != nil {
			s.Log.Warn("a device could not be told", "error", err)
			return errPush
		}
	}
	if err := s.Store.SetNotice(ctx, n); err != nil {
		return err
	}
	s.answer(w, http.StatusOK, map[string]any{"on": true, "hour": n.Hour})
	return nil
}

func (s *Server) endNotifications(w http.ResponseWriter, r *http.Request, v *visitor) error {
	if err := s.Store.EndNotice(r.Context(), v.signIn.ID); err != nil {
		return err
	}
	s.answer(w, http.StatusOK, map[string]bool{"on": false})
	return nil
}

func (s *Server) send(ctx context.Context, n store.Notice, kind string, keep time.Duration) error {
	if push.IsInbox(n.Target) {
		if kind == daily {
			return nil // the app has it scheduled on the phone, on time and without a network (app-shells D2)
		}
		return s.Store.Keep(ctx, n.SignInID, kind, s.Now())
	}
	sender, err := s.pushes(ctx)
	if err != nil {
		return err
	}
	body, err := json.Marshal(noticeOf(kind, n.Lang))
	if err != nil {
		return err
	}
	return sender.Send(ctx, n.Target, push.Message{Body: body, Topic: kind, Keep: keep})
}

// tell sends to a device that had notifications on, and forgets it when its browser has ended them.
func (s *Server) tell(ctx context.Context, n store.Notice, kind string, keep time.Duration) {
	err := s.send(ctx, n, kind, keep)
	if errors.Is(err, push.ErrGone) {
		err = s.Store.EndNotice(ctx, n.SignInID)
	}
	if err != nil {
		s.Log.Warn("a device could not be told", "kind", kind, "error", err)
	}
}

// tellSoon tells the person concerned after a moment, if it is still so.
func (s *Server) tellSoon(news household.News) {
	time.AfterFunc(s.tellAfter, func() {
		select {
		case <-s.closing:
			return
		default:
		}
		ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
		defer cancel()
		all, err := s.Store.Notices(ctx, s.Now())
		if err != nil {
			s.Log.Warn("nobody could be told", "error", err)
			return
		}
		var theirs []store.Notice
		for _, n := range all {
			if n.PersonID == news.For() {
				theirs = append(theirs, n)
			}
		}
		if len(theirs) == 0 {
			return
		}
		h, err := s.homeOf(ctx, news.For())
		if err != nil {
			s.Log.Warn("nobody could be told", "error", err)
			return
		}
		if !h.Still(news) {
			return
		}
		var wg sync.WaitGroup
		for _, n := range theirs {
			wg.Go(func() { s.tell(ctx, n, news.Kind, 24*time.Hour) })
		}
		wg.Wait()
	})
}

// homeOf reads the home as a person sees it on their own phone.
func (s *Server) homeOf(ctx context.Context, personID string) (h *household.Household, err error) {
	p, err := s.Store.Person(ctx, personID)
	if err != nil {
		return nil, err
	}
	err = s.asPerson(ctx, &visitor{&store.SignIn{PersonID: p.ID}, p}, func(by household.Actor) (err error) {
		h, err = s.home.Read(ctx, by)
		return err
	})
	return h, err
}

// remind tells the devices whose hour it is, if their person has something to do or a birthday is near.
func (s *Server) remind(ctx context.Context) {
	all, err := s.Store.Notices(ctx, s.Now())
	if err != nil {
		s.Log.Warn("will try again", "error", err)
		return
	}
	var wg sync.WaitGroup
	for _, n := range all {
		where, err := time.LoadLocation(n.Zone)
		if err != nil {
			continue // it was known when it was chosen
		}
		here := s.Now().In(where)
		today := here.Format(time.DateOnly)
		hour := n.Hour
		if hour == store.Never {
			hour = birthdayAt
		}
		if here.Hour() != hour || n.ToldOn == today {
			continue
		}
		wg.Go(func() {
			h, err := s.homeOf(ctx, n.PersonID)
			if err != nil {
				return // asPerson has logged it or signed them out; the next minute may do better
			}
			first, err := s.Store.Told(ctx, n.SignInID, today)
			if err != nil {
				s.Log.Warn("will try again", "error", err)
			}
			if !first {
				return
			}
			if n.Hour != store.Never && h.HasChores(n.PersonID, today) {
				s.tell(ctx, n, daily, 4*time.Hour)
			}
			if h.HasBirthday(n.PersonID, here.AddDate(0, 0, birthdayDays).Format(time.DateOnly)) {
				s.tell(ctx, n, birthday, 24*time.Hour)
			}
		})
	}
	wg.Wait()
}

// reminders runs apart from the polling, so that a slow push service holds up nothing.
func (s *Server) reminders(ctx context.Context) {
	every := time.NewTicker(remindEvery)
	defer every.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-every.C:
			s.remind(ctx)
		}
	}
}
