package household

import (
	"context"
	"errors"
	"fmt"
	"slices"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// words are the names a person sees in OpenTodo.
type words struct {
	chores, people, shopping, holders, roles string
	who, asked, drawing, colour, quantity    string
	role, may, mayPeople, mayChores          string
	choresNote, peopleNote                   string
	meals, mealsNote, ingredients, method    string
	mealtimes                                []string // the last is what a home had before there were others
	turns, away                              string
	dates, since, birthdayOf, birthday       string
	appointments, whose, where               string
	picture, place, stars, stay, home        string
	confirm, yes, holidays, leftOut          string // what stands in the fields "To confirm" and "Holidays"
	schoolDay                                string
	rewards, askedBy                         string
	aisles                                   map[string]string
}

var languages = map[string]words{
	"en": {
		chores: "Chores", people: "People", shopping: "Shopping", holders: "Who looks after what", roles: "Roles",
		role: "Role", may: "May change", mayPeople: "people", mayChores: "chores",
		who: "Who", asked: "Handing over", drawing: "Drawing", colour: "Colour", quantity: "Quantity",
		choresNote: "The home's chores. OpenTodo Family shows them too.",
		peopleNote: "People of the home, and how OpenTodo Family shows them.",
		meals:      "Meals", ingredients: "Ingredients", method: "Method", turns: "Turns", away: "Away",
		dates: "Dates", since: "Since", birthdayOf: "Birthday of", birthday: "%s’s birthday",
		appointments: "Appointments", whose: "For", where: "Where",
		picture: "Picture", place: "Place", stars: "Stars", stay: "Lives in", home: "Home",
		confirm: "To confirm", yes: "yes", holidays: "Holidays", leftOut: "left out", schoolDay: "School day",
		rewards: "Rewards", askedBy: "Asked by",
		mealsNote: "What there is to eat on which day, and the home's recipes as notes. OpenTodo Family shows them too.",
		mealtimes: []string{"Breakfast", "Lunch", "Dinner"},
		aisles: map[string]string{"produce": "Fruit and veg", "bakery": "Bakery", "dairy": "Dairy and eggs", "meat": "Meat and fish",
			"pantry": "Cupboard", "frozen": "Frozen", "drinks": "Drinks", "household": "For the home", "personal": "Personal care"},
	},
	"it": {
		chores: "Faccende", people: "Persone", shopping: "Spesa", holders: "Chi si occupa di cosa", roles: "Ruoli",
		role: "Ruolo", may: "Può cambiare", mayPeople: "persone", mayChores: "faccende",
		who: "Chi", asked: "Passaggio", drawing: "Disegno", colour: "Colore", quantity: "Quantità",
		choresNote: "Le faccende di casa. Si vedono anche in OpenTodo Family.",
		peopleNote: "Le persone di casa, e come le mostra OpenTodo Family.",
		meals:      "Pasti", ingredients: "Ingredienti", method: "Preparazione", turns: "Turni", away: "Via",
		dates: "Date", since: "Dal", birthdayOf: "Compleanno di", birthday: "Compleanno di %s",
		appointments: "Appuntamenti", whose: "Per", where: "Dove",
		picture: "Immagine", place: "Posto", stars: "Stelle", stay: "Vive a", home: "Casa",
		confirm: "Da confermare", yes: "sì", holidays: "Vacanze", leftOut: "si salta", schoolDay: "Giorno di scuola",
		rewards: "Premi", askedBy: "Chiesto da",
		mealsNote: "Cosa si mangia e quando, e le ricette di casa come note. Si vedono anche in OpenTodo Family.",
		mealtimes: []string{"Colazione", "Pranzo", "Cena"},
		aisles: map[string]string{"produce": "Frutta e verdura", "bakery": "Pane", "dairy": "Latticini e uova", "meat": "Carne e pesce",
			"pantry": "Dispensa", "frozen": "Surgelati", "drinks": "Bevande", "household": "Per la casa", "personal": "Igiene"},
	},
	"de": {
		chores: "Hausarbeiten", people: "Personen", shopping: "Einkauf", holders: "Wer sich um was kümmert", roles: "Rollen",
		role: "Rolle", may: "Darf ändern", mayPeople: "Personen", mayChores: "Hausarbeiten",
		who: "Wer", asked: "Übergabe", drawing: "Zeichnung", colour: "Farbe", quantity: "Menge",
		choresNote: "Die Hausarbeiten des Zuhauses. OpenTodo Family zeigt sie auch.",
		peopleNote: "Die Personen des Zuhauses, und wie OpenTodo Family sie zeigt.",
		meals:      "Essen", ingredients: "Zutaten", method: "Zubereitung", turns: "Reihum", away: "Weg",
		dates: "Termine", since: "Seit", birthdayOf: "Geburtstag von", birthday: "Geburtstag von %s",
		appointments: "Kalender", whose: "Für", where: "Wo",
		picture: "Bild", place: "Platz", stars: "Sterne", stay: "Wohnt in", home: "Zuhause",
		confirm: "Zu bestätigen", yes: "ja", holidays: "Ferien", leftOut: "fällt aus", schoolDay: "Schultag",
		rewards: "Belohnungen", askedBy: "Gewünscht von",
		mealsNote: "Was es an welchem Tag zu essen gibt, und die Rezepte des Zuhauses als Notizen. OpenTodo Family zeigt sie auch.",
		mealtimes: []string{"Frühstück", "Mittagessen", "Abendessen"},
		aisles: map[string]string{"produce": "Obst und Gemüse", "bakery": "Brot", "dairy": "Milchprodukte und Eier", "meat": "Fleisch und Fisch",
			"pantry": "Vorrat", "frozen": "Tiefkühl", "drinks": "Getränke", "household": "Für den Haushalt", "personal": "Pflege"},
	},
	"ru": {
		chores: "Дела", people: "Люди", shopping: "Покупки", holders: "Кто за что отвечает", roles: "Роли",
		role: "Роль", may: "Может менять", mayPeople: "людей", mayChores: "дела",
		who: "Кто", asked: "Передача", drawing: "Рисунок", colour: "Цвет", quantity: "Количество",
		choresNote: "Дела дома. Они видны и в OpenTodo Family.",
		peopleNote: "Люди дома, и как их показывает OpenTodo Family.",
		meals:      "Еда", ingredients: "Продукты", method: "Как готовить", turns: "По очереди", away: "Нет",
		dates: "Даты", since: "С", birthdayOf: "День рождения", birthday: "День рождения: %s",
		appointments: "События", whose: "Для", where: "Где",
		picture: "Картинка", place: "Место", stars: "Звёзды", stay: "Живёт в", home: "Дом",
		confirm: "Подтвердить", yes: "да", holidays: "Каникулы", leftOut: "пропускается", schoolDay: "Учебный день",
		rewards: "Награды", askedBy: "Просит",
		mealsNote: "Что и в какой день едят, и рецепты дома как заметки. Они видны и в OpenTodo Family.",
		mealtimes: []string{"Завтрак", "Обед", "Ужин"},
		aisles: map[string]string{"produce": "Фрукты и овощи", "bakery": "Хлеб", "dairy": "Молочное и яйца", "meat": "Мясо и рыба",
			"pantry": "Кладовая", "frozen": "Заморозка", "drinks": "Напитки", "household": "Для дома", "personal": "Гигиена"},
	},
}

var aisleOrder = []string{"produce", "bakery", "dairy", "meat", "pantry", "frozen", "drinks", "household", "personal"}

// Planned is a list that setup needs. Existing is a project that already has its name.
type Planned struct {
	List     string `json:"list"`
	Name     string `json:"name"`
	Existing string `json:"existing,omitempty"`
	Ready    bool   `json:"ready"`
}

func say(lang string) words {
	if w, ok := languages[lang]; ok {
		return w
	}
	return languages["en"]
}

type plannedList struct {
	name, label, note string
	reusable          bool
	id                *string
}

func (l *Lists) plan(w words) []plannedList {
	return []plannedList{
		{"chores", w.chores, w.choresNote, false, &l.Chores},
		{"people", w.people, w.peopleNote, false, &l.People},
		{"shopping", w.shopping, "", true, &l.Shopping},
		{"meals", w.meals, w.mealsNote, false, &l.Meals},
	}
}

func usable(p opentodo.Project) bool { return p.DeletedAt == nil && !p.Archived }

// Plan says what Prepare would do. It changes nothing.
func (m *Home) Plan(ctx context.Context, c *opentodo.Caller, workspaceID, lang string) ([]Planned, error) {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return nil, err
	}
	projects, err := c.Projects(ctx)
	if err != nil {
		return nil, err
	}
	plan := []Planned{}
	for _, l := range lists.plan(say(lang)) {
		p := Planned{List: l.name, Name: l.label}
		for _, project := range projects {
			switch {
			case !usable(project) || project.WorkspaceID != workspaceID:
			case project.ID == *l.id:
				p.Ready, p.Name, p.Existing = true, project.Name, ""
			case !p.Ready && same(project.Name, l.label):
				p.Existing = project.ID
			}
		}
		plan = append(plan, p)
	}
	return plan, nil
}

