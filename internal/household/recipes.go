package household

import (
	"context"
	"errors"
	"regexp"
	"slices"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Recipe is how the home makes a dish. It is a note in OpenTodo, and belongs to the meals that have its name.
type Recipe struct {
	ID string `json:"id"`
	RecipeInput
}

// RecipeInput is what a person writes about a recipe: one ingredient a line, and the rest as it comes.
type RecipeInput struct {
	Name        string   `json:"name"`
	Ingredients []string `json:"ingredients"`
	Text        string   `json:"text"`
}

const recipesLock = "recipes"

var (
	heading  = regexp.MustCompile(`^#{1,6}\s+(.+?)[\s:#]*$`)
	bullet   = regexp.MustCompile(`^\s*[-*+]\s+(?:\[[ xX]\]\s+)?(.*)$`)
	numbered = regexp.MustCompile(`^\s*\d+[.)]\s+(.*)$`)
)

// titled says whether a line is a heading with one of the words, in any of our languages: homes change theirs.
func titled(line string, word func(words) string) bool {
	m := heading.FindStringSubmatch(line)
	if m == nil {
		return false
	}
	for _, w := range languages {
		if same(m[1], word(w)) {
			return true
		}
	}
	return false
}

func ingredientsWord(w words) string { return w.ingredients }
func methodWord(w words) string      { return w.method }

// recipeText is a note taken apart: its lines from start to end are the ingredients. Without any, start is -1.
type recipeText struct {
	lines       []string
	start, end  int
	ingredients []string
	text        string // everything else, without our own headings
}

// readRecipe finds the ingredients under their heading, or else in the first list.
func readRecipe(note string) recipeText {
	r := recipeText{lines: strings.Split(strings.ReplaceAll(note, "\r\n", "\n"), "\n"), start: -1}
	title := slices.IndexFunc(r.lines, func(l string) bool { return titled(l, ingredientsWord) })
	if title >= 0 {
		r.start = title + 1
	} else if r.start = slices.IndexFunc(r.lines, bullet.MatchString); r.start < 0 {
		r.text = strings.TrimSpace(note)
		return r
	}
	listed := false
	for r.end = r.start; r.end < len(r.lines); r.end++ {
		line := r.lines[r.end]
		if strings.TrimSpace(line) == "" {
			if !listed && len(r.ingredients) > 0 {
				break // written without a list: a gap ends them
			}
			continue
		}
		m := bullet.FindStringSubmatch(line)
		if m == nil && title >= 0 {
			m = numbered.FindStringSubmatch(line)
		}
		if heading.MatchString(line) || m == nil && listed {
			break
		}
		if m != nil {
			line, listed = m[1], true
		}
		if line = strings.TrimSpace(line); line != "" {
			r.ingredients = append(r.ingredients, line)
		}
	}
	before, after := r.lines[:r.start], r.lines[r.end:]
	if title >= 0 {
		before = r.lines[:title]
	}
	if i := slices.IndexFunc(after, func(l string) bool { return strings.TrimSpace(l) != "" }); i >= 0 && titled(after[i], methodWord) {
		after = after[i+1:]
	}
	r.text = strings.TrimSpace(strings.TrimSpace(strings.Join(before, "\n")) + "\n\n" + strings.TrimSpace(strings.Join(after, "\n")))
	return r
}

func bullets(ingredients []string) []string {
	lines := []string{}
	for _, i := range ingredients {
		lines = append(lines, "- "+i)
	}
	return lines
}

// with gives the note with other ingredients and another text. As long as the text is the same, the note keeps its form.
func (r recipeText) with(in RecipeInput, w words) string {
	if len(r.ingredients) > 0 && len(in.Ingredients) > 0 && in.Text == r.text {
		lines := slices.Clone(r.lines[:r.start])
		if n := len(lines); n > 0 && strings.TrimSpace(lines[n-1]) != "" {
			lines = append(lines, "")
		}
		lines = append(append(lines, bullets(in.Ingredients)...), "")
		return strings.TrimSpace(strings.Join(append(lines, r.lines[r.end:]...), "\n"))
	}
	parts := []string{"## " + w.ingredients}
	if len(in.Ingredients) > 0 {
		parts = append(parts, strings.Join(bullets(in.Ingredients), "\n"))
	}
	if in.Text != "" {
		parts = append(parts, "## "+w.method, in.Text)
	}
	return strings.Join(parts, "\n\n")
}

func (in RecipeInput) clean() (RecipeInput, error) {
	in.Name = strings.Join(strings.Fields(in.Name), " ")
	if in.Name == "" {
		return in, errEmpty
	}
	ingredients := []string{}
	for _, i := range in.Ingredients {
		if i = strings.Join(strings.Fields(i), " "); i != "" {
			ingredients = append(ingredients, i)
		}
	}
	in.Ingredients, in.Text = ingredients, strings.TrimSpace(strings.ReplaceAll(in.Text, "\r\n", "\n"))
	return in, nil
}

func (s *source) addRecipes(h *Household) {
	for _, n := range s.notes {
		r := readRecipe(n.Text())
		in, err := RecipeInput{Name: n.Title, Ingredients: r.ingredients, Text: r.text}.clean()
		if err != nil {
			continue // a note without a title is no dish
		}
		h.Recipes = append(h.Recipes, Recipe{n.ID, in})
	}
	slices.SortStableFunc(h.Recipes, func(a, b Recipe) int { return strings.Compare(strings.ToLower(a.Name), strings.ToLower(b.Name)) })
}

// recipes gives the view and what was written, for a change to the recipes. other is the one that may have the name.
func (m *Home) recipes(ctx context.Context, by Actor, in RecipeInput, other string) (*view, RecipeInput, error) {
	in, err := in.clean()
	if err != nil {
		return nil, in, err
	}
	v, err := m.meals(ctx, by)
	if err != nil {
		return nil, in, err
	}
	if slices.ContainsFunc(v.Recipes, func(r Recipe) bool { return r.ID != other && same(r.Name, in.Name) }) {
		return nil, in, errNameTaken
	}
	return v, in, nil
}

// AddRecipe writes a recipe as a note.
func (m *Home) AddRecipe(ctx context.Context, by Actor, key string, in RecipeInput) (Undo, error) {
	defer m.locks.lock(recipesLock)()
	v, in, err := m.recipes(ctx, by, in, "")
	if err != nil {
		return nil, err
	}
	made, err := by.Caller.CreateNote(opentodo.WithKey(ctx, key), map[string]any{
		"project_id": v.lists.Meals, "title": in.Name, "description": recipeText{start: -1}.with(in, say(v.lists.Lang))})
	if err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteNote(ctx, made.ID)) }, nil
}

