// Package household turns OpenTodo's tasks into the chores, areas, people and shopping of a home, and back.
//
// Everything is kept in OpenTodo in a form that makes sense to a person reading it there (design D7):
//
//   - a chore is a task of the chores project; its holder is the assignee, or the name in "Who" for someone without an
//     account; an area is a section of that project;
//   - who holds an area is a task of the section "Who holds what", with the area's name as its title;
//   - a person without an account, and anyone's drawing and colour, is a task of the people project;
//   - a role is a task of its section "Roles", a date one of its section "Dates", an appointment one of its section
//     "Appointments", and a reward one of its section "Rewards";
//   - a thing to buy is a task of the shopping project, whose sections are the aisles;
//   - a meal is a task of the meals project, with the dish as its title, and a recipe is a note there;
//   - every other project of the workspace is a list, and OpenTodo decides who sees it;
//   - what someone put in no project is in their own Inbox, which is a list for them alone;
//   - a calendar is one that someone shared with the workspace. Whose it is, only this app knows.
package household

import (
	"cmp"
	"context"
	"errors"
	"hash/fnv"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// Lists are the ids of what setup prepared in OpenTodo. Names may change there; these do not.
type Lists struct {
	Chores, People, Shopping string // projects
	Holders                  string // the section of Chores that says who holds which area
	Roles                    string // the section of People with the roles
	Who, Asked               string // fields of Chores
	Drawing, Colour          string // fields of People
	Role, May                string // fields of People
	Quantity                 string // field of Shopping
	Meals                    string `json:"Dinner"` // a project too; it came later, for dinner only
	Cook                     string // field of Meals
	Turns                    string // field of Chores, made when someone without an account takes turns
	Away                     string // field of People, made when someone is away
	Dates                    string // the section of People with the dates, made with the first one
	Since, BirthdayOf        string // fields of People, for dates
	Appointments             string // the section of People with the home's own calendar, made with the first one
	For, Where               string // fields of People, for appointments
	Picture                  string // field of Chores, made when a picture is first chosen
	Place                    string // field of People, made when the order on the shared screen is first set
	Stay                     string // field of People, made when it is first said who lives where
	Home                     string // field of Chores, made when a room first belongs to one of two homes
	Stars                    string // number field of Chores, made when stars are first turned on
	Confirm                  string // field of Chores, made when someone's stars first wait for a yes
	Holidays                 string // field of Chores, made when a chore is first left out of the holidays
	SchoolDay                string // field of Chores, made when a chore first goes by the days of the school
	Missed                   string // field of Chores, made when a missed day is first over
	Season                   string // field of Chores, made when one is first for a part of the year
	Daypart                  string // field of Chores, made when one is first for a part of the day
	Rewards                  string // the section of People with the rewards, made with the first one
	Price, Claims            string // fields of People, for rewards: how many stars, and who asked for it
	Aisled                   bool   // the first aisles were made; from then on they are the home's own
	Mealed                   bool   // the same for the first mealtimes
	Lang                     string // the language of the words written in OpenTodo
}

// Complete says whether setup got to its end. Roles and meals came later, and a home works without them.
func (l Lists) Complete() bool {
	return !slices.Contains([]string{l.Chores, l.People, l.Shopping, l.Holders, l.Who, l.Asked, l.Drawing, l.Colour, l.Quantity}, "")
}

// Household is what the app shows; the web app's types.ts has the same shapes.
type Household struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	// OwnerID is who owns the workspace, and can always change everything.
	OwnerID string   `json:"ownerId"`
	People  []Person `json:"people"`
	// Outside are the members of the workspace who were not added to the home. A shared screen does not get them.
	Outside []Outsider `json:"outside"`
	// CanInvite says whether the person may invite others to the workspace.
	CanInvite   bool         `json:"canInvite"`
	Roles       []Role       `json:"roles"`
	Chores      []Chore      `json:"chores"`
	Completions []Completion `json:"completions"`
	Areas       []Area       `json:"areas"`
	Aisles      []Section    `json:"aisles"`
	Shopping    []Item       `json:"shopping"`
	// Meals are those of the last days and all that are planned, the newest first, and before them the last of each dish.
	Meals []Meal `json:"meals"`
	// Mealtimes are the meals the home plans, such as breakfast.
	Mealtimes []Section `json:"mealtimes"`
	Recipes   []Recipe  `json:"recipes"`
	// Lists are the others, as far as the person may see them.
	Lists []List `json:"lists"`
	// Bought is what was ticked a while ago: it says in which aisle things were.
	Bought []Bought `json:"bought"`
	// Calendars is nil when this OpenTodo does not share them.
	Calendars []Calendar `json:"calendars"`
	// CalendarsOff says that this OpenTodo could share calendars, if its owner turned that on.
	CalendarsOff bool `json:"calendarsOff,omitempty"`
	// Events are those of these days, by when they begin.
	Events []Event `json:"events"`
	// Appointments are those of the home's own calendar, also some that are over.
	Appointments []Appointment `json:"appointments"`
	// Dates are the birthdays and other days to look forward to.
	Dates []Date `json:"dates"`
	// Colour is the home's own, and Picture where the app finds its picture; both may be empty.
	Colour  string `json:"colour,omitempty"`
	Picture string `json:"picture,omitempty"`
	// Plain says that the home wants no picture behind the titles.
	Plain bool `json:"plain,omitempty"`
	// Missing names the lists that were deleted or archived in OpenTodo: "chores", "people", "shopping", "meals"; and "roles".
	Missing []string `json:"missing"`
	// Load is how the work was shared lately. A shared screen does not get it.
	Load *Load `json:"load,omitempty"`
	// Thanks are those for the person, of the last days; WeekCardOff says that the home turned the week at a glance off.
	Thanks      []store.Thanks `json:"thanks,omitempty"`
	WeekCardOff bool           `json:"weekCardOff,omitempty"`
	// Mealie is nil when the home has no Mealie.
	Mealie *MealieUse `json:"mealie,omitempty"`
	// Homes are the two homes, when someone turned them on; nil for everyone else.
	Homes *Homes `json:"homes,omitempty"`
	// Stars are each person's, when the home turned them on; nil when it did not.
	Stars *Stars `json:"stars,omitempty"`
	// Rewards are what stars can be spent on, when the home turned that on; nil when it did not.
	Rewards *Rewards `json:"rewards,omitempty"`
	// Holidays are when school is closed, for the chores that are left out then.
	Holidays []Away `json:"holidays,omitempty"`
	// SchoolDays is how the school counts its days; nil when it goes by the week.
	SchoolDays *SchoolDays `json:"schoolDays,omitempty"`
	today      string      // by the server's clock
}