// Prepare makes what the app needs in the workspace, and shares it with who is in the home. c must be a password session. use
// names existing projects to take instead of making new ones, by list. Run again, it makes only what is missing.
func (m *Home) Prepare(ctx context.Context, c *opentodo.Caller, workspaceID, lang string, use map[string]string) error {
	defer m.locks.lock("prepare")()
	w := say(lang)
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	projects, err := c.Projects(ctx)
	if err != nil {
		return err
	}
	sections, err := c.Sections(ctx)
	if err != nil {
		return err
	}
	there := func(id string) bool {
		return slices.ContainsFunc(projects, func(p opentodo.Project) bool {
			return p.ID == id && usable(p) && p.WorkspaceID == workspaceID
		})
	}
	lists.Lang = lang
	save := func() error { return m.Store.SetLists(ctx, lists) }
	for _, l := range lists.plan(w) {
		if there(*l.id) {
			continue
		}
		if id := use[l.name]; id != "" {
			if !there(id) {
				return errMissing
			}
			if l.reusable {
				if err := c.PatchProject(ctx, id, map[string]any{"reusable": true}); err != nil {
					return err
				}
			}
			*l.id = id
			sectioned := slices.ContainsFunc(sections, func(s opentodo.Section) bool { return s.ProjectID == id && s.DeletedAt == nil })
			switch l.name {
			case "shopping":
				lists.Aisled = sectioned
			case "meals":
				lists.Mealed = sectioned
			}
		} else if *l.id, err = create(ctx, "project-"+l.name, workspaceID, func(ctx context.Context) (string, bool, error) {
			p, err := c.CreateProject(ctx, opentodo.Project{Name: l.label, Description: l.note, WorkspaceID: workspaceID, Reusable: l.reusable})
			if err != nil {
				return "", false, err
			}
			return p.ID, usable(*p), nil
		}); err != nil {
			return err
		} else if l.name == "shopping" {
			lists.Aisled = false
		} else if l.name == "meals" {
			lists.Mealed = false
		}
		if err := save(); err != nil {
			return err
		}
		if err := m.forgetReached(ctx); err != nil {
			return err
		}
	}

	section := func(project, name, aisle string, position float64) (string, error) {
		for _, s := range sections {
			if s.ProjectID == project && s.DeletedAt == nil && (aisle != "" && s.Aisle == aisle || aisle == "" && s.Aisle == "" && same(s.Name, name)) {
				return s.ID, nil
			}
		}
		return create(ctx, fmt.Sprintf("section-%s-%.0f", project, position), workspaceID, func(ctx context.Context) (string, bool, error) {
			s, err := c.CreateSection(ctx, opentodo.Section{ProjectID: project, Name: name, Aisle: aisle, Position: position})
			if err != nil {
				return "", false, err
			}
			return s.ID, s.DeletedAt == nil, nil
		})
	}
	// Last in OpenTodo, after the areas that people add.
	if lists.Holders, err = section(lists.Chores, w.holders, "", 1e6); err != nil {
		return err
	}
	if lists.Roles, err = section(lists.People, w.roles, "", 1e6); err != nil {
		return err
	}
	for i, aisle := range aisleOrder {
		if lists.Aisled {
			break // an aisle that was removed stays removed
		}
		if _, err := section(lists.Shopping, w.aisles[aisle], aisle, float64(i+1)); err != nil {
			return err
		}
	}
	lists.Aisled = true
	if !lists.Mealed {
		if err := m.firstMealtimes(ctx, c, lists, w, projects, section); err != nil {
			return err
		}
		lists.Mealed = true
	}

	fields, err := c.Fields(ctx)
	if err != nil {
		return err
	}
	for _, f := range []struct {
		id            *string
		project, name string
	}{
		{&lists.Who, lists.Chores, w.who}, {&lists.Asked, lists.Chores, w.asked},
		{&lists.Drawing, lists.People, w.drawing}, {&lists.Colour, lists.People, w.colour},
		{&lists.Role, lists.People, w.role}, {&lists.May, lists.People, w.may},
		{&lists.Quantity, lists.Shopping, w.quantity}, {&lists.Cook, lists.Meals, w.who},
	} {
		i := slices.IndexFunc(fields, func(o opentodo.Field) bool {
			return o.ProjectID == f.project && o.Type == "text" && (o.ID == *f.id || same(o.Name, f.name))
		})
		if i >= 0 {
			*f.id = fields[i].ID
			continue
		}
		made, err := c.CreateField(ctx, opentodo.Field{ProjectID: f.project, Name: f.name, Type: "text"})
		if err != nil {
			return err
		}
		*f.id = made.ID
	}
	if err := save(); err != nil {
		return err
	}
	return m.ShareWithMembers(ctx, c, workspaceID)
}

