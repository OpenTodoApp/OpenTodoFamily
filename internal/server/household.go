package server

import (
	"context"
	"crypto/rand"
	"errors"
	"net/http"
	"regexp"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/household"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func (s *Server) householdRoutes() {
	s.handle("GET /api/household", helpersToo, s.readHousehold)
	s.handle("GET /api/meals/{from}", signedIn, s.weekOfMeals)
	s.handle("GET /api/calendar/{from}", signedIn, s.eventsFrom)
	s.handle("GET /api/photos/{person}", helpersToo, s.photo)
	s.handle("POST /api/actions", helpersToo, s.act)
	s.handle("POST /api/undo", helpersToo, s.undo)
	s.handle("GET /api/events", helpersToo, s.events)
	s.handle("POST /api/lists/share", signedIn, s.shareList)
	s.handle("POST /api/people/admit", signedIn, s.admit)
	s.handle("POST /api/people/invite", signedIn, s.invite)
}

// asPerson runs a call with a person's own token. When OpenTodo no longer accepts it, that person has to sign in again,
// and nobody else. A sign-in on another device replaces the token, so a refused one may only be the one from before.
func (s *Server) asPerson(ctx context.Context, v *visitor, call func(household.Actor) error) error {
	person := v.person
	try := func() error {
		return call(household.Actor{ID: person.ID, Caller: s.openTodo.WithToken(person.Token), Shared: v.signIn.Shared, Helper: v.signIn.Helper})
	}
	err := try()
	for opentodo.IsStatus(err, http.StatusUnauthorized) {
		newer, failed := s.Store.Refused(ctx, *person)
		if failed != nil {
			return failed
		}
		if newer == nil {
			return errSignedOut
		}
		person = newer
		s.live.renew(newer)
		err = try()
	}
	switch {
	case errors.Is(err, opentodo.ErrUnreachable):
		s.Log.Warn("OpenTodo does not answer", "error", err)
		return errUnreachable
	case errors.Is(err, household.ErrGone):
		return errOutside
	case opentodo.IsStatus(err, http.StatusNotFound):
		return errNotFound
	}
	return err
}

func (s *Server) readHousehold(w http.ResponseWriter, r *http.Request, v *visitor) error {
	s.followSoon(false)
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		h, err := s.home.Read(r.Context(), by)
		if err != nil {
			return err
		}
		s.answer(w, http.StatusOK, h)
		return s.live.saw(v, h)
	})
}

// weekOfMeals gives the seven days from one on; the household only has every meal of the last two weeks.
func (s *Server) weekOfMeals(w http.ResponseWriter, r *http.Request, v *visitor) error {
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		meals, err := s.home.WeekOfMeals(r.Context(), by, r.PathValue("from"))
		if err == nil {
			s.answer(w, http.StatusOK, map[string]any{"meals": meals})
		}
		return err
	})
}

// eventsFrom gives six weeks of the home's calendars; the household only has those of these days.
func (s *Server) eventsFrom(w http.ResponseWriter, r *http.Request, v *visitor) error {
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		events, err := s.home.EventsFrom(r.Context(), by, r.PathValue("from"))
		if err == nil {
			s.answer(w, http.StatusOK, map[string]any{"events": events})
		}
		return err
	})
}

// photo gives what a person is shown with. Its address changes with it, so a device asks for each once.
func (s *Server) photo(w http.ResponseWriter, r *http.Request, v *visitor) error {
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		photo, err := s.home.Photo(r.Context(), by, r.PathValue("person"))
		if err != nil {
			return err
		}
		if photo == nil {
			return errNotFound
		}
		w.Header().Set("Content-Type", "image/jpeg")
		w.Header().Set("Cache-Control", "private, max-age=31536000, immutable")
		_, err = w.Write(photo)
		return err
	})
}