// Outsider has an account in the workspace and is not in the home.
type Outsider struct {
	Person
	// Ready is someone who has the home's lists already, so that adding them needs no password.
	Ready bool `json:"ready"`
}

// Person is someone of the home, with or without an OpenTodo account.
type Person struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Icon    string `json:"icon"`
	Hue     string `json:"hue"`
	Account bool   `json:"account"`
	// RoleID is empty without a role, and noRole when the role is gone.
	RoleID string `json:"roleId,omitempty"`
	// Photo is where the app finds it, and empty when there is none.
	Photo string `json:"photo,omitempty"`
	Away  *Away  `json:"away,omitempty"`
	// Stay is where they live, with two homes; nil when nobody said.
	Stay *Stay `json:"stay,omitempty"`
	// Place is where the home put them on the shared screen, from 1; 0 when it did not.
	Place int    `json:"place,omitempty"`
	entry string // their task in the people project, if any
}

// Chore is something to do on its open day.
type Chore struct {
	ID       string  `json:"id"`
	Title    string  `json:"title"`
	HolderID *string `json:"holderId"`
	// Day is empty when the chore has no date; the app then shows it today.
	Day       string  `json:"day"`
	StandIn   *OneDay `json:"standIn,omitempty"`
	Repeat    *Repeat `json:"repeat,omitempty"`
	AreaID    string  `json:"areaId,omitempty"`
	DoneMeans string  `json:"doneMeans,omitempty"`
	// Steps are what it is made of, in order.
	Steps []Step `json:"steps,omitempty"`
	// Picture is the drawing someone chose for it; without one the app guesses from the title.
	Picture string `json:"picture,omitempty"`
	// Stars is what it is worth, 1 to 10; 0 when nobody said, which counts as 1.
	Stars int `json:"stars,omitempty"`
	// NotInHolidays says that it is left out while school is closed.
	NotInHolidays bool `json:"notInHolidays,omitempty"`
	// SchoolDays are the numbers of the days of the school it goes by.
	SchoolDays []int `json:"schoolDays,omitempty"`
	// MissedOver says that a day nobody did is over at midnight, instead of waiting.
	MissedOver bool `json:"missedOver,omitempty"`
	// Season is the part of the year it is for; nil for all of it.
	Season *Season `json:"season,omitempty"`
	// Daypart is "morning", "afternoon" or "evening"; empty for any time.
	Daypart string `json:"daypart,omitempty"`
	// NoYes says that its stars never wait for someone's yes.
	NoYes bool `json:"noYes,omitempty"`
	// Turns are the people who do it one after the other. HolderID is then whose turn it is.
	Turns []string `json:"turns,omitempty"`
	// DoneAt is when it was last done, in milliseconds, or 0.
	DoneAt int64 `json:"doneAt,omitempty"`
	// Ride is the appointment it belongs to, if any.
	Ride     *Ride `json:"ride,omitempty"`
	position float64
	arranged arrangement
}