// firstMealtimes makes the meals a home starts with. What was planned before there were any was
// dinner, in a list of that name.
func (m *Home) firstMealtimes(ctx context.Context, c *opentodo.Caller, lists Lists, w words, projects []opentodo.Project,
	section func(project, name, aisle string, position float64) (string, error)) error {
	dinner := ""
	for i, name := range w.mealtimes {
		id, err := section(lists.Meals, name, "", float64(i+1))
		if err != nil {
			return err
		}
		dinner = id
	}
	for _, p := range projects {
		if p.ID == lists.Meals && same(p.Name, w.mealtimes[len(w.mealtimes)-1]) {
			if err := c.PatchProject(ctx, p.ID, map[string]any{"name": w.meals, "description": w.mealsNote}); err != nil {
				return err
			}
		}
	}
	tasks, err := c.Tasks(ctx, lists.Meals)
	if err != nil {
		return err
	}
	for _, t := range tasks {
		if t.DeletedAt != nil || t.ParentID != "" || t.SectionID != "" {
			continue
		}
		if _, err := c.PatchTask(ctx, t.ID, map[string]any{"section_id": dinner}); err != nil {
			return err
		}
	}
	return nil
}

// create makes one thing under a key of its own, so that a setup that was interrupted finds what it made. When that was
// deleted since, the next key makes a new one.
func create(ctx context.Context, what, workspaceID string, do func(context.Context) (id string, usable bool, err error)) (string, error) {
	for try := range 50 {
		id, ok, err := do(opentodo.WithKey(ctx, fmt.Sprintf("family-%s-%s-%d", what, workspaceID, try)))
		switch {
		case opentodo.IsStatus(err, 409): // made in another language or under another name
			continue
		case err != nil:
			return "", err
		case ok:
			return id, nil
		}
	}
	return "", errors.New("could not make " + what)
}

// Renew is for when the owner signs in: it makes what a newer version of the app needs, and makes sure that
// everyone in the home has the lists. c must be their password session.
func (m *Home) Renew(ctx context.Context, c *opentodo.Caller, workspaceID string) error {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	sections, err := c.Sections(ctx)
	if err != nil {
		return err
	}
	// A list for meals that was deleted stays so, until someone asks for it.
	if lists.Complete() && (!hasSection(sections, lists.Roles) || lists.Cook == "" || !lists.Mealed) {
		return m.Prepare(ctx, c, workspaceID, lists.Lang, nil)
	}
	return m.ShareWithMembers(ctx, c, workspaceID)
}

// ShareWithMembers lets everyone who is in the home edit its lists. c must be a password session of someone who may share
// them.
func (m *Home) ShareWithMembers(ctx context.Context, c *opentodo.Caller, workspaceID string) error {
	workspaces, err := c.Workspaces(ctx)
	if err != nil {
		return err
	}
	for _, w := range workspaces {
		if w.ID != workspaceID {
			continue
		}
		members, err := m.membersOf(ctx, w)
		if err != nil {
			return err
		}
		return m.reach(ctx, c, w, members.In)
	}
	return nil
}
