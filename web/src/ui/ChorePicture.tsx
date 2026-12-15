import {
  Backpack,
  Bath,
  BedDouble,
  BookOpen,
  BrushCleaning,
  Car,
  Check,
  ChefHat,
  Flower2,
  Package,
  PawPrint,
  Refrigerator,
  Shirt,
  ShoppingCart,
  Sprout,
  ToyBrick,
  Trash2,
  Utensils,
  UtensilsCrossed,
  WashingMachine,
  type LucideIcon,
} from 'lucide-react'
import type { Picture } from '../household/pictures'
import type { Hue } from '../household/types'

export const pictureIcons: Record<Picture, LucideIcon> = {
  utensils: Utensils,
  'utensils-crossed': UtensilsCrossed,
  'washing-machine': WashingMachine,
  shirt: Shirt,
  'trash-2': Trash2,
  sprout: Sprout,
  'flower-2': Flower2,
  'paw-print': PawPrint,
  'bed-double': BedDouble,
  'toy-brick': ToyBrick,
  backpack: Backpack,
  'book-open': BookOpen,
  bath: Bath,
  'brush-cleaning': BrushCleaning,
  'chef-hat': ChefHat,
  refrigerator: Refrigerator,
  'shopping-cart': ShoppingCart,
  car: Car,
  package: Package,
}

const sizes = { m: 'size-10 rounded-xl', xl: 'size-40 rounded-[2.5rem]' }

/** A chore's drawing in the colour of whose it is; a tick once it is done; an empty frame without one. */
export function ChorePicture({
  picture,
  hue,
  done,
  size = 'm',
}: {
  picture?: Picture
  hue?: Hue
  done?: boolean
  size?: keyof typeof sizes
}) {
  const Icon = done ? Check : picture && pictureIcons[picture]
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center ${sizes[size]} ${done ? 'bg-act text-on-act' : Icon ? '' : 'border-2 border-line'}`}
      style={
        done || !Icon ? undefined : { background: `var(--${hue ?? 'tint'})`, color: `var(--on-${hue ?? 'green'})` }
      }
    >
      {Icon && <Icon className="size-[58%]" strokeWidth={done ? 2.5 : size === 'xl' ? 1.5 : 1.75} />}
    </span>
  )
}
