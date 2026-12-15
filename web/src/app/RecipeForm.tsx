import { useState } from 'react'
import { nameFree } from '../household/meals'
import type { Recipe } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { TextArea, TextField } from '../ui/fields'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

/** Writes a recipe, for the dish `name` if there is one, or changes the one it is given. */
export function RecipeForm({
  recipe,
  name: dish = '',
  onClose,
}: {
  recipe?: Recipe
  name?: string
  onClose: (removed?: boolean) => void
}) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const [name, setName] = useState(recipe?.name ?? dish)
  const [ingredients, setIngredients] = useState(recipe?.ingredients.join('\n') ?? '')
  const [text, setText] = useState(recipe?.text ?? '')
  const free = nameFree(household, name, recipe?.id)
  return (
    <Sheet title={recipe ? t.changeRecipe : t.newRecipe} onClose={() => onClose()}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim() || !free) return
          const input = { name: name.trim(), ingredients: ingredients.split('\n'), text }
          const undo = act(
            recipe ? { type: 'changeRecipe', recipe: recipe.id, ...input } : { type: 'addRecipe', ...input },
          )
          if (undo) say(recipe ? t.changed(input.name) : t.added(input.name), undo)
          onClose()
        }}
      >
        <TextField
          label={t.dish}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus={!recipe && !dish}
          autoComplete="off"
          maxLength={200}
          error={free ? undefined : t.errors.name_taken}
        />
        <TextArea
          label={t.ingredients}
          hint={t.oneALine}
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
          autoFocus={!recipe && !!dish}
          rows={6}
          maxLength={10_000}
        />
        <TextArea
          label={t.method}
          hint={t.optional}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          maxLength={20_000}
        />
        <Button kind="main" type="submit" disabled={!name.trim() || !free}>
          {recipe ? t.save : t.add}
        </Button>
        {recipe && (
          <Button
            kind="quiet"
            onClick={() => {
              say(t.removed(recipe.name), act({ type: 'removeRecipe', recipe: recipe.id }))
              onClose(true)
            }}
          >
            {t.remove}
          </Button>
        )}
      </form>
    </Sheet>
  )
}