// OneDay is who has a chore for its open day only; nobody when it was given back.
type OneDay struct {
	PersonID *string `json:"personId"`
	// Away says that it is because the usual one is.
	Away bool `json:"away,omitempty"`
}

// Repeat is how a chore comes back. Rule is OpenTodo's own words when Days cannot say it.
type Repeat struct {
	Days int    `json:"days"`
	From string `json:"from"`
	Rule string `json:"rule,omitempty"`
}

// Completion is a day of a chore that was done.
type Completion struct {
	ChoreID  string  `json:"choreId"`
	Title    string  `json:"title"`
	Day      string  `json:"day"`
	PersonID *string `json:"personId"`
	At       int64   `json:"at"`
}

// Area is a part of the home's work that people hold.
type Area struct {
	ID        string   `json:"id"`
	Name      string   `json:"name"`
	Includes  string   `json:"includes,omitempty"`
	HolderIDs []string `json:"holderIds"`
	Passing   *Passing `json:"passing,omitempty"`
	// Weekly, for a room in turns week by week, is its people in turn order, turned so that whose week it is follows
	// from the date. It is in the field "Turns" of the room's entry.
	Weekly []string `json:"weekly,omitempty"`
	// Home is the one of two homes it is in, "a" or "b"; empty for both. It is in the field "Home" of the room's entry.
	Home     string `json:"home,omitempty"`
	entry    string
	position float64
}

// Passing is a request to hand an area over, from whoever holds it to someone else. Offered says that the other one
// asked to take it, and whoever holds it answers.
type Passing struct {
	From    string `json:"from"`
	To      string `json:"to"`
	Offered bool   `json:"offered,omitempty"`
}

// Section is a part of a list, such as an aisle of the shop. Key is OpenTodo's fixed word for an aisle, such as "produce".
type Section struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Key  string `json:"key"`
	// Ready says which ready-made section this is, such as "lunch", while it has the name the app gave it in one of its
	// languages. The app then shows that name in the language of who reads it.
	Ready    string `json:"ready,omitempty"`
	position float64
}

