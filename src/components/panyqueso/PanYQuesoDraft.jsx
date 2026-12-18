import { useEffect, useMemo, useState } from 'react'
import { TEAMS, teamOnTurn, walkOff, buildTeams } from '../../utils/panYQueso'

// State shape shared by the standalone page and the match modal:
// { captains: { blanco, oscuro }, walk: { sequence, winner } | null, first, picks: [{ id, team }] }
export const EMPTY_DRAFT = {
  captains: { blanco: null, oscuro: null },
  walk: null,
  first: null,
  picks: [],
}

const FLAG = {
  blanco: '/icons/teamflag-light.svg',
  oscuro: '/icons/teamflag-dark.svg',
}

const STEP_MS = 420

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function TeamFlag({ team, size = 24 }) {
  return <img src={FLAG[team]} alt="" className="pyq-flag" width={size} height={size} />
}

// Phase is derived from the state so a saved draft resumes where it was.
export function draftPhase(state, playerCount) {
  if (!state.captains.blanco || !state.captains.oscuro || !state.walk) return 'capitanes'
  if (!state.first) return 'sorteo'
  if (state.picks.length + 2 < playerCount) return 'eligiendo'
  return 'listo'
}

// Captains walk heel-to-toe toward each other saying "pan", "queso"…
// whoever steps on the other's foot picks first.
function WalkOff({ walk, names, onDone }) {
  const total = walk.sequence.length
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? total : 0))

  useEffect(() => {
    if (shown >= total) return
    const t = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 250 : STEP_MS)
    return () => clearTimeout(t)
  }, [shown, total])

  const done = shown >= total
  const steps = walk.sequence.slice(0, shown)
  const blancoSteps = steps.filter((t) => t === 'blanco').length
  const oscuroSteps = steps.filter((t) => t === 'oscuro').length
  const word = shown === 0 ? '' : shown % 2 === 1 ? 'PAN' : 'QUESO'

  return (
    <div className="pyq-walk">
      <div className="pyq-walk-word" aria-live="polite">
        <span key={shown} className="pyq-walk-word-text">{word}</span>
      </div>

      <div className="pyq-walk-track" aria-hidden="true">
        {walk.sequence.map((_, i) => {
          let cls = ''
          if (i < blancoSteps) cls = ' pyq-walk-cell--blanco'
          else if (i >= total - oscuroSteps) cls = ' pyq-walk-cell--oscuro'
          const lastBlanco = walk.winner === 'blanco' && i === blancoSteps - 1
          const lastOscuro = walk.winner === 'oscuro' && i === total - oscuroSteps
          const stomp = done && (lastBlanco || lastOscuro)
          return <span key={i} className={`pyq-walk-cell${cls}${stomp ? ' pyq-walk-cell--stomp' : ''}`} />
        })}
      </div>

      <div className="pyq-walk-names">
        {TEAMS.map((team) => (
          <span key={team} className={`pyq-walk-name${done && walk.winner === team ? ' pyq-walk-name--winner' : ''}`}>
            <TeamFlag team={team} size={20} />
            {names[team]}
          </span>
        ))}
      </div>

      {done && (
        <div className="pyq-walk-result">
          <p className="pyq-walk-result-text">Arranca {names[walk.winner]}</p>
          <button type="button" className="btn btn-primary btn-lg btn-full" onClick={onDone}>
            Empezar a elegir
          </button>
        </div>
      )}
    </div>
  )
}