// action is one change. ID is chosen by the app, so that a change can be sent again when no answer came.
type action struct {
	ID    string `json:"id"`
	Type  string `json:"type"`
	Chore string `json:"chore"`
	Day   string `json:"day"`
	// At is when a chore was ticked, in milliseconds, or 0 for now.
	At     int64   `json:"at"`
	Person *string `json:"person"`
	Area   string  `json:"area"`
	Item   string  `json:"item"`
	// Was is who had the item on the screen.
	Was      *string              `json:"was"`
	List     string               `json:"list"`
	Section  string               `json:"section"`
	On       bool                 `json:"on"`
	Name     string               `json:"name"`
	Includes string               `json:"includes"`
	Icon     string               `json:"icon"`
	Hue      string               `json:"hue"`
	Photo    *string              `json:"photo"`
	Colour   *string              `json:"colour"`
	Picture  *string              `json:"picture"`
	Plain    *bool                `json:"plain"`
	Input    household.ChoreInput `json:"input"`
	Entries  []household.Entry    `json:"entries"`
	Order    []string             `json:"order"`
	Role     string               `json:"role"`
	People   bool                 `json:"people"`
	Chores   bool                 `json:"chores"`
	household.Seers
	Dish        string   `json:"dish"`
	Recipe      string   `json:"recipe"`
	Ingredients []string `json:"ingredients"`
	Text        string   `json:"text"`
	Mealtime    string   `json:"mealtime"`
	// Rooms are added together, with their chores.
	Rooms []household.Room `json:"rooms"`
	// Meals are changed together.
	Meals []household.MealChange `json:"meals"`
	// Away is nil when the person is here.
	Away *household.Away `json:"away"`
	// Address is a calendar's. It is passed on and not kept.
	Address  string `json:"address"`
	Calendar string `json:"calendar"`
	// Event is an appointment, Rides who brings someone there and back, and Bag what they bring.
	Event string                `json:"event"`
	Rides []household.RideInput `json:"rides"`
	Bag   *household.BagInput   `json:"bag"`
	// Date is the id of one, and Yearly and Birthday say what it is.
	Date     string `json:"date"`
	Yearly   bool   `json:"yearly"`
	Birthday bool   `json:"birthday"`
	// Homes is nil to have one home again, and Stay is where someone lives.
	Homes *household.Homes `json:"homes"`
	Stay  household.Stay   `json:"stay"`
	// Home is where a room is, "a" or "b", or empty for both; nil leaves it.
	Home *string `json:"home"`
	// Holidays are when school is closed.
	Holidays []household.Away `json:"holidays"`
	// Count is how many days the school counts, or 0, and Number which one today is.
	Count  int `json:"count"`
	Number int `json:"number"`
	// Waiting are days done that wait for a yes, and WaitFor the people whose stars do.
	Waiting []string `json:"waiting"`
	WaitFor []string `json:"waitFor"`
	// Reward is the id of one, or of someone's wish for one; Stars is its price, or how many are given by hand.
	Reward string `json:"reward"`
	Stars  int    `json:"stars"`
	// Appointment is the id of one, and Plan what it says.
	Appointment string                     `json:"appointment"`
	Plan        household.AppointmentInput `json:"plan"`
}

var actionID = regexp.MustCompile(`^[A-Za-z0-9-]{8,64}$`)

// everyday is what a shared screen may do: the things of every day, and nothing about who lives here or looks after what.
var everyday = map[string]bool{
	"take": true, "giveBack": true, "tick": true, "tickStep": true, "addChore": true, "changeChore": true, "removeChore": true, "setRides": true, "answer": true,
	"addShopping": true, "tickItem": true, "claimItem": true, "emptyCart": true, "moveItem": true, "renameItem": true, "addToList": true, "removeItem": true,
	"addSection": true, "renameSection": true, "removeSection": true, "orderSections": true,
	"setAway": true, "setMeal": true, "removeMeal": true, "setMeals": true, "addRecipe": true, "changeRecipe": true, "removeRecipe": true,
	"addDate": true, "changeDate": true, "removeDate": true,
	"addAppointment": true, "changeAppointment": true, "removeAppointment": true,
	"askReward": true, "dropReward": true,
}

