// Pan y queso: two captains take turns picking players until everyone is on a
// team. The captain who wins the "pan y queso" walk-off picks first.

export const TEAMS = ['blanco', 'oscuro']
export const otherTeam = (team) => (team === 'blanco' ? 'oscuro' : 'blanco')

const MAX_NAME_LENGTH = 30

// Turn pasted text (a WhatsApp list, one name per line, or comma separated)
// into clean names: drops list markers like "1.", "2)", "-", "•" and blanks.
export function parseNames(text) {
  return String(text || '')
    .split(/[\n,;]+/)
    .map((line) =>
      line
        .replace(/^\s*(?:\d+\s*[.)\-:]?|[-*•·–>])\s*/, '')
        .trim()
        .slice(0, MAX_NAME_LENGTH)
    )
    .filter(Boolean)
}

// Add names to a player list, skipping case-insensitive duplicates.
export function addNames(list, names) {
  const seen = new Set(list.map((p) => p.name.toLowerCase()))
  const next = [...list]
  for (const name of names) {
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    next.push({ id: `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, name })
  }
  return next
}

// Whose turn it is, given who picks first and how many picks were made.
export function teamOnTurn(first, picks) {
  return picks.length % 2 === 0 ? first : otherTeam(first)
}

// The pan y queso walk-off: captains alternate steps toward each other until
// one steps on the other's foot. Returns the step sequence (team per step)
// and the winner (whoever takes the last step). `random` is injectable for tests.
export function walkOff(random = Math.random) {
  const steps = 6 + Math.floor(random() * 6) // 6..11 steps
  const starter = random() < 0.5 ? 'blanco' : 'oscuro'
  const sequence = Array.from({ length: steps }, (_, i) => (i % 2 === 0 ? starter : otherTeam(starter)))
  return { sequence, winner: sequence[sequence.length - 1] }
}

// Final teams: captain first, then picks in order.
export function buildTeams(captains, picks) {
  const teams = { blanco: [captains.blanco], oscuro: [captains.oscuro] }
  for (const pick of picks) teams[pick.team].push(pick.id)
  return teams
}

// WhatsApp message with both teams. Link goes last (VOICE.md).
export function shareText({ teams, names, teamNames, url }) {
  const block = (team) => [
    teamNames[team],
    ...teams[team].map((id, i) => `${i + 1}. ${names[id]}${i === 0 ? ' (C)' : ''}`),
  ].join('\n')
  return [
    'Equipos a pan y queso ⚽',
    '',
    block('blanco'),
    '',
    block('oscuro'),
    '',
    `Armalos en fulbin: ${url}`,
  ].join('\n')
}
