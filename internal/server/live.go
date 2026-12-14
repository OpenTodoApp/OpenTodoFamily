package server

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

const (
	// pollEvery is how often OpenTodo is asked for news while someone looks.
	pollEvery = 10 * time.Second
	// restoreEvery is how often stand-ins are looked at, also when nobody looks.
	restoreEvery = 30 * time.Second
	// beatEvery keeps a quiet connection open through proxies.
	beatEvery = 25 * time.Second
)

// live knows the devices that are looking now. It only says that something changed; each device then reads with its own
// person's rights.
type live struct {
	mu      sync.Mutex
	devices map[chan struct{}]*visitor
	seen    map[string][32]byte // by person, the household as last read
}

func (l *live) join(v *visitor) (news chan struct{}, leave func()) {
	news = make(chan struct{}, 1)
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.devices == nil {
		l.devices, l.seen = map[chan struct{}]*visitor{}, map[string][32]byte{}
	}
	l.devices[news] = v
	return news, func() {
		l.mu.Lock()
		defer l.mu.Unlock()
		delete(l.devices, news)
		for _, other := range l.devices {
			if other.person.ID == v.person.ID {
				return
			}
		}
		delete(l.seen, v.person.ID)
	}
}

// tell wakes a person's devices, or everyone's when personID is empty.
func (l *live) tell(personID string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	for news, v := range l.devices {
		if personID == "" || v.person.ID == personID {
			select {
			case news <- struct{}{}:
			default: // it has not read the last news yet
			}
		}
	}
}

// renew gives a person's devices the token that replaced theirs.
func (l *live) renew(p *store.Person) {
	l.mu.Lock()
	defer l.mu.Unlock()
	for news, v := range l.devices {
		if v.person.ID == p.ID {
			l.devices[news] = &visitor{v.signIn, p}
		}
	}
}

// looking gives one device of each person that is looking.
func (l *live) looking() map[string]*visitor {
	l.mu.Lock()
	defer l.mu.Unlock()
	people := map[string]*visitor{}
	for _, v := range l.devices {
		people[v.person.ID] = v
	}
	return people
}

// saw remembers what a person who is looking was shown last, and wakes their devices when that changed.
func (l *live) saw(personID string, what any) error {
	text, err := json.Marshal(what)
	if err != nil {
		return err
	}
	sum := sha256.Sum256(text)
	l.mu.Lock()
	looking := false
	for _, v := range l.devices {
		looking = looking || v.person.ID == personID
	}
	before, known := l.seen[personID]
	if looking {
		l.seen[personID] = sum
	}
	l.mu.Unlock()
	if looking && known && before != sum {
		l.tell(personID)
	}
	return nil
}

// Run does what happens without anyone asking, until ctx ends.
func (s *Server) Run(ctx context.Context) {
	poll, restore, expire := time.NewTicker(s.pollEvery), time.NewTicker(restoreEvery), time.NewTicker(time.Hour)
	defer poll.Stop()
	defer restore.Stop()
	defer expire.Stop()
	for {
		var err error
		select {
		case <-ctx.Done():
			return
		case <-poll.C:
			s.poll(ctx)
		case <-restore.C:
			err = s.home.RestoreHolders(ctx, s.openTodo)
		case <-expire.C:
			_, err = s.Store.EndExpired(ctx, s.Now())
		}
		if err != nil && ctx.Err() == nil {
			s.Log.Warn("will try again", "error", err)
		}
	}
}

// poll reads the household once for each person who is looking, and wakes the devices of those for whom it changed.
func (s *Server) poll(ctx context.Context) {
	var wg sync.WaitGroup
	for id, v := range s.live.looking() {
		wg.Go(func() {
			err := s.asPerson(ctx, v, func(by household.Actor) error {
				h, err := s.home.Read(ctx, by.Caller)
				if err != nil {
					return err
				}
				return s.live.saw(id, h)
			})
			if errors.Is(err, errUnreachable) {
				_ = s.live.saw(id, "unreachable") // the devices ask, and learn that what they show may be old
			}
			if errors.Is(err, errSignedOut) {
				s.live.tell(id)
			}
		})
	}
	wg.Wait()
}

// events sends a line whenever the device should read the household again.
func (s *Server) events(w http.ResponseWriter, r *http.Request, v *visitor) error {
	c := http.NewResponseController(w)
	if err := errors.Join(c.SetReadDeadline(time.Time{}), c.SetWriteDeadline(time.Time{})); err != nil {
		return err
	}
	news, leave := s.live.join(v)
	defer leave()
	h := w.Header()
	h.Set("Content-Type", "text/event-stream")
	h.Set("X-Accel-Buffering", "no")
	beat := time.NewTicker(beatEvery)
	defer beat.Stop()
	line := "data: changed\n\n" // a device that was away catches up
	for {
		if _, err := fmt.Fprint(w, line); err != nil {
			return nil // the device is gone
		}
		if err := c.Flush(); err != nil {
			return nil // the device is gone
		}
		select {
		case <-r.Context().Done():
			return nil
		case <-s.closing:
			return nil
		case <-news:
			line = "data: changed\n\n"
		case <-beat.C:
			// A sign-in that ended on another device ends here too.
			if !s.stillIn(r) {
				return nil
			}
			line = ": still here\n\n"
		}
	}
}

func (s *Server) stillIn(r *http.Request) bool {
	c, err := r.Cookie(s.cookieName())
	if err != nil {
		return false
	}
	_, _, err = s.Store.Find(r.Context(), c.Value, s.Now())
	return !errors.Is(err, store.ErrNotFound)
}

// Close ends the open event streams, so that the server can stop.
func (s *Server) Close() { s.closeOnce.Do(func() { close(s.closing) }) }