// Item is a thing to buy, or on another list. Without a SectionID it is in no section.
type Item struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Quantity  string `json:"quantity,omitempty"`
	SectionID string `json:"sectionId"`
	// Loose says that someone put it in no aisle. Otherwise nobody placed it yet, and the app finds its aisle.
	Loose    bool  `json:"loose,omitempty"`
	TickedAt int64 `json:"tickedAt,omitempty"`
	// PersonID is who gets it: its assignee in OpenTodo.
	PersonID *string `json:"personId"`
}

// Bought remembers an item's aisle.
type Bought struct {
	Name      string `json:"name"`
	SectionID string `json:"sectionId"`
	Loose     bool   `json:"loose,omitempty"`
}

// Someone is written in "Who" when nobody says who did a chore.
const Someone = "?"

// Arrow stands between two names in "Asked"; Offer when the second one asked to take it.
const (
	Arrow = " → "
	Offer = " ← "
)

// recent is how long finished chores and ticked items are sent as such.
const recent = 48 * time.Hour

var hues = []string{"red", "orange", "yellow", "lime", "green", "teal", "cyan", "blue", "indigo", "violet", "pink", "slate"}
var icons = []string{"cat", "dog", "rabbit", "bird", "fish", "turtle", "squirrel", "snail", "leaf", "flower", "sun", "moon", "star", "bike", "rocket", "sailboat"}

// source is what one person can read in OpenTodo, before it is turned into a Household.
type source struct {
	workspace                opentodo.Workspace
	projects                 map[string]opentodo.Project // those that are there and not archived
	sections                 []opentodo.Section
	chores, people, shopping []opentodo.Task
	others                   map[string][]opentodo.Task // by project
	inbox                    []opentodo.Task            // of this person, in no project
	meals                    []opentodo.Task
	notes                    []opentodo.Note // of the meals project
	standIns                 map[string]store.StandIn
	rides                    map[string]store.Ride
	shared                   map[string]store.SharedList
	calendars                []opentodo.Calendar // nil when there cannot be any
	calendarsOff             bool
	events                   []opentodo.Event
	calendarOf               map[string]string // the person, by calendar
	members                  []string          // the accounts that are in the home
	homes                    homesKept
	mealiePlan               bool // the meal plan comes from Mealie
	holidays                 []Away
	schoolDays               *SchoolDays
	cartEmptied              int64    // when, in milliseconds
	loose                    []string // things to buy that someone put in no aisle
}

// ErrGone says that the workspace itself is out of reach.
var ErrGone = errors.New("the workspace cannot be reached by this person")

func fetch(ctx context.Context, c *opentodo.Caller, workspaceID string, l Lists, now time.Time) (*source, error) {
	var s source
	var projects []opentodo.Project
	var workspaces []opentodo.Workspace
	var tasks []opentodo.Task
	var notes []opentodo.Note
	err := together(
		func() (err error) { workspaces, err = c.Workspaces(ctx); return err },
		func() (err error) { projects, err = c.Projects(ctx); return err },
		func() (err error) { s.sections, err = c.Sections(ctx); return err },
		func() (err error) { tasks, err = c.Tasks(ctx, ""); return err },
		func() (err error) {
			if l.Meals != "" {
				notes, err = c.Notes(ctx)
			}
			return err
		},
		func() error { return s.fetchEvents(ctx, c, workspaceID, now) },
	)
	if err != nil {
		return nil, err
	}
	i := slices.IndexFunc(workspaces, func(w opentodo.Workspace) bool { return w.ID == workspaceID })
	if i < 0 {
		return nil, ErrGone
	}
	s.workspace = workspaces[i]
	s.projects, s.others = map[string]opentodo.Project{}, map[string][]opentodo.Task{}
	for _, p := range projects {
		if usable(p) && p.WorkspaceID == workspaceID {
			s.projects[p.ID] = p
		}
	}
	for _, n := range notes {
		if n.ProjectID == l.Meals && n.DeletedAt == nil && n.ShelvedAt == nil && !n.Template {
			s.notes = append(s.notes, n)
		}
	}
	for _, t := range tasks {
		switch t.ProjectID {
		case "": // only the person's own, and only of this workspace, which is all that their token reaches
			s.inbox = append(s.inbox, t)
		case l.Chores:
			s.chores = append(s.chores, t)
		case l.People:
			s.people = append(s.people, t)
		case l.Shopping:
			s.shopping = append(s.shopping, t)
		case l.Meals:
			s.meals = append(s.meals, t)
		default:
			s.others[t.ProjectID] = append(s.others[t.ProjectID], t)
		}
	}
	return &s, nil
}

