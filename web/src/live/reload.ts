/** Opens the page again, once a minute at most: when that does not help, it does not go on. */
export function reloadOnce() {
  const last = Number(sessionStorage.getItem('reloaded'))
  if (Date.now() - last < 60_000) return
  sessionStorage.setItem('reloaded', String(Date.now()))
  location.reload()
}
