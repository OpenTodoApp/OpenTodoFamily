import {
  Bath,
  BedDouble,
  DoorOpen,
  House,
  PawPrint,
  Sofa,
  Sprout,
  ToyBrick,
  Utensils,
  WashingMachine,
  type LucideIcon,
} from 'lucide-react'

/** Known by the words people use, in both languages, as an area is only a name in OpenTodo. */
const known: [RegExp, LucideIcon][] = [
  [/cucin|kitchen/, Utensils],
  [/bagn|bath/, Bath],
  [/soggiorn|salott|living|lounge/, Sofa],
  [/camerett|giochi|child|kids|nursery|play/, ToyBrick],
  [/camer|bedroom/, BedDouble],
  [/ingress|corridoi|hall|entrance/, DoorOpen],
  [/lavand|bucat|laundry/, WashingMachine],
  [/animal|gatt|cane|pet|cat|dog/, PawPrint],
  [/piant|giardin|orto|balcon|plant|garden/, Sprout],
]

export function RoomIcon({ name, className = 'size-5 text-soft' }: { name: string; className?: string }) {
  const Icon = known.find(([words]) => words.test(name.toLowerCase()))?.[1] ?? House
  return <Icon aria-hidden className={`shrink-0 ${className}`} strokeWidth={1.75} />
}