// together runs the calls at the same time and returns their first error.
func together(calls ...func() error) error {
	errs := make([]error, len(calls))
	var wg sync.WaitGroup
	for i, call := range calls {
		wg.Go(func() { errs[i] = call() })
	}
	wg.Wait()
	for _, err := range errs {
		if err != nil {
			return err
		}
	}
	return nil
}

func same(a, b string) bool { return strings.EqualFold(strings.TrimSpace(a), strings.TrimSpace(b)) }

// drawingIn is the name of a drawing when it looks like one, such as "utensils-crossed", and empty otherwise.
func drawingIn(name string) string {
	name = strings.ToLower(strings.TrimSpace(name))
	if name == "" || len(name) > 30 || strings.ContainsFunc(name, func(r rune) bool { return (r < 'a' || r > 'z') && r != '-' }) {
		return ""
	}
	return name
}

func text(t opentodo.Task, field string) string {
	v, _ := t.Fields[field].(string)
	return strings.TrimSpace(v)
}

func (s *source) household(l Lists, now time.Time) *Household {
	h := &Household{
		today: now.Format(time.DateOnly),
		ID:    s.workspace.ID, Name: s.workspace.Name, OwnerID: s.workspace.OwnerID, Roles: s.roles(l),
		Chores: []Chore{}, Completions: []Completion{}, Areas: []Area{}, Aisles: []Section{}, Shopping: []Item{}, Meals: []Meal{}, Mealtimes: []Section{}, Recipes: []Recipe{}, Lists: []List{}, Bought: []Bought{}, Events: []Event{}, Appointments: []Appointment{}, Dates: []Date{}, Missing: []string{},
	}
	h.People, h.Outside = s.persons(l, h.Roles, now.Format(time.DateOnly))
	s.addHomes(h, l)
	for _, list := range []struct{ id, name string }{{l.Chores, "chores"}, {l.People, "people"}, {l.Shopping, "shopping"}, {l.Meals, "meals"}} {
		if _, there := s.projects[list.id]; !there {
			h.Missing = append(h.Missing, list.name)
		}
	}
	if !hasSection(s.sections, l.Roles) {
		h.Missing = append(h.Missing, "roles")
	}
	s.addAreas(h, l)
	s.addChores(h, l, now)
	s.addShopping(h, l, now)
	s.addMeals(h, l, now)
	s.addRecipes(h)
	s.addCalendars(h)
	s.addAppointments(h, l, now)
	s.addDates(h, l, now)
	h.Load = s.load(h, l, now)
	return h
}

// humans are the members of a workspace that are people.
func humans(w opentodo.Workspace) []opentodo.Member {
	return slices.DeleteFunc(slices.Clone(w.Members), func(m opentodo.Member) bool {
		return m.Kind != "" && m.Kind != "person" && m.Kind != "human"
	})
}