export function TeamsBoard({ teams, names, teamNames, onTurn = null }) {
  return (
    <div className="pyq-teams">
      {TEAMS.map((team) => (
        <div key={team} className={`pyq-team${onTurn === team ? ' pyq-team--turn' : ''}`}>
          <div className="pyq-team-header">
            <h3 className="pyq-team-title">
              <TeamFlag team={team} size={28} />
              {teamNames[team]}
            </h3>
            <span className="count-chip">{teams[team].length}</span>
          </div>
          <ol className="pyq-team-list">
            {teams[team].map((id, i) => (
              <li key={id} className="pyq-team-player">
                <span className="count-chip count-chip--sm">{i + 1}</span>
                <span className="pyq-team-player-name">{names[id]}</span>
                {i === 0 && <span className="tag tag--grey pyq-captain-tag">Capitán</span>}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}

/**
 * The pan y queso flow once the players are known: captains → walk-off →
 * alternating picks → teams. Controlled: the parent owns `state` so the
 * standalone page can keep it across reloads.
 */
function PanYQuesoDraft({ players, teamNames, state, onChange, onBack, renderDone }) {
  const names = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p.name])),
    [players]
  )
  const phase = draftPhase(state, players.length)
  const { captains, picks } = state

  // ---- Capitanes -------------------------------------------------------
  if (phase === 'capitanes') {
    const toggleCaptain = (id) => {
      if (captains.blanco === id) return onChange({ ...state, captains: { ...captains, blanco: null } })
      if (captains.oscuro === id) return onChange({ ...state, captains: { ...captains, oscuro: null } })
      const slot = !captains.blanco ? 'blanco' : !captains.oscuro ? 'oscuro' : null
      if (!slot) return
      onChange({ ...state, captains: { ...captains, [slot]: id } })
    }
    const ready = captains.blanco && captains.oscuro

    return (
      <div className="pyq-step">
        <div className="pyq-captains">
          {TEAMS.map((team) => (
            <button
              key={team}
              type="button"
              className={`pyq-captain-slot${captains[team] ? ' pyq-captain-slot--filled' : ''}`}
              onClick={() => captains[team] && toggleCaptain(captains[team])}
              aria-label={captains[team] ? `Quitar capitán ${teamNames[team]}` : `Capitán ${teamNames[team]}`}
            >
              <TeamFlag team={team} size={28} />
              <span className="pyq-captain-slot-label">{teamNames[team]}</span>
              <span className="pyq-captain-slot-name">{captains[team] ? names[captains[team]] : 'Capitán'}</span>
            </button>
          ))}
        </div>

        <div className="pyq-player-grid">
          {players.map((p) => {
            const team = captains.blanco === p.id ? 'blanco' : captains.oscuro === p.id ? 'oscuro' : null
            return (
              <button
                key={p.id}
                type="button"
                className={`pyq-player${team ? ' pyq-player--selected' : ''}`}
                onClick={() => toggleCaptain(p.id)}
                disabled={!team && !!ready}
                aria-pressed={!!team}
              >
                {team && <TeamFlag team={team} size={18} />}
                <span className="pyq-player-name">{p.name}</span>
              </button>
            )
          })}
        </div>

        <div className="pyq-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg btn-full"
            disabled={!ready}
            onClick={() => onChange({ ...state, walk: walkOff(), first: null, picks: [] })}
          >
            Pan y queso
          </button>
          {onBack && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
              Cambiar jugadores
            </button>
          )}
        </div>
      </div>
    )
  }

  const captainNames = { blanco: names[captains.blanco], oscuro: names[captains.oscuro] }

  // ---- Sorteo (pan y queso) ---------------------------------------------
  if (phase === 'sorteo') {
    const walk = state.walk
    return (
      <div className="pyq-step">
        <WalkOff
          key={walk.sequence.join('')}
          walk={walk}
          names={captainNames}
          onDone={() => onChange({ ...state, walk, first: walk.winner })}
        />
        <div className="pyq-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onChange({ ...state, walk: null, captains: { blanco: null, oscuro: null } })}
          >
            Cambiar capitanes
          </button>
        </div>
      </div>
    )
  }

  const teams = buildTeams(captains, picks)

  // ---- Eligiendo --------------------------------------------------------
  if (phase === 'eligiendo') {
    const turn = teamOnTurn(state.first, picks)
    const taken = new Set([captains.blanco, captains.oscuro, ...picks.map((p) => p.id)])
    const available = players.filter((p) => !taken.has(p.id))

    return (
      <div className="pyq-step">
        <div className={`pyq-turn pyq-turn--${turn}`} aria-live="polite">
          <TeamFlag team={turn} size={32} />
          <span className="pyq-turn-text">
            Elige <strong>{captainNames[turn]}</strong>
          </span>
          <span className="count-chip">{available.length}</span>
        </div>

        <div className="pyq-player-grid">
          {available.map((p) => (
            <button
              key={p.id}
              type="button"
              className="pyq-player"
              onClick={() => onChange({ ...state, picks: [...picks, { id: p.id, team: turn }] })}
            >
              <span className="pyq-player-name">{p.name}</span>
            </button>
          ))}
        </div>

        <TeamsBoard teams={teams} names={names} teamNames={teamNames} onTurn={turn} />

        <div className="pyq-actions pyq-actions--row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={picks.length === 0}
            onClick={() => onChange({ ...state, picks: picks.slice(0, -1) })}
          >
            Deshacer
          </button>
        </div>
      </div>
    )
  }

  // ---- Listo ------------------------------------------------------------
  return (
    <div className="pyq-step">
      <TeamsBoard teams={teams} names={names} teamNames={teamNames} />
      <div className="pyq-actions">
        {renderDone?.(teams)}
        <div className="pyq-actions-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onChange({ ...state, picks: picks.slice(0, -1) })}
          >
            Deshacer
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onChange({ ...EMPTY_DRAFT })}
          >
            Otra vez
          </button>
        </div>
      </div>
    </div>
  )
}

export default PanYQuesoDraft
