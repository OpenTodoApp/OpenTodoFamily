/** From this hour of the device's day, a chore nobody took is suggested to someone. Apart, so that Today knows it
 * without loading the rest. */
export const suggestFrom = 12

/** The week at a glance shows from Sunday at six in the evening to the end of Monday, on the device's clock. */
export const weekTime = (now: number) => {
  const d = new Date(now)
  return (d.getDay() === 0 && d.getHours() >= 18) || d.getDay() === 1
}