// persons are those with an account, then those in the people project only. outside are the members who are not in.
func (s *source) persons(l Lists, roles []Role, today string) (in []Person, outside []Outsider) {
	people := []Person{}
	for _, m := range humans(s.workspace) {
		people = append(people, Person{ID: m.UserID, Name: strings.TrimSpace(m.Name), Account: true})
	}
	isIn := func(p Person) bool { return !p.Account || slices.Contains(s.members, p.ID) }
	entries := slices.Clone(s.people)
	slices.SortStableFunc(entries, func(a, b opentodo.Task) int { return cmp.Compare(a.Position, b.Position) })
	for _, t := range entries {
		name := strings.TrimSpace(t.Title)
		if t.DeletedAt != nil || t.CompletedAt != nil || t.ParentID != "" || name == "" || t.SectionID == l.Roles && l.Roles != "" || isDate(t, l) || isAppointment(t, l) || isReward(t, l) {
			continue
		}
		i := slices.IndexFunc(people, func(p Person) bool { return p.entry == "" && p.Account && p.ID == t.AssigneeID })
		if i < 0 {
			if t.AssigneeID != "" || slices.ContainsFunc(people, func(p Person) bool { return isIn(p) && same(p.Name, name) }) {
				continue // someone who left, or a second entry with a name that already stands for a person
			}
			people = append(people, Person{ID: t.ID, Name: name})
			i = len(people) - 1
		}
		people[i].entry = t.ID
		people[i].RoleID = roleNamed(roles, text(t, l.Role))
		people[i].Away = awayIn(text(t, l.Away), today)
		if place, err := strconv.Atoi(text(t, l.Place)); err == nil && place > 0 && l.Place != "" {
			people[i].Place = place
		}
		if icon := strings.ToLower(text(t, l.Drawing)); icon != "" {
			people[i].Icon = icon
		}
		if hue := strings.ToLower(text(t, l.Colour)); slices.Contains(hues, hue) {
			people[i].Hue = hue
		}
	}
	// Whoever has not chosen gets a drawing and a colour that stay the same, and that nobody else has if possible.
	for i := range people {
		p := &people[i]
		f := fnv.New32a()
		_, _ = f.Write([]byte(p.ID))
		start := int(f.Sum32() >> 1)
		if p.Icon == "" {
			p.Icon = free(icons, start, func(v string) bool {
				return slices.ContainsFunc(people, func(o Person) bool { return o.Icon == v })
			})
		}
		if p.Hue == "" {
			p.Hue = free(hues, start, func(v string) bool {
				return slices.ContainsFunc(people, func(o Person) bool { return o.Hue == v })
			})
		}
	}
	in, outside = []Person{}, []Outsider{}
	for _, p := range people {
		if isIn(p) {
			in = append(in, p)
		} else {
			outside = append(outside, Outsider{Person: p})
		}
	}
	return in, outside
}

func free(all []string, start int, used func(string) bool) string {
	for i := range all {
		if v := all[(start+i)%len(all)]; !used(v) {
			return v
		}
	}
	return all[start%len(all)]
}

func (h *Household) named(name string) *Person {
	i := slices.IndexFunc(h.People, func(p Person) bool { return same(p.Name, name) })
	if name == "" || i < 0 {
		return nil
	}
	return &h.People[i]
}

func (h *Household) person(id string) *Person {
	i := slices.IndexFunc(h.People, func(p Person) bool { return p.ID == id })
	if i < 0 {
		return nil
	}
	return &h.People[i]
}

// holder reads a chore's holder as OpenTodo has it. Who wins over the assignee: it is set only for a reason.
func (h *Household) holder(assigneeID, who string) *string {
	if p := h.named(who); p != nil {
		return &p.ID
	}
	if who == "" {
		if p := h.person(assigneeID); p != nil {
			return &p.ID
		}
	}
	return nil
}

// split reads names written with commas between them.
func (h *Household) split(names string) []string {
	ids := []string{}
	for name := range strings.SplitSeq(names, ",") {
		if p := h.named(strings.TrimSpace(name)); p != nil && !slices.Contains(ids, p.ID) {
			ids = append(ids, p.ID)
		}
	}
	return ids
}

