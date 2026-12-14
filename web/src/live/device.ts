/** What a person would call this device in a list: "iPhone", "Firefox, Linux". */
export function deviceName(agent = navigator.userAgent, touch = navigator.maxTouchPoints): string {
  if (agent.includes('iPhone')) return 'iPhone'
  // An iPad says it is a Mac; no Mac has a touch screen.
  if (agent.includes('iPad') || (agent.includes('Macintosh') && touch > 1)) return 'iPad'
  if (agent.includes('Android')) return agent.includes('Mobile') ? 'Android' : 'Android tablet'
  const browser = /Firefox/.test(agent) ? 'Firefox' : /Edg\//.test(agent) ? 'Edge' : /Chrome/.test(agent) ? 'Chrome' : /Safari/.test(agent) ? 'Safari' : '' // prettier-ignore
  const system = /Macintosh/.test(agent) ? 'Mac' : /Windows/.test(agent) ? 'Windows' : /Linux/.test(agent) ? 'Linux' : '' // prettier-ignore
  return [browser, system].filter(Boolean).join(', ') || '?'
}