func (v *view) note(id string) *opentodo.Note {
	i := slices.IndexFunc(v.src.notes, func(n opentodo.Note) bool { return n.ID == id })
	if i < 0 {
		return nil
	}
	return &v.src.notes[i]
}

// renamed gives a meal another name for a dish, alone or as one of several: "Spaghetti + Pesto".
func renamed(meal, from, to string) string {
	if same(meal, from) {
		return to
	}
	const plus = " + "
	dishes := strings.Split(meal, plus)
	for i, d := range dishes {
		if same(d, from) {
			dishes[i] = to
		}
	}
	return strings.Join(dishes, plus)
}

// ChangeRecipe replaces what a recipe says. The meals of that dish get its new name too.
func (m *Home) ChangeRecipe(ctx context.Context, by Actor, id string, in RecipeInput) (Undo, error) {
	defer m.locks.lock(recipesLock)()
	v, in, err := m.recipes(ctx, by, in, id)
	if err != nil {
		return nil, err
	}
	before := v.note(id)
	if before == nil {
		return nil, errMissing
	}
	change := map[string]any{"title": in.Name}
	if r := readRecipe(before.Text()); in.Text != r.text || !slices.Equal(in.Ingredients, r.ingredients) {
		// What was added at the end and is in no device's copy yet stays there, and would be in the note twice.
		change["description"] = strings.TrimSuffix(r.with(in, say(v.lists.Lang)), before.Added())
	}
	after, err := by.Caller.PatchNote(ctx, id, "", change)
	if err != nil {
		return nil, gone(err)
	}
	rename := func(ctx context.Context, by Actor, from, to string) error {
		if from == to {
			return nil
		}
		var errs []error
		for _, t := range v.src.meals {
			if has := renamed(t.Title, before.Title, "") != t.Title; has && t.DeletedAt == nil {
				_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"title": renamed(t.Title, before.Title, to)})
				if !opentodo.IsStatus(err, 404) {
					errs = append(errs, err)
				}
			}
		}
		return errors.Join(errs...)
	}
	if err := rename(ctx, by, before.Title, in.Name); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(recipesLock)()
		_, err := by.Caller.PatchNote(ctx, id, after.Version, map[string]any{"title": before.Title, "description": before.Description})
		if opentodo.IsStatus(err, 409) {
			return errTaken
		}
		if err != nil {
			return gone(err)
		}
		return rename(ctx, by, in.Name, before.Title)
	}, nil
}

// RemoveRecipe moves a recipe to OpenTodo's trash. Meals of that dish stay.
func (m *Home) RemoveRecipe(ctx context.Context, by Actor, id string) (Undo, error) {
	defer m.locks.lock(recipesLock)()
	v, err := m.meals(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.note(id) == nil {
		return nil, errMissing
	}
	if err := by.Caller.DeleteNote(ctx, id); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchNote(ctx, id, "", map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}
