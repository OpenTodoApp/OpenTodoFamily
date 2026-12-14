package household

import (
	"slices"
	"strings"
	"testing"
)

func TestReadRecipe(t *testing.T) {
	for name, c := range map[string]struct {
		note, ingredients, text string
	}{
		"ours":               {"## Ingredients\n\n- 400 g pasta\n- cheese\n\n## Method\n\nBoil.\n\nBake.", "400 g pasta|cheese", "Boil.\n\nBake."},
		"the other language": {"# Ingredienti:\r\n* [ ] farina\r\n* [x] uova\r\n### PREPARAZIONE\r\nImpasta.", "farina|uova", "Impasta."},
		"only a list":        {"From grandma.\n\n- flour\n\n- eggs\n\nMix for ten minutes.", "flour|eggs", "From grandma.\n\nMix for ten minutes."},
		"steps are no list":  {"1. Boil\n2. Bake", "", "1. Boil\n2. Bake"},
		"no bullets":         {"## Ingredients\nflour\neggs\n\nMix.", "flour|eggs", "Mix."},
		"numbered":           {"## Ingredients\n1. flour\n2) eggs\nMix.", "flour|eggs", "Mix."},
		"another heading":    {"## Ingredients\n- flour\n## Sauce\n- tomato", "flour", "## Sauce\n- tomato"},
		"nothing in it":      {"## Ingredients\n\n## Method\n\n- a step", "", "- a step"},
		"empty":              {"", "", ""},
	} {
		r := readRecipe(c.note)
		if got := strings.Join(r.ingredients, "|"); got != c.ingredients || r.text != c.text {
			t.Errorf("%s: %q %q", name, got, r.text)
		}
		for _, in := range []RecipeInput{
			{Ingredients: append([]string{"salt"}, r.ingredients...), Text: r.text}, {Ingredients: r.ingredients, Text: r.text + "\n\nServe."}, {Text: r.text}, {Ingredients: r.ingredients},
		} {
			in.Name = "Dish"
			in, err := in.clean()
			if err != nil {
				t.Fatal(err)
			}
			note := r.with(in, languages["it"])
			if again := readRecipe(note); !slices.Equal(again.ingredients, in.Ingredients) || again.text != in.Text {
				t.Errorf("%s: wrote %+v, read %q %q from %q", name, in, again.ingredients, again.text, note)
			}
		}
	}
	// What people wrote keeps its form when only an ingredient is added.
	note := "Grandma's, *really*.\n\n- flour\n\nMix.\n\n## Wine\nRed."
	r := readRecipe(note)
	if got := r.with(RecipeInput{Ingredients: []string{"flour", "eggs"}, Text: r.text}, languages["en"]); got != "Grandma's, *really*.\n\n- flour\n- eggs\n\nMix.\n\n## Wine\nRed." {
		t.Errorf("%q", got)
	}
}
