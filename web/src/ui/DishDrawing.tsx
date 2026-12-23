import { dishDrawing } from '../household/drawn'
import { Drawing } from './Drawing'

/** A dish as it comes to the table, or else what is in it; a pot for the others, a set table for eating out. */
export const DishDrawing = ({ dish, className }: { dish: string; className?: string }) => (
  <Drawing name={dishDrawing(dish)} className={className} />
)