func (s *Server) do(ctx context.Context, by household.Actor, a action) (household.Undo, error) {
	if by.Helper != "" && !helperDoes[a.Type] {
		return nil, errHelper
	}
	if by.Shared && !everyday[a.Type] {
		return nil, errNotHere
	}
	if by.Helper != "" {
		a.Person = &by.Helper // whatever a helper takes or ticks is theirs
	}
	person := ""
	if a.Person != nil {
		person = *a.Person
	}
	role := household.Role{Name: a.Name, People: a.People, Chores: a.Chores}
	look := household.PersonInput{Name: a.Name, Icon: a.Icon, Hue: a.Hue, Photo: a.Photo}
	recipe := household.RecipeInput{Name: a.Name, Ingredients: a.Ingredients, Text: a.Text}
	reward := household.RewardInput{Name: a.Name, Stars: a.Stars, Icon: a.Icon}
	calendar := household.CalendarInput{Name: a.Name, PersonID: a.Person}
	date := household.DateInput{Name: a.Name, Day: a.Day, Yearly: a.Yearly, Birthday: a.Birthday, PersonID: a.Person}
	switch h := s.home; a.Type {
	case "take":
		return h.Take(ctx, by, a.Chore, person)
	case "giveBack":
		return h.GiveBack(ctx, by, a.Chore, person)
	case "tick":
		made := time.Time{}
		if a.At > 0 {
			made = time.UnixMilli(a.At)
		}
		return h.Tick(ctx, by, a.Chore, a.Day, a.Person, made)
	case "tickStep":
		return h.TickStep(ctx, by, a.Chore, a.Day, a.Name, a.On)
	case "addChore":
		return h.AddChore(ctx, by, a.ID, a.Input)
	case "changeChore":
		return h.ChangeChore(ctx, by, a.Chore, a.Input)
	case "removeChore":
		return h.RemoveChore(ctx, by, a.Chore)
	case "setRides":
		return h.SetRides(ctx, by, a.ID, a.Event, a.Rides, a.Bag)
	case "addRooms":
		return h.AddRooms(ctx, by, a.ID, a.Rooms)
	case "changeArea":
		return h.ChangeArea(ctx, by, a.Area, a.Name, a.Includes, a.Home)
	case "removeArea":
		return h.RemoveArea(ctx, by, a.Area, a.Chores)
	case "hold":
		return h.Hold(ctx, by, a.Area, person, a.On)
	case "pass":
		return h.Pass(ctx, by, a.Area, person)
	case "thank":
		return h.Thank(ctx, by, a.ID, person)
	case "setWeekCard":
		return h.SetWeekCard(ctx, by, a.On)
	case "setStars":
		return h.SetStars(ctx, by, a.On)
	case "setStarsName":
		return h.SetStarsName(ctx, by, a.Name)
	case "setStarsWait":
		return h.SetStarsWait(ctx, by, a.WaitFor)
	case "confirm":
		return h.Confirm(ctx, by, a.Waiting)
	case "notYet":
		return h.NotYet(ctx, by, a.Item)
	case "setRewards":
		return h.SetRewards(ctx, by, a.On)
	case "addReward":
		return h.AddReward(ctx, by, a.ID, reward)
	case "changeReward":
		return h.ChangeReward(ctx, by, a.Reward, reward)
	case "removeReward":
		return h.RemoveReward(ctx, by, a.Reward)
	case "askReward":
		return h.AskReward(ctx, by, a.ID, a.Reward, person)
	case "dropReward":
		return h.DropReward(ctx, by, a.Reward, person)
	case "answerReward":
		return h.AnswerReward(ctx, by, a.Reward, a.On)
	case "setHolidays":
		return h.SetHolidays(ctx, by, a.Holidays)
	case "setSchoolDays":
		return h.SetSchoolDays(ctx, by, a.Count, a.Number)
	case "giveStars":
		return h.GiveStars(ctx, by, a.ID, person, a.Stars, a.Name)
	case "setHomes":
		return h.SetHomes(ctx, by, a.Homes)
	case "setStay":
		return h.SetStay(ctx, by, person, a.Stay)
	case "offer":
		return h.OfferToTake(ctx, by, a.Area)
	case "setWeekly":
		return h.SetWeekly(ctx, by, a.Area, a.Order)
	case "takeBack":
		return h.TakeBack(ctx, by, a.Area)
	case "answer":
		return h.Answer(ctx, by, a.Area, person, a.On)
	case "addShopping":
		return h.AddShopping(ctx, by, a.ID, a.Entries)
	case "tickItem":
		return h.TickItem(ctx, by, a.Item, a.On)
	case "claimItem":
		return h.ClaimItem(ctx, by, a.Item, a.Person, a.Was)
	case "emptyCart":
		return h.EmptyCart(ctx, by)
	case "moveItem":
		return h.MoveItem(ctx, by, a.Item, a.Section)
	case "renameItem":
		return h.RenameItem(ctx, by, a.Item, a.Name)
	case "removeItem":
		return h.RemoveItem(ctx, by, a.Item)
	case "addList":
		if a.Everyone || len(a.With) > 0 {
			return nil, errUnclear // sharing has a route of its own, with the password
		}
		return h.AddList(ctx, by, a.ID, a.Name)
	case "renameList":
		return h.RenameList(ctx, by, a.List, a.Name)
	case "removeList":
		return h.RemoveList(ctx, by, a.List)
	case "addToList":
		return h.AddToList(ctx, by, a.ID, a.List, a.Entries)
	case "addSection":
		return h.AddSection(ctx, by, a.ID, a.List, a.Name)
	case "renameSection":
		return h.RenameSection(ctx, by, a.List, a.Section, a.Name)
	case "removeSection":
		return h.RemoveSection(ctx, by, a.List, a.Section)
	case "orderSections":
		return h.OrderSections(ctx, by, a.List, a.Order)
	case "orderPeople":
		return h.OrderPeople(ctx, by, a.Order)
	case "setAway":
		return h.SetAway(ctx, by, person, a.Away)
	case "setMeal":
		return h.SetMeal(ctx, by, a.ID, a.Day, a.Mealtime, a.Dish, a.Person)
	case "removeMeal":
		return h.RemoveMeal(ctx, by, a.Day, a.Mealtime)
	case "setMeals":
		return h.SetMeals(ctx, by, a.ID, a.Meals)
	case "addRecipe":
		return h.AddRecipe(ctx, by, a.ID, recipe)
	case "changeRecipe":
		return h.ChangeRecipe(ctx, by, a.Recipe, recipe)
	case "removeRecipe":
		return h.RemoveRecipe(ctx, by, a.Recipe)
	case "addCalendar":
		return h.AddCalendar(ctx, by, a.Address, calendar)
	case "changeCalendar":
		return h.ChangeCalendar(ctx, by, a.Calendar, calendar)
	case "removeCalendar":
		return h.RemoveCalendar(ctx, by, a.Calendar)
	case "addDate":
		return h.AddDate(ctx, by, a.ID, date)
	case "changeDate":
		return h.ChangeDate(ctx, by, a.Date, date)
	case "removeDate":
		return h.RemoveDate(ctx, by, a.Date)
	case "addAppointment":
		return h.AddAppointment(ctx, by, a.ID, a.Plan)
	case "changeAppointment":
		return h.ChangeAppointment(ctx, by, a.ID, a.Appointment, a.Plan)
	case "removeAppointment":
		return h.RemoveAppointment(ctx, by, a.Appointment)
	case "addPerson":
		return h.AddPerson(ctx, by, a.ID, look)
	case "changePerson":
		return h.ChangePerson(ctx, by, person, look)
	case "removePerson":
		undo, err := h.RemovePerson(ctx, by, person)
		if err == nil {
			s.live.tell(person) // their devices ask for something, and learn that they are out
		}
		return undo, err
	case "setLook":
		return h.SetLook(ctx, by, household.LookInput{Colour: a.Colour, Picture: a.Picture, Plain: a.Plain})
	case "addRole":
		return h.AddRole(ctx, by, a.ID, role, person)
	case "changeRole":
		return h.ChangeRole(ctx, by, a.Role, role)
	case "removeRole":
		return h.RemoveRole(ctx, by, a.Role)
	case "giveRole":
		return h.GiveRole(ctx, by, person, a.Role)
	}
	return nil, errUnclear
}