func (s *source) addAreas(h *Household, l Lists) {
	for _, section := range s.sections {
		if section.ProjectID != l.Chores || section.ID == l.Holders || section.DeletedAt != nil {
			continue
		}
		a := Area{ID: section.ID, Name: strings.TrimSpace(section.Name), HolderIDs: []string{}, position: section.Position}
		for _, t := range s.chores {
			if t.SectionID != l.Holders || t.DeletedAt != nil || t.CompletedAt != nil || !same(t.Title, a.Name) {
				continue
			}
			a.entry, a.Includes, a.HolderIDs = t.ID, t.Description, h.split(text(t, l.Who))
			if h.Homes != nil {
				a.Home = h.Homes.which(text(t, l.Home))
			}
			if weekly := h.split(text(t, l.Turns)); len(weekly) > 1 {
				a.Weekly = weekly
			}
			asked := text(t, l.Asked)
			from, to, found := strings.Cut(asked, strings.TrimSpace(Arrow))
			offered := false
			if !found {
				from, to, found = strings.Cut(asked, strings.TrimSpace(Offer))
				offered = found
			}
			if f, t := h.named(strings.TrimSpace(from)), h.named(strings.TrimSpace(to)); found && f != nil && t != nil && slices.Contains(a.HolderIDs, f.ID) {
				a.Passing = &Passing{f.ID, t.ID, offered}
			}
			break
		}
		h.Areas = append(h.Areas, a)
	}
	slices.SortStableFunc(h.Areas, func(a, b Area) int { return cmp.Compare(a.position, b.position) })
}

func (s *source) addChores(h *Household, l Lists, now time.Time) {
	doneAt := map[string]int64{}
	for _, t := range s.chores {
		if t.SeriesID != "" && t.CompletedAt != nil && t.DeletedAt == nil && !t.Skipped {
			doneAt[t.SeriesID] = max(doneAt[t.SeriesID], int64(*t.CompletedAt))
		}
	}
	for _, t := range s.chores {
		if t.DeletedAt != nil || t.ParentID != "" || t.SectionID == l.Holders {
			continue
		}
		var moved, missed bool
		if t.CompletedAt == nil {
			t, moved, missed = s.onItsDay(t, l, now.Format(time.DateOnly))
		}
		day := dayOf(&t)
		who := text(t, l.Who)
		if t.CompletedAt != nil {
			if t.Skipped || worth(t, l) < 0 || now.Sub(t.CompletedAt.Time()) > recent {
				continue
			}
			c := Completion{ChoreID: cmp.Or(t.SeriesID, t.ID), Title: t.Title, Day: cmp.Or(t.OccurrenceDate, day), At: int64(*t.CompletedAt)}
			c.PersonID = h.holder(t.CompletedBy, who)
			h.Completions = append(h.Completions, c)
			continue
		}
		c := Chore{ID: t.ID, Title: t.Title, Day: day, Repeat: repeat(t.Recurrence), DoneMeans: t.Description, Steps: s.steps(t.ID), DoneAt: doneAt[t.ID], position: t.Position}
		if l.Picture != "" {
			c.Picture = drawingIn(text(t, l.Picture))
		}
		c.Stars, c.NotInHolidays, c.SchoolDays = starsIn(t, l.Stars), notInHolidays(t, l), daysIn(t, l)
		c.MissedOver, c.Season, c.Daypart, c.NoYes = missedOver(t, l), seasonIn(t, l), daypartIn(t, l), needsNoYes(t, l)
		if missed {
			for i := range c.Steps { // the new day begins with the first one
				c.Steps[i].Done = false
			}
		}
		if slices.ContainsFunc(h.Areas, func(a Area) bool { return a.ID == t.SectionID }) {
			c.AreaID = t.SectionID
		}
		a := s.arrange(h, t, l, now.Format(time.DateOnly))
		if moved {
			if a.change == nil {
				a.change = map[string]any{}
			}
			a.change["due"], a.settled, a.missed = t.Due, false, missed
		}
		c.arranged, c.HolderID, c.Turns = a, a.usual, a.turns
		if !is(a.now, a.usual) {
			c.StandIn = &OneDay{a.now, a.written.Away}
		}
		h.Chores = append(h.Chores, c)
	}
	slices.SortStableFunc(h.Chores, func(a, b Chore) int { return cmp.Compare(a.position, b.position) })
	slices.SortStableFunc(h.Completions, func(a, b Completion) int { return cmp.Compare(a.At, b.At) })
}

var everyDays = regexp.MustCompile(`^every (?:(\d+) )?(day|week)s?( after completion)?$`)

func repeat(rule string) *Repeat {
	if rule == "" {
		return nil
	}
	m := everyDays.FindStringSubmatch(strings.ToLower(rule))
	if m == nil {
		return &Repeat{Days: 7, From: "fixed", Rule: rule}
	}
	days, err := strconv.Atoi(cmp.Or(m[1], "1"))
	if err != nil || days < 1 {
		return &Repeat{Days: 7, From: "fixed", Rule: rule}
	}
	if m[2] == "week" {
		days *= 7
	}
	if m[3] != "" {
		return &Repeat{Days: days, From: "elastic"}
	}
	return &Repeat{Days: days, From: "fixed"}
}

func (r *Repeat) rule() string {
	if r == nil {
		return ""
	}
	if r.Rule != "" {
		return r.Rule
	}
	rule := "every day"
	if r.Days > 1 {
		rule = "every " + strconv.Itoa(r.Days) + " days"
	}
	if r.From == "elastic" {
		rule += " after completion"
	}
	return rule
}

// sectionsOf gives the sections of a list in their order.
func (s *source) sectionsOf(projectID string) []Section {
	all := []Section{}
	for _, o := range s.sections {
		if o.ProjectID == projectID && o.DeletedAt == nil {
			all = append(all, Section{o.ID, strings.TrimSpace(o.Name), o.Aisle, "", o.Position})
		}
	}
	slices.SortStableFunc(all, func(a, b Section) int { return cmp.Compare(a.position, b.position) })
	return all
}

// ready marks the sections that still have a name of the app's own. Of two with the same one, the first is marked, so that
// no two are shown under one name.
func ready(sections []Section, is func(words, Section) (string, bool)) []Section {
	for i := range sections {
		for _, w := range languages {
			if name, ok := is(w, sections[i]); ok && !slices.ContainsFunc(sections[:i], func(s Section) bool { return s.Ready == name }) {
				sections[i].Ready = name
			}
		}
	}
	return sections
}

// sectionOf is where a thing is, or "" when it is in no section that is still there.
func sectionOf(sections []Section, t opentodo.Task) string {
	if slices.ContainsFunc(sections, func(s Section) bool { return s.ID == t.SectionID }) {
		return t.SectionID
	}
	return ""
}

func (s *source) addShopping(h *Household, l Lists, now time.Time) {
	h.Aisles = ready(s.sectionsOf(l.Shopping), func(w words, a Section) (string, bool) {
		return a.Key, a.Key != "" && same(a.Name, w.aisles[a.Key])
	})
	items := slices.Clone(s.shopping)
	slices.SortStableFunc(items, func(a, b opentodo.Task) int { return cmp.Compare(a.Position, b.Position) })
	for _, t := range items {
		if t.DeletedAt != nil || t.ParentID != "" {
			continue
		}
		i := Item{ID: t.ID, Name: t.Title, Quantity: text(t, l.Quantity), SectionID: sectionOf(h.Aisles, t), PersonID: h.holder(t.AssigneeID, "")}
		i.Loose = i.SectionID == "" && slices.Contains(s.loose, t.ID)
		if t.CompletedAt != nil {
			if now.Sub(t.CompletedAt.Time()) > recent || int64(*t.CompletedAt) <= s.cartEmptied {
				h.Bought = append(h.Bought, Bought{i.Name, i.SectionID, i.Loose})
				continue
			}
			i.TickedAt = int64(*t.CompletedAt)
		}
		h.Shopping = append(h.Shopping, i)
	}
}