// act makes one change and answers with the household after it.
func (s *Server) act(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var a action
	if err := read(r, &a); err != nil {
		return err
	}
	if !actionID.MatchString(a.ID) {
		return errUnclear
	}
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		// A change that began is finished, also when the phone loses its connection meanwhile.
		ctx, cancel := afterwards(r.Context())
		defer cancel()
		err := s.undos.once(v.person.ID+" "+a.ID, s.Now(), func() (household.Undo, error) { return s.do(ctx, by, a) })
		if err != nil {
			return err
		}
		return s.changed(ctx, w, v, by)
	})
}

func (s *Server) undo(w http.ResponseWriter, r *http.Request, v *visitor) error {
	var in struct {
		ID string `json:"id"`
	}
	if err := read(r, &in); err != nil {
		return err
	}
	undo := s.undos.take(v.person.ID+" "+in.ID, s.Now())
	if undo == nil {
		return errTooLate
	}
	return s.asPerson(r.Context(), v, func(by household.Actor) error {
		ctx, cancel := afterwards(r.Context())
		defer cancel()
		if err := undo(ctx, by); err != nil {
			return err
		}
		return s.changed(ctx, w, v, by)
	})
}

var errTooLate = &failure{http.StatusGone, "too_late", "It is too late to undo this."}

// changed gives this device the household as it is now. The others are told only when something changed that they see.
func (s *Server) changed(ctx context.Context, w http.ResponseWriter, v *visitor, by household.Actor) error {
	select {
	case s.look <- struct{}{}:
	default: // someone asked for a look already
	}
	h, err := s.home.Read(ctx, by)
	if err != nil {
		return err
	}
	s.answer(w, http.StatusOK, h)
	return s.live.saw(v, h)
}

// undos keeps how to take back the changes of the last minutes. A restart forgets them; the changes stay.
type undos struct {
	mu   sync.Mutex
	made map[string]*made
}

type made struct {
	mu   sync.Mutex
	done bool
	undo household.Undo
	at   time.Time
}

const undoFor = 5 * time.Minute

// once makes a change unless one with the same id was made already.
func (u *undos) once(id string, now time.Time, do func() (household.Undo, error)) error {
	u.mu.Lock()
	if u.made == nil {
		u.made = map[string]*made{}
	}
	for k, m := range u.made {
		if now.Sub(m.at) > undoFor {
			delete(u.made, k)
		}
	}
	m := u.made[id]
	if m == nil {
		m = &made{at: now}
		u.made[id] = m
	}
	u.mu.Unlock()
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.done {
		return nil
	}
	undo, err := do()
	if err == nil {
		m.done, m.undo = true, undo
	}
	return err
}

func (u *undos) take(id string, now time.Time) household.Undo {
	u.mu.Lock()
	m := u.made[id]
	u.mu.Unlock()
	if m == nil || now.Sub(m.at) > undoFor {
		return nil
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	undo := m.undo
	m.undo = nil
	return undo
}

// forget is for when the home itself is gone.
func (u *undos) forget() {
	u.mu.Lock()
	defer u.mu.Unlock()
	u.made = nil
}

func secret() string { return rand.Text() }
